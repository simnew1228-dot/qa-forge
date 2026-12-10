'use strict';
/**
 * End-to-end self test: starts the real services (PostgreSQL, MongoDB, demo
 * shop, browser detection) in a temporary data folder and runs every
 * exercise's reference solution through the same Runner the app uses.
 *
 *   node scripts/selftest.js                 # everything
 *   node scripts/selftest.js --only=sql      # one track
 *   node scripts/selftest.js --skip=playwright,mongodb
 *
 * A reference solution must pass. For "implement" exercises the starter code
 * must NOT pass (otherwise the exercise would be free).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { setLogger, rmrf } = require('../main/lib/util');
const { Stores } = require('../main/lib/stores');
const { ServiceManager } = require('../main/services/manager');
const { Runner } = require('../main/runner');
const content = require('../content');

const arg = (name) => { const a = process.argv.find((x) => x.startsWith(`--${name}=`)); return a ? a.split('=')[1].split(',') : null; };
const only = arg('only');
const skip = arg('skip') || [];
/**
 * On GitHub Actions, failures are also published as annotations and a job
 * summary, which (unlike raw logs) can be read without signing in.
 */
function reportToGitHub(title, lines) {
  if (!process.env.GITHUB_ACTIONS) return;
  const enc = (x) => String(x).replace(/%/g, '%25').replace(/\r/g, '').replace(/\n/g, '%0A');
  // One combined annotation (GitHub keeps at most 10 per step), then the first few individually.
  const prop = (x) => enc(x).replace(/:/g, "%3A").replace(/,/g, "%2C");
  console.log(`::error title=${prop(title)}::${enc(lines.join('\n').slice(0, 60000))}`);
  lines.slice(0, 8).forEach((l) => console.log(`::error title=selftest::${enc(l.slice(0, 4000))}`));
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${title}\n\n\`\`\`\n${lines.join('\n')}\n\`\`\`\n`);
  }
}

const quiet = { info() {}, warn: console.warn, error: console.error, debug() {} };
setLogger(process.argv.includes('--verbose') ? console : quiet);

async function main() {
  const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'qaforge-selftest-'));
  const stores = new Stores(dataRoot);
  stores.saveConfig({ setupComplete: true, languages: ['python', 'javascript', 'typescript'] });
  const services = new ServiceManager({ stores, dataRoot, resourcesPath: path.join(__dirname, '..', 'vendor'), appRoot: path.join(__dirname, '..') });
  services.on('log', (e) => { if (process.argv.includes('--verbose')) console.log(`  [${e.step}] ${e.line}`); });
  const runner = new Runner({
    python: services.python, postgres: services.postgres, mongo: services.mongo,
    browsers: services.browsers, demo: services.demo, getConfig: () => stores.getConfig(),
  });

  console.log(`Starting services in ${dataRoot} …`);
  const needs = (id) => (!only || only.includes(id)) && !skip.includes(id);
  if (!needs('sql')) stores.saveConfig({ postgres: { mode: 'skip' } });
  if (!needs('mongodb')) stores.saveConfig({ mongo: { mode: 'skip' } });
  // CI runners are elevated, and PostgreSQL refuses to run as an administrator:
  // there we point the SQL track at the runner's pre-installed server instead.
  // Use the exact interpreter CI installed Playwright into (runners have several Pythons).
  if (process.env.QAF_PYTHON) stores.saveConfig({ python: { path: process.env.QAF_PYTHON } });
  if (process.env.QAF_PG_URL && needs('sql')) stores.saveConfig({ postgres: { mode: 'external', externalUrl: process.env.QAF_PG_URL } });
  await services.startAll();
  const serviceLines = services.list().map((s) => `${s.state === 'ready' ? '✓' : '·'} ${s.label}: ${s.state} ${s.detail || ''}`);
  serviceLines.forEach((l) => console.log(`  ${l}`));
  const pyReady = services.status.python.state === 'ready';

  const failures = [];
  let passed = 0;
  let skipped = 0;
  for (const t of content.tracks) {
    if (!needs(t.id)) continue;
    console.log(`\n▶ ${t.title}`);
    const svc = { sql: 'postgres', mongodb: 'mongo', playwright: 'browser' }[t.id];
    if (svc && services.status[svc].state !== 'ready') {
      const s = services.status[svc];
      failures.push(`${t.id}: ${s.label} is not ready (${s.state}: ${s.detail})`);
      console.log(`  ✗ skipped: ${s.label} is not ready`);
      continue;
    }
    for (const ex of t.exercises) {
      const langs = Object.keys(ex.starter);
      const sol = typeof ex.solution === 'string' ? { [langs[0]]: ex.solution } : ex.solution;
      for (const lang of langs) {
        if (lang === 'python' && !pyReady) { skipped++; console.log(`  - ${ex.id} [${lang}] skipped (no Python)`); continue; }
        // eslint-disable-next-line no-await-in-loop
        const r = await runner.run({ ex, lang, code: sol[lang] });
        const ok = r.status === 'pass';
        let extra = '';
        if (ok && ex.kind === 'implement') {
          // eslint-disable-next-line no-await-in-loop
          const s = await runner.run({ ex, lang, code: ex.starter[lang] });
          if (s.status === 'pass') { failures.push(`${t.id}/${ex.id} [${lang}]: starter code already passes`); extra = ' (but starter passes!)'; }
        }
        if (ok) passed++;
        else {
          const detail = (r.phases || []).flatMap((p) => [p.fatal, ...(p.compileErrors || []), ...(p.tests || []).filter((x) => x.status !== 'pass').map((x) => `${p.title} › ${x.name}: ${x.message || x.status}`)]).filter(Boolean).slice(0, 6).join('\n      ');
          failures.push(`${t.id}/${ex.id} [${lang}]: ${r.headline}\n      ${detail || r.fatal || ''}`);
        }
        console.log(`  ${ok ? '✓' : '✗'} ${ex.id} [${lang}] ${(r.ms / 1000).toFixed(1)}s${extra}${ok ? '' : `  ${r.headline}`}`);
      }
    }
  }

  await services.stopAll();
  rmrf(dataRoot);
  console.log(`\n${passed} passed, ${failures.length} failed, ${skipped} skipped.`);
  if (failures.length) {
    console.error(`\nFailures:\n  ${failures.join('\n  ')}`);
    reportToGitHub(`Self test: ${failures.length} failed, ${passed} passed`, [...failures, '', 'Services:', ...serviceLines]);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  reportToGitHub('Self test crashed', [String((err && err.stack) || err)]);
  process.exit(1);
});
