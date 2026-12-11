'use strict';
/**
 * QA Forge JavaScript / TypeScript test harness.
 *
 * Runs in a child process (Electron as Node). Provides Jest-style globals
 * (describe / test / it / expect / beforeEach / afterEach) and, with --pw, a
 * `@playwright/test` compatible module (test, expect with web-first
 * assertions, page / context / request fixtures).
 *
 *   node harness-js.js --dir <tmp> --test <file> [--ts] [--typecheck]
 *                      [--pw --base-url <url> --channel msedge --variant ok --headed --slowmo 250]
 *
 * Prints one line: __QAFORGE_RESULT__{json}
 */
const fs = require('fs');
const path = require('path');
const Module = require('module');
const util = require('util');

const MARK = '__QAFORGE_RESULT__';
const opt = {};
{
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) continue;
    const k = a[i].slice(2);
    const n = a[i + 1];
    if (n === undefined || n.startsWith('--')) opt[k] = true; else { opt[k] = n; i++; }
  }
}
const DIR = path.resolve(opt.dir || '.');
const PW = !!opt.pw;
const TEST_TIMEOUT = PW ? 20000 : 5000;
const EXPECT_TIMEOUT = 5000;

// Let learner files `require('playwright')` etc. from the app's node_modules.
process.env.NODE_PATH = [path.join(__dirname, '..', 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
Module._initPaths();

const results = [];
let finished = false;
function finish(obj) {
  if (finished) return;
  finished = true;
  const line = `\n${MARK}${JSON.stringify(obj)}\n`;
  process.stdout.write(line, () => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('uncaughtException', (e) => finish({ fatal: errText(e), tests: results }));
process.on('unhandledRejection', (e) => finish({ fatal: errText(e), tests: results }));

// ---------------------------------------------------------------- utilities
function errText(e) {
  if (!e) return 'Unknown error';
  if (e instanceof Error) return `${e.name === 'Error' ? '' : `${e.name}: `}${e.message}`;
  return String(e);
}
function fmt(v) {
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'function') return `[Function${v.name ? ` ${v.name}` : ''}]`;
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  return util.inspect(v, { depth: 4, breakLength: 120, maxArrayLength: 30 });
}
function locationIn(err, file) {
  const stack = String(err && err.stack || '');
  const base = path.basename(file).replace(/\.ts$/, '.js');
  const m = stack.split('\n').find((l) => l.includes(base));
  const pos = m && /:(\d+):(\d+)\)?$/.exec(m.trim());
  return pos ? `line ${pos[1]}` : '';
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function timeout(p, ms, what) {
  let t;
  return Promise.race([Promise.resolve(p), new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`${what} timed out after ${ms} ms`)), ms); })])
    .finally(() => clearTimeout(t));
}

// ---------------------------------------------------------------- expect
class AssertionError extends Error { constructor(m) { super(m); this.name = 'AssertionError'; } }

function deepEqual(a, b, strict) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  if (a instanceof RegExp || b instanceof RegExp) return String(a) === String(b);
  if (a instanceof Map || a instanceof Set) {
    if (a.constructor !== b.constructor || a.size !== b.size) return false;
    return deepEqual([...a.entries()], [...b.entries()], strict);
  }
  if (strict && Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  const ka = Object.keys(a).filter((k) => strict || a[k] !== undefined);
  const kb = Object.keys(b).filter((k) => strict || b[k] !== undefined);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k], strict));
}
function subset(obj, pattern) {
  if (pattern === null || typeof pattern !== 'object') return deepEqual(obj, pattern, false);
  if (obj === null || typeof obj !== 'object') return false;
  if (Array.isArray(pattern)) return Array.isArray(obj) && obj.length === pattern.length && pattern.every((p, i) => subset(obj[i], p));
  return Object.keys(pattern).every((k) => subset(obj[k], pattern[k]));
}
function textMatches(actual, expected, contains) {
  if (expected instanceof RegExp) return expected.test(actual);
  const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
  return contains ? norm(actual).includes(norm(expected)) : norm(actual) === norm(expected);
}
function getPath(obj, p) {
  const parts = Array.isArray(p) ? p : String(p).split('.');
  let cur = obj;
  for (const k of parts) {
    if (cur === null || cur === undefined || !(k in Object(cur))) return { found: false };
    cur = cur[k];
  }
  return { found: true, value: cur };
}

const SYNC = {
  toBe: (r, e) => [Object.is(r, e), (n) => `expected ${fmt(r)} ${n}to be ${fmt(e)}${!n && deepEqual(r, e) ? ' (they look equal - use toEqual for objects/arrays)' : ''}`],
  toEqual: (r, e) => [deepEqual(r, e, false), (n) => `expected ${fmt(r)} ${n}to equal ${fmt(e)}`],
  toStrictEqual: (r, e) => [deepEqual(r, e, true), (n) => `expected ${fmt(r)} ${n}to strictly equal ${fmt(e)}`],
  toMatchObject: (r, e) => [subset(r, e), (n) => `expected ${fmt(r)} ${n}to match object ${fmt(e)}`],
  toBeTruthy: (r) => [!!r, (n) => `expected ${fmt(r)} ${n}to be truthy`],
  toBeFalsy: (r) => [!r, (n) => `expected ${fmt(r)} ${n}to be falsy`],
  toBeNull: (r) => [r === null, (n) => `expected ${fmt(r)} ${n}to be null`],
  toBeUndefined: (r) => [r === undefined, (n) => `expected ${fmt(r)} ${n}to be undefined`],
  toBeDefined: (r) => [r !== undefined, (n) => `expected value ${n}to be defined`],
  toBeNaN: (r) => [Number.isNaN(r), (n) => `expected ${fmt(r)} ${n}to be NaN`],
  toBeInstanceOf: (r, C) => [r instanceof C, (n) => `expected ${fmt(r)} ${n}to be an instance of ${C && C.name}`],
  toBeGreaterThan: (r, e) => [r > e, (n) => `expected ${fmt(r)} ${n}to be > ${fmt(e)}`],
  toBeGreaterThanOrEqual: (r, e) => [r >= e, (n) => `expected ${fmt(r)} ${n}to be >= ${fmt(e)}`],
  toBeLessThan: (r, e) => [r < e, (n) => `expected ${fmt(r)} ${n}to be < ${fmt(e)}`],
  toBeLessThanOrEqual: (r, e) => [r <= e, (n) => `expected ${fmt(r)} ${n}to be <= ${fmt(e)}`],
  toBeCloseTo: (r, e, digits = 2) => [Math.abs(r - e) < 10 ** -digits / 2, (n) => `expected ${fmt(r)} ${n}to be close to ${fmt(e)} (${digits} digits)`],
  toContain: (r, e) => [r != null && typeof r.includes === 'function' && r.includes(e), (n) => `expected ${fmt(r)} ${n}to contain ${fmt(e)}`],
  toContainEqual: (r, e) => [Array.isArray(r) && r.some((x) => deepEqual(x, e)), (n) => `expected ${fmt(r)} ${n}to contain an item equal to ${fmt(e)}`],
  toHaveLength: (r, e) => [r != null && r.length === e, (n) => `expected length ${r == null ? 'n/a' : r.length} ${n}to be ${e}`],
  toMatch: (r, e) => [typeof r === 'string' && (e instanceof RegExp ? e.test(r) : r.includes(e)), (n) => `expected ${fmt(r)} ${n}to match ${fmt(e)}`],
  toHaveProperty: (r, p, ...v) => {
    const got = getPath(r, p);
    const pass = got.found && (v.length === 0 || deepEqual(got.value, v[0]));
    return [pass, (n) => `expected ${fmt(r)} ${n}to have property ${fmt(p)}${v.length ? ` = ${fmt(v[0])}` : ''}${got.found ? ` (got ${fmt(got.value)})` : ''}`];
  },
  toThrow: (r, e) => {
    let err = r;
    let threw = r instanceof Error;
    if (typeof r === 'function') {
      threw = false;
      try { r(); } catch (x) { threw = true; err = x; }
    }
    let pass = threw;
    if (threw && e !== undefined) {
      const msg = err && err.message !== undefined ? String(err.message) : String(err);
      if (typeof e === 'string') pass = msg.includes(e);
      else if (e instanceof RegExp) pass = e.test(msg);
      else if (typeof e === 'function') pass = err instanceof e;
      else if (e && typeof e === 'object') pass = msg === e.message;
    }
    return [pass, (n) => (threw ? `expected the error ${fmt(err)} ${n}to match ${fmt(e)}` : `expected function ${n}to throw${e !== undefined ? ` ${fmt(e)}` : ''}, but it did not throw`)];
  },
};
SYNC.toThrowError = SYNC.toThrow;

const isLocator = (v) => v && typeof v === 'object' && typeof v.count === 'function' && typeof v.innerText === 'function' && typeof v.locator === 'function';
const isPage = (v) => v && typeof v === 'object' && typeof v.goto === 'function' && typeof v.title === 'function';
const isResponse = (v) => v && typeof v === 'object' && typeof v.ok === 'function' && typeof v.status === 'function' && typeof v.json === 'function';

const ASYNC = {
  toBeVisible: async (l) => { const v = await l.isVisible(); return [v, (n) => `expected locator ${n}to be visible`]; },
  toBeHidden: async (l) => { const v = await l.isHidden(); return [v, (n) => `expected locator ${n}to be hidden`]; },
  toBeEnabled: async (l) => { const v = await l.isEnabled(); return [v, (n) => `expected locator ${n}to be enabled`]; },
  toBeDisabled: async (l) => { const v = await l.isDisabled(); return [v, (n) => `expected locator ${n}to be disabled`]; },
  toBeChecked: async (l) => { const v = await l.isChecked(); return [v, (n) => `expected locator ${n}to be checked`]; },
  toHaveText: async (l, e) => {
    if (Array.isArray(e)) {
      const all = await l.allInnerTexts();
      const pass = all.length === e.length && e.every((x, i) => textMatches(all[i], x, false));
      return [pass, (n) => `expected texts ${fmt(all)} ${n}to be ${fmt(e)}`];
    }
    const t = await l.innerText({ timeout: 1000 });
    return [textMatches(t, e, false), (n) => `expected text ${fmt(t)} ${n}to be ${fmt(e)}`];
  },
  toContainText: async (l, e) => {
    const t = await l.innerText({ timeout: 1000 });
    return [textMatches(t, e, true), (n) => `expected text ${fmt(t)} ${n}to contain ${fmt(e)}`];
  },
  toHaveCount: async (l, e) => { const c = await l.count(); return [c === e, (n) => `expected ${c} element(s) ${n}to be ${e}`]; },
  toHaveValue: async (l, e) => { const v = await l.inputValue({ timeout: 1000 }); return [textMatches(v, e, false), (n) => `expected value ${fmt(v)} ${n}to be ${fmt(e)}`]; },
  toHaveAttribute: async (l, name, e) => {
    const v = await l.getAttribute(name, { timeout: 1000 });
    const pass = e === undefined ? v !== null : v !== null && textMatches(v, e, false);
    return [pass, (n) => `expected attribute ${name}=${fmt(v)} ${n}to be ${fmt(e)}`];
  },
  toHaveTitle: async (p, e) => { const t = await p.title(); return [textMatches(t, e, false), (n) => `expected page title ${fmt(t)} ${n}to be ${fmt(e)}`]; },
  toHaveURL: async (p, e) => {
    const u = p.url();
    let want = e;
    if (typeof e === 'string' && !/^https?:/i.test(e) && opt['base-url']) want = new URL(e, opt['base-url']).href;
    return [textMatches(u, want, false), (n) => `expected URL ${fmt(u)} ${n}to be ${fmt(want)}`];
  },
};

function expect(received, customMessage) {
  const make = (isNot) => {
    const api = {};
    const neg = isNot ? 'not ' : '';
    const fail = (msgFn) => { throw new AssertionError(`${customMessage ? `${customMessage}\n` : ''}${msgFn(neg)}`); };
    for (const [name, m] of Object.entries(SYNC)) {
      api[name] = (...args) => {
        const [pass, msg] = m(received, ...args);
        if (pass === isNot) fail(msg);
      };
    }
    // Web-first (retrying) assertions for Playwright objects.
    if (isLocator(received) || isPage(received)) {
      for (const [name, m] of Object.entries(ASYNC)) {
        api[name] = async (...args) => {
          const last = args[args.length - 1];
          const t = last && typeof last === 'object' && !Array.isArray(last) && !(last instanceof RegExp) && 'timeout' in last ? last.timeout : EXPECT_TIMEOUT;
          const end = Date.now() + t;
          let res;
          for (;;) {
            try { res = await m(received, ...args); } catch (e) { res = [false, () => e.message.split('\n')[0]]; }
            if (res[0] !== isNot || Date.now() > end) break;
            await sleep(100);
          }
          if (res[0] === isNot) fail((n) => `${res[1](n)} (waited ${t} ms)`);
        };
      }
    }
    if (isResponse(received)) {
      api.toBeOK = async () => {
        const ok = received.ok();
        if (ok === isNot) fail((n) => `expected response ${n}to be OK (2xx), got ${received.status()} for ${received.url()}`);
      };
    }
    return api;
  };
  const api = make(false);
  api.not = make(true);
  const settle = (rejects) => {
    const wrap = (isNot) => {
      const out = {};
      for (const name of Object.keys(SYNC)) {
        out[name] = async (...args) => {
          let value; let threw = false;
          try { value = await received; } catch (e) { threw = true; value = e; }
          if (rejects !== threw) throw new AssertionError(rejects ? `expected promise to reject, but it resolved with ${fmt(value)}` : `expected promise to resolve, but it rejected with ${fmt(value)}`);
          const e = expect(value, customMessage);
          return (isNot ? e.not : e)[name](...args);
        };
      }
      return out;
    };
    const o = wrap(false); o.not = wrap(true); return o;
  };
  Object.defineProperty(api, 'resolves', { get: () => settle(false) });
  Object.defineProperty(api, 'rejects', { get: () => settle(true) });
  return api;
}
expect.soft = expect;

// ---------------------------------------------------------------- registry
const root = { name: '', children: [], before: [], after: [], beforeAll: [], afterAll: [] };
let current = root;
function addTest(name, fn, skip) {
  if (typeof name !== 'string') throw new Error('test() needs a name as its first argument');
  if (typeof fn !== 'function') throw new Error(`test("${name}") needs a function as its second argument`);
  current.children.push({ type: 'test', name, fn, skip });
}
function describe(name, fn, skip) {
  const suite = { name, children: [], before: [], after: [], beforeAll: [], afterAll: [], skip };
  current.children.push({ type: 'suite', suite });
  const prev = current; current = suite;
  try { fn(); } finally { current = prev; }
}
const test = (name, fn) => addTest(name, fn, false);
test.skip = (name, fn) => addTest(name, fn || (() => {}), true);
test.only = test;
test.fixme = test.skip;
test.describe = (name, fn) => describe(name, fn, false);
test.describe.skip = (name, fn) => describe(name, fn, true);
test.describe.only = test.describe;
test.describe.configure = () => {};
test.beforeEach = (fn) => current.before.push(fn);
test.afterEach = (fn) => current.after.push(fn);
test.beforeAll = (fn) => current.beforeAll.push(fn);
test.afterAll = (fn) => current.afterAll.push(fn);
test.step = async (_name, fn) => fn();
test.use = () => {};
test.setTimeout = () => {};
test.slow = () => {};
const describeG = (name, fn) => describe(name, fn, false);
describeG.skip = (name, fn) => describe(name, fn, true);
describeG.only = describeG;

Object.assign(global, {
  describe: describeG, test, it: test, expect,
  beforeEach: test.beforeEach, afterEach: test.afterEach, beforeAll: test.beforeAll, afterAll: test.afterAll,
});

// `require('@playwright/test')` (or an `import` compiled from TS) gets our runner.
const playwrightShim = { test, expect, devices: {}, defineConfig: (c) => c };
const origLoad = Module._load;
Module._load = function load(request, parent, isMain) {
  if (request === '@playwright/test' || request === 'playwright/test') return playwrightShim;
  if (request === '@jest/globals' || request === 'vitest') return { describe: describeG, test, it: test, expect, beforeEach: test.beforeEach, afterEach: test.afterEach, beforeAll: test.beforeAll, afterAll: test.afterAll };
  return origLoad.call(this, request, parent, isMain);
};

// ---------------------------------------------------------------- playwright fixtures
let browser = null;
async function getBrowser() {
  if (browser) return browser;
  const { chromium } = require('playwright');
  const launch = { headless: !opt.headed };
  if (opt.channel && opt.channel !== 'chromium') launch.channel = opt.channel;
  if (opt.headed) launch.slowMo = Number(opt.slowmo || 250);
  browser = await chromium.launch(launch);
  return browser;
}
async function makeFixtures() {
  const b = await getBrowser();
  const variant = opt.variant || 'ok';
  const context = await b.newContext({ baseURL: opt['base-url'], extraHTTPHeaders: { 'x-qaforge-variant': variant } });
  await context.addCookies([{ name: 'qaf_variant', value: variant, url: opt['base-url'] }]);
  context.setDefaultTimeout(5000);
  context.setDefaultNavigationTimeout(10000);
  const page = await context.newPage();
  return { page, context, request: context.request, baseURL: opt['base-url'], browser: b, browserName: 'chromium', _close: () => context.close().catch(() => {}) };
}

// ---------------------------------------------------------------- runner
async function runSuite(suite, before, after, prefix, testFile, skipAll) {
  const skip = skipAll || suite.skip;
  if (!skip) for (const h of suite.beforeAll) await timeout(h({}), TEST_TIMEOUT, 'beforeAll');
  const b = before.concat(suite.before);
  const a = suite.after.concat(after);
  for (const child of suite.children) {
    if (child.type === 'suite') {
      await runSuite(child.suite, b, a, prefix ? `${prefix} › ${child.suite.name}` : child.suite.name, testFile, skip);
      continue;
    }
    const name = prefix ? `${prefix} › ${child.name}` : child.name;
    if (skip || child.skip) { results.push({ name, status: 'skip', message: '', ms: 0 }); continue; }
    const started = Date.now();
    let fixtures = {};
    let status = 'pass';
    let message = '';
    try {
      if (PW) fixtures = await makeFixtures();
      for (const h of b) await timeout(h(fixtures), TEST_TIMEOUT, 'beforeEach');
      await timeout(child.fn(fixtures), TEST_TIMEOUT, 'Test');
    } catch (e) {
      status = e && e.name === 'AssertionError' ? 'fail' : 'error';
      const where = locationIn(e, testFile);
      message = `${errText(e).split('\nCall log:')[0].trim()}${where ? `\n  at ${where}` : ''}`;
    }
    for (const h of a) { try { await timeout(h(fixtures), TEST_TIMEOUT, 'afterEach'); } catch (e) { if (status === 'pass') { status = 'error'; message = `afterEach: ${errText(e)}`; } } }
    if (fixtures._close) await fixtures._close();
    results.push({ name, status, message, ms: Date.now() - started });
  }
  if (!skip) for (const h of suite.afterAll) { try { await timeout(h({}), TEST_TIMEOUT, 'afterAll'); } catch { /* reported via tests */ } }
}

/**
 * Folder with TypeScript's built-in lib*.d.ts. electron-builder strips .d.ts files
 * from node_modules, so the installer ships a copy in resources/typescript-lib.
 */
function typeScriptLibDir(ts) {
  const candidates = [
    path.dirname(ts.getDefaultLibFilePath({})),
    path.join(__dirname, '..', '..', 'typescript-lib'),
  ];
  return candidates.find((d) => fs.existsSync(path.join(d, 'lib.es2022.d.ts'))) || candidates[0];
}

function compileTypeScript(testFile) {
  const ts = require('typescript');
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts'));
  if (opt.typecheck) {
    const options = {
      strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      moduleResolution: ts.ModuleResolutionKind.Node10 || ts.ModuleResolutionKind.NodeJs,
      esModuleInterop: true, skipLibCheck: true, lib: ['lib.es2022.d.ts'], types: [],
      noUnusedLocals: false, noImplicitAny: true,
    };
    const roots = files.map((f) => path.join(DIR, f)).concat(path.join(__dirname, 'qaforge-globals.d.ts'));
    const host = ts.createCompilerHost(options);
    const libDir = typeScriptLibDir(ts);
    host.getDefaultLibLocation = () => libDir;
    host.getDefaultLibFileName = (o) => path.join(libDir, ts.getDefaultLibFileName(o));
    const program = ts.createProgram(roots, options, host);
    const diags = ts.getPreEmitDiagnostics(program).filter((d) => d.category === ts.DiagnosticCategory.Error);
    if (diags.length) {
      return diags.slice(0, 15).map((d) => {
        const msg = ts.flattenDiagnosticMessageText(d.messageText, '\n');
        if (!d.file) return msg;
        const { line, character } = d.file.getLineAndCharacterOfPosition(d.start || 0);
        return `${path.basename(d.file.fileName)}:${line + 1}:${character + 1} - ${msg}`;
      });
    }
  }
  for (const f of files) {
    const src = fs.readFileSync(path.join(DIR, f), 'utf8');
    const out = ts.transpileModule(src, {
      fileName: f,
      reportDiagnostics: true,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
    });
    const syntax = (out.diagnostics || []).filter((d) => d.category === ts.DiagnosticCategory.Error);
    if (syntax.length) {
      return syntax.map((d) => {
        const { line, character } = d.file ? d.file.getLineAndCharacterOfPosition(d.start || 0) : { line: 0, character: 0 };
        return `${f}:${line + 1}:${character + 1} - ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`;
      });
    }
    fs.writeFileSync(path.join(DIR, f.replace(/\.ts$/, '.js')), out.outputText, 'utf8');
  }
  return null;
}

async function main() {
  let testFile = path.join(DIR, opt.test);
  if (opt.ts) {
    const errors = compileTypeScript(testFile);
    if (errors) return finish({ compileErrors: errors, tests: [] });
    testFile = testFile.replace(/\.ts$/, '.js');
  }
  try {
    require(testFile);
  } catch (e) {
    const syntax = e instanceof SyntaxError;
    const where = locationIn(e, testFile);
    const stackLine = syntax && String(e.stack || '').split('\n').slice(0, 3).join('\n');
    return finish({ [syntax ? 'compileErrors' : 'fatal']: syntax ? [stackLine || e.message] : `${errText(e)}${where ? ` (${where})` : ''}`, tests: [] });
  }
  try {
    await runSuite(root, [], [], '', testFile, false);
  } catch (e) {
    return finish({ fatal: errText(e), tests: results });
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
  return finish({ tests: results });
}

main().catch((e) => finish({ fatal: errText(e), tests: results }));
