'use strict';
/**
 * Small, dependency-free helpers shared by the Electron main process and the
 * CI self-test (which runs under plain Node). Nothing here may require 'electron'.
 */
const fs = require('fs');
const path = require('path');
const net = require('net');
const crypto = require('crypto');
const { spawn } = require('child_process');

const APP_ROOT = path.join(__dirname, '..', '..');

let logger = console;
function setLogger(l) { logger = l || console; }
function log() { return logger; }

/** Read JSON with defaults. A corrupt file is backed up and replaced, never fatal. */
function readJson(file, defaults) {
  try {
    if (!fs.existsSync(file)) return structuredClone(defaults);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return deepMerge(structuredClone(defaults), data);
  } catch (err) {
    try { fs.copyFileSync(file, `${file}.corrupt-${Date.now()}`); } catch { /* ignore */ }
    log().warn(`[json] ${file} unreadable, using defaults: ${err.message}`);
    return structuredClone(defaults);
  }
}

/** Atomic JSON write (write temp file, then rename). */
function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function isPlainObject(v) { return v && typeof v === 'object' && !Array.isArray(v); }
function deepMerge(target, src) {
  if (!isPlainObject(src)) return target;
  for (const [k, v] of Object.entries(src)) {
    if (isPlainObject(v) && isPlainObject(target[k])) deepMerge(target[k], v);
    else target[k] = v;
  }
  return target;
}

function randomId(n = 8) { return crypto.randomBytes(n).toString('hex'); }

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function withTimeout(promise, ms, label = 'operation') {
  let t;
  return Promise.race([
    promise,
    new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`)), ms); }),
  ]).finally(() => clearTimeout(t));
}

/** True when something is already listening on host:port. */
function isPortInUse(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const sock = net.connect({ port, host });
    sock.setTimeout(700);
    sock.once('connect', () => { sock.destroy(); resolve(true); });
    sock.once('timeout', () => { sock.destroy(); resolve(false); });
    sock.once('error', () => resolve(false));
  });
}

async function findFreePort(start, tries = 25) {
  for (let p = start; p < start + tries; p++) {
    // eslint-disable-next-line no-await-in-loop
    if (!(await isPortInUse(p))) return p;
  }
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
    srv.on('error', reject);
  });
}

function killTree(child) {
  if (!child || child.exitCode !== null || child.killed) return;
  try {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    } else {
      child.kill('SIGKILL');
    }
  } catch { /* already gone */ }
}

/**
 * Run a process and collect output. Never throws: failures are returned as
 * { code: -1, error }. A timeout kills the whole process tree.
 */
function runProcess(cmd, args, { cwd, env, timeoutMs = 0, onLine, input } = {}) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(cmd, args, { cwd, env: env || process.env, windowsHide: true });
    } catch (err) {
      resolve({ code: -1, stdout: '', stderr: err.message, error: err, timedOut: false });
      return;
    }
    const MAX = 4 * 1024 * 1024;
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let done = false;
    const buf = { out: '', err: '' };
    const feed = (key, chunk) => {
      if (!onLine) return;
      buf[key] += chunk;
      let i;
      while ((i = buf[key].search(/\r?\n|\r/)) >= 0) {
        const line = buf[key].slice(0, i);
        buf[key] = buf[key].slice(i + 1).replace(/^\n/, '');
        if (line.trim()) { try { onLine(line, key); } catch { /* ignore */ } }
      }
    };
    child.stdout.on('data', (d) => { const s = d.toString('utf8'); if (stdout.length < MAX) stdout += s; feed('out', s); });
    child.stderr.on('data', (d) => { const s = d.toString('utf8'); if (stderr.length < MAX) stderr += s; feed('err', s); });
    const timer = timeoutMs ? setTimeout(() => { timedOut = true; killTree(child); }, timeoutMs) : null;
    const finish = (code, error) => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      if (onLine) { for (const k of ['out', 'err']) if (buf[k].trim()) { try { onLine(buf[k], k); } catch { /* ignore */ } } }
      resolve({ code, stdout, stderr, timedOut, error });
    };
    child.on('error', (err) => finish(-1, err));
    child.on('close', (code) => finish(code));
    try {
      if (input != null) child.stdin.end(input); else child.stdin.end();
    } catch { /* stdin closed */ }
  });
}

/**
 * How to run a Node script. Inside Electron we reuse the Electron binary as a
 * Node runtime (ELECTRON_RUN_AS_NODE), so learners never need Node installed.
 */
function nodeCommand(extraEnv = {}) {
  const env = { ...process.env, ...extraEnv };
  if (process.versions.electron) env.ELECTRON_RUN_AS_NODE = '1';
  return { cmd: process.execPath, env };
}

function rmrf(p) {
  try { fs.rmSync(p, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); } catch { /* ignore */ }
}

module.exports = {
  APP_ROOT, setLogger, log, readJson, writeJson, deepMerge, randomId, sleep, withTimeout,
  isPortInUse, findFreePort, killTree, runProcess, nodeCommand, rmrf,
};
