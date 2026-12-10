'use strict';
const { runProcess } = require('../lib/util');

/**
 * Finds a usable Python 3 interpreter. The Windows Store "python.exe" alias
 * prints nothing and exits with an error, so we require a parsed version.
 */
const CANDIDATES = process.platform === 'win32'
  ? [['py', ['-3']], ['python', []], ['python3', []]]
  : [['python3', []], ['python', []]];

async function probe(cmd, args) {
  const r = await runProcess(cmd, [...args, '--version'], { timeoutMs: 8000 });
  const m = /Python (\d+)\.(\d+)\.(\d+)/.exec(`${r.stdout} ${r.stderr}`);
  if (r.code !== 0 || !m) return null;
  const [major, minor] = [Number(m[1]), Number(m[2])];
  if (major < 3 || (major === 3 && minor < 9)) return { cmd, args, version: m[0].split(' ')[1], tooOld: true };
  return { cmd, args, version: m[0].split(' ')[1] };
}

class PythonService {
  constructor({ getConfig }) {
    this.getConfig = getConfig;
    this.info = null;
  }

  async detect() {
    const custom = (this.getConfig().python || {}).path;
    const list = custom ? [[custom, []], ...CANDIDATES] : CANDIDATES;
    for (const [cmd, args] of list) {
      // eslint-disable-next-line no-await-in-loop
      const found = await probe(cmd, args);
      if (found && !found.tooOld) {
        found.playwright = await this.playwrightVersion(found);
        this.info = found;
        return found;
      }
    }
    this.info = null;
    return null;
  }

  async playwrightVersion(py = this.info) {
    if (!py) return null;
    const r = await runProcess(py.cmd, [...py.args, '-c',
      'import importlib.metadata as m; print(m.version("playwright"))'], { timeoutMs: 15000 });
    return r.code === 0 ? r.stdout.trim() : null;
  }

  /** pip install --user playwright (no browser download: we use Edge/Chrome channels). */
  async installPlaywright(onLine) {
    const py = this.info || await this.detect();
    if (!py) throw new Error('Python was not found. Install Python first.');
    const r = await runProcess(py.cmd, [...py.args, '-m', 'pip', 'install', '--user', '--upgrade', 'playwright'],
      { timeoutMs: 10 * 60 * 1000, onLine });
    if (r.code !== 0) throw new Error(`pip install failed (exit ${r.code}). ${tail(r.stderr || r.stdout)}`);
    py.playwright = await this.playwrightVersion(py);
    return py;
  }

  /** Installs Python for the current user via winget (ships with Windows 10/11). */
  async installWithWinget(onLine) {
    const r = await runProcess('winget', ['install', '-e', '--id', 'Python.Python.3.12', '--scope', 'user',
      '--accept-package-agreements', '--accept-source-agreements', '--disable-interactivity'],
    { timeoutMs: 15 * 60 * 1000, onLine });
    if (r.code !== 0) {
      throw new Error(`winget could not install Python (exit ${r.code}). Download it from python.org instead and tick "Add python.exe to PATH". ${tail(r.stdout)}`);
    }
    // PATH changes only reach new processes; probe the default per-user location too.
    const local = process.env.LOCALAPPDATA;
    if (local) {
      const guess = require('path').join(local, 'Programs', 'Python', 'Python312', 'python.exe');
      const found = await probe(guess, []);
      if (found) { this.info = found; return found; }
    }
    return this.detect();
  }
}

function tail(s, n = 400) { s = String(s || '').trim(); return s.length > n ? `…${s.slice(-n)}` : s; }

module.exports = { PythonService };
