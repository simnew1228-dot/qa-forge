'use strict';
const { gradeQuiz } = require('../content/quiz');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { APP_ROOT, runProcess, nodeCommand, randomId, rmrf } = require('./lib/util');
const seed = require('../content/seed');

const MARK = '__QAFORGE_RESULT__';

/** File names per language, mirroring real-world conventions. */
const FILES = {
  python: { solution: 'solution.py', tests: 'test_solution.py', app: 'app.py', appTests: 'test_app.py', spec: 'test_shop.py' },
  javascript: { solution: 'solution.js', tests: 'solution.test.js', app: 'app.js', appTests: 'app.test.js', spec: 'shop.spec.js' },
  typescript: { solution: 'solution.ts', tests: 'solution.test.ts', app: 'app.ts', appTests: 'app.test.ts', spec: 'shop.spec.ts' },
};

function tail(s, n = 600) { s = String(s || '').trim(); return s.length > n ? `…${s.slice(-n)}` : s; }

function parse(r) {
  const idx = r.stdout.lastIndexOf(MARK);
  let data = null;
  if (idx >= 0) {
    const line = r.stdout.slice(idx + MARK.length).split(/\r?\n/)[0];
    try { data = JSON.parse(line); } catch { data = null; }
  }
  const output = `${idx >= 0 ? r.stdout.slice(0, idx) : r.stdout}${r.stderr ? `\n${r.stderr}` : ''}`.trim();
  if (r.timedOut) {
    data = { ...(data || {}), tests: (data && data.tests) || [], fatal: 'Timed out: the code ran too long. Look for an infinite loop or a missing await.' };
  }
  if (!data) {
    data = { tests: [], fatal: r.error ? `Could not start the test runner: ${r.error.message}` : `The test runner stopped unexpectedly (exit code ${r.code}). ${tail(r.stderr)}` };
  }
  data.tests = data.tests || [];
  data.output = output.length > 20000 ? `…${output.slice(-20000)}` : output;
  return data;
}

function allPassed(d) {
  return !d.fatal && !d.compileErrors && d.tests.length > 0
    && d.tests.every((t) => t.status === 'pass' || t.status === 'skip') && d.tests.some((t) => t.status === 'pass');
}

function phaseStatus(d) { return allPassed(d) ? 'pass' : (d.fatal || d.compileErrors ? 'error' : 'fail'); }

/** Applies a mutant (a list of [from, to] text replacements) to source code. */
function applyMutant(src, mutant, lang) {
  const edits = (mutant.replaceBy && mutant.replaceBy[lang]) || mutant.replace || [];
  let out = src;
  for (const [from, to] of edits) {
    if (!out.includes(from)) throw new Error(`Mutant "${mutant.title}" cannot be applied to ${lang}: text not found: ${from}`);
    out = out.replace(from, to);
  }
  return out;
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
  });
  await Promise.all(workers);
  return out;
}

class Runner {
  constructor({ python, postgres, mongo, browsers, demo, getConfig }) {
    Object.assign(this, { python, postgres, mongo, browsers, demo, getConfig });
  }

  async harness(lang, files, testFile, extra = {}) {
    const dir = path.join(os.tmpdir(), `qaforge-${randomId(5)}`);
    fs.mkdirSync(dir, { recursive: true });
    try {
      for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), content || '', 'utf8');
      const pw = extra.pw ? ['--pw', '--base-url', extra.url, '--variant', extra.variant || 'ok',
        ...(extra.channel ? ['--channel', extra.channel] : []),
        ...(extra.headed ? ['--headed', '--slowmo', String(extra.slowMo || 250)] : [])] : [];
      let r;
      if (lang === 'python') {
        const py = this.python.info || await this.python.detect();
        if (!py) return { tests: [], needsSetup: 'python', fatal: 'Python 3 was not found on this computer. Open Settings → Environment to install it, then try again.' };
        r = await runProcess(py.cmd, [...py.args, '-X', 'utf8', path.join(APP_ROOT, 'runtime', 'harness_py.py'), '--dir', dir, '--test', testFile, ...pw], {
          cwd: dir, env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONDONTWRITEBYTECODE: '1' }, timeoutMs: extra.pw ? 120000 : 20000,
        });
      } else {
        const { cmd, env } = nodeCommand(extra.pw ? this.browsers.env() : {});
        const args = [path.join(APP_ROOT, 'runtime', 'harness-js.js'), '--dir', dir, '--test', testFile];
        if (lang === 'typescript') { args.push('--ts'); if (extra.typecheck) args.push('--typecheck'); }
        args.push(...pw);
        r = await runProcess(cmd, args, { cwd: dir, env, timeoutMs: extra.pw ? 120000 : 45000 });
      }
      return parse(r);
    } finally {
      rmrf(dir);
    }
  }

  /** Entry point used by IPC and the self-test. */
  async run({ ex, lang, code }) {
    const started = Date.now();
    let result;
    try {
      switch (ex.kind) {
        case 'implement': result = await this.runImplement(ex, lang, code); break;
        case 'write-tests': result = await this.runWriteTests(ex, lang, code); break;
        case 'playwright': result = await this.runPlaywright(ex, lang, code); break;
        case 'sql': result = await this.runSql(ex, code); break;
        case 'mongo': result = await this.runMongo(ex, code); break;
        case 'quiz': result = gradeQuiz(ex, code); break;
        default: throw new Error(`Unknown exercise kind ${ex.kind}`);
      }
    } catch (err) {
      result = { status: 'error', headline: 'Could not run your code', phases: [], fatal: err.message };
    }
    result.ms = Date.now() - started;
    return result;
  }

  async runImplement(ex, lang, code) {
    const F = FILES[lang];
    const d = await this.harness(lang, { [F.solution]: code, [F.tests]: ex.tests[lang] }, F.tests, { typecheck: true });
    const status = phaseStatus(d);
    const passed = d.tests.filter((t) => t.status === 'pass').length;
    return {
      status,
      headline: status === 'pass' ? 'All tests passed!' : (d.compileErrors ? 'Your code does not compile' : `${passed} of ${d.tests.length} tests passed`),
      phases: [{ title: 'Tests', status, tests: d.tests, compileErrors: d.compileErrors, fatal: d.fatal }],
      output: d.output, needsSetup: d.needsSetup,
    };
  }

  async runWriteTests(ex, lang, code) {
    const F = FILES[lang];
    const appSrc = ex.app[lang];
    const base = await this.harness(lang, { [F.app]: appSrc, [F.appTests]: code }, F.appTests, { typecheck: true });
    const phases = [{ title: 'Your tests on the correct code', status: phaseStatus(base), tests: base.tests, compileErrors: base.compileErrors, fatal: base.fatal }];
    const min = ex.minTests || 1;
    const ran = base.tests.filter((t) => t.status !== 'skip').length;
    if (!allPassed(base) || ran < min) {
      return {
        status: base.fatal || base.compileErrors ? 'error' : 'fail',
        headline: ran < min && allPassed(base) ? `Write at least ${min} tests` : 'Your tests must all pass on the correct code first',
        phases, output: base.output, needsSetup: base.needsSetup,
      };
    }
    const rows = await mapLimit(ex.mutants, 3, async (m) => {
      const src = applyMutant(appSrc, m, lang);
      const d = await this.harness(lang, { [F.app]: src, [F.appTests]: code }, F.appTests, { typecheck: false });
      const by = d.tests.filter((t) => t.status === 'fail' || t.status === 'error').map((t) => t.name);
      const killed = !!(d.fatal || d.compileErrors || by.length);
      return {
        name: m.title,
        status: killed ? 'pass' : 'fail',
        message: killed ? `Caught by: ${by.slice(0, 3).join(', ') || 'your tests crashed the buggy code'}` : `Your tests did not notice this bug. Hint: ${m.hint}`,
      };
    });
    const caught = rows.filter((r) => r.status === 'pass').length;
    phases.push({ title: `Bug hunt: ${caught} of ${rows.length} hidden bugs caught`, status: caught === rows.length ? 'pass' : 'fail', tests: rows, kind: 'mutants' });
    return {
      status: caught === rows.length ? 'pass' : 'fail',
      headline: caught === rows.length ? `Great test suite! It caught all ${rows.length} hidden bugs.` : `Your tests caught ${caught} of ${rows.length} hidden bugs`,
      phases, output: base.output,
    };
  }

  async runPlaywright(ex, lang, code) {
    const F = FILES[lang];
    const url = await this.demo.start();
    const channel = this.browsers.effectiveChannel(lang);
    if (!channel) {
      return { status: 'error', headline: 'No browser available', needsSetup: 'browser', phases: [], fatal: 'Install Microsoft Edge or Google Chrome, or download Chromium in Settings → Environment.' };
    }
    if (lang === 'python') {
      let py = this.python.info || await this.python.detect();
      // Re-check once: the learner may have installed it since the last detection.
      if (py && !py.playwright) py = await this.python.detect();
      if (py && !py.playwright) {
        return {
          status: 'error', headline: 'Python Playwright is not installed', needsSetup: 'Python Playwright', phases: [],
          fatal: `Python Playwright exercises need the "playwright" package for ${py.version ? `Python ${py.version}` : "your Python"}. Open Settings → Environment and click "Install Python Playwright" (it runs: pip install playwright), then run your tests again.`,
        };
      }
    }
    const b = this.getConfig().browser || {};
    const base = await this.harness(lang, { [F.spec]: code }, F.spec, { pw: true, url, variant: 'ok', channel, headed: b.headed, slowMo: b.slowMo });
    const phases = [{ title: 'Your tests on the correct shop', status: phaseStatus(base), tests: base.tests, compileErrors: base.compileErrors, fatal: base.fatal }];
    if (!allPassed(base)) {
      return { status: base.fatal || base.compileErrors ? 'error' : 'fail', headline: 'Your tests must pass on the correct shop first', phases, output: base.output, needsSetup: base.needsSetup };
    }
    const { VARIANTS } = require('./services/demo-server');
    const rows = await mapLimit(ex.variants, 2, async (v) => {
      const d = await this.harness(lang, { [F.spec]: code }, F.spec, { pw: true, url, variant: v, channel });
      const by = d.tests.filter((t) => t.status === 'fail' || t.status === 'error').map((t) => t.name);
      const killed = !!(d.fatal || by.length);
      return { name: VARIANTS[v] || v, status: killed ? 'pass' : 'fail', message: killed ? `Caught by: ${by.slice(0, 3).join(', ') || 'test crashed'}` : 'Your tests passed even though the shop is broken. Add an assertion that checks this behaviour.' };
    });
    const caught = rows.filter((r) => r.status === 'pass').length;
    phases.push({ title: `Broken shops detected: ${caught} of ${rows.length}`, status: caught === rows.length ? 'pass' : 'fail', tests: rows, kind: 'mutants' });
    return {
      status: caught === rows.length ? 'pass' : 'fail',
      headline: caught === rows.length ? 'Your tests pass on the real app and catch every broken version!' : `Your tests caught ${caught} of ${rows.length} broken versions of the app`,
      phases, output: base.output,
    };
  }

  async runSql(ex, code) {
    if (!this.postgres.pool) {
      return { status: 'error', headline: 'PostgreSQL is not running', needsSetup: 'postgres', phases: [], fatal: 'Start PostgreSQL in Settings → Environment (or finish the setup wizard), then run again.' };
    }
    const g = await this.postgres.gradeSql(ex, code);
    if (g.error) return { status: 'error', headline: 'Your SQL has an error', phases: [{ title: 'Query', status: 'error', tests: [], fatal: g.error }] };
    const status = g.pass ? 'pass' : 'fail';
    let why = '';
    if (!g.pass) {
      if (!g.sameCols) why = `Expected ${g.expected.fields.length} column(s), your query returned ${g.actual.fields.length}.`;
      else if (g.actual.rows.length !== g.expected.rows.length) why = `Expected ${g.expected.rows.length} row(s), your query returned ${g.actual.rows.length}.`;
      else why = ex.ordered ? 'Same number of rows, but the values or their order differ.' : 'Same number of rows, but some values differ.';
    }
    return {
      status,
      headline: g.pass ? 'Correct! Your result matches the expected result.' : 'Not quite: the result differs from the expected one',
      phases: [{ title: 'Result check', status, tests: [{ name: g.pass ? 'Result matches' : 'Result differs', status, message: why }] }],
      tables: { actual: g.actual, expected: g.expected },
    };
  }

  async runMongo(ex, code) {
    if (!this.mongo.isRunning()) {
      return { status: 'error', headline: 'MongoDB is not running', needsSetup: 'mongo', phases: [], fatal: 'Start MongoDB in Settings → Environment (or finish the setup wizard), then run again.' };
    }
    const r = await this.mongoHarness({ mode: 'grade', uri: this.mongo.uri(), code, solution: ex.solution, check: ex.check, ordered: !!ex.ordered, seed: ex.seedMongo || seed.mongo });
    if (r.error) return { status: 'error', headline: 'Your code threw an error', phases: [{ title: 'Run', status: 'error', tests: [], fatal: r.error }], output: r.output };
    const status = r.pass ? 'pass' : 'fail';
    return {
      status,
      headline: r.pass ? 'Correct! Your result matches the expected result.' : 'Not quite: the result differs from the expected one',
      phases: [{ title: 'Result check', status, tests: [{ name: r.pass ? 'Result matches' : 'Result differs', status, message: r.pass ? '' : 'Compare your result with the expected one below.' }] }],
      json: { actual: r.actual, expected: r.expected }, output: r.output,
    };
  }

  async mongoHarness(job) {
    const dir = path.join(os.tmpdir(), `qaforge-${randomId(5)}`);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'job.json');
    fs.writeFileSync(file, JSON.stringify(job), 'utf8');
    try {
      const { cmd, env } = nodeCommand();
      const r = await runProcess(cmd, [path.join(APP_ROOT, 'runtime', 'harness-mongo.js'), file], { cwd: dir, env, timeoutMs: 20000 });
      const d = parse(r);
      if (d.fatal && d.pass === undefined && d.ok === undefined) return { ok: false, pass: false, error: d.fatal, output: d.output };
      return d;
    } finally { rmrf(dir); }
  }

  async mongoPlayground(code) {
    if (!this.mongo.isRunning()) return { ok: false, error: 'MongoDB is not running. Start it in Settings → Environment.' };
    const started = Date.now();
    const r = await this.mongoHarness({ mode: 'playground', uri: this.mongo.uri(), db: 'qa_shop', code });
    return { ...r, ms: Date.now() - started };
  }
}

module.exports = { Runner, FILES, applyMutant };
