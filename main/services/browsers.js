'use strict';
const fs = require('fs');
const path = require('path');
const { runProcess, nodeCommand } = require('../lib/util');

/**
 * Browsers for Playwright. Windows 10/11 always ships Microsoft Edge, so by
 * default we drive Edge through Playwright's "msedge" channel and nothing has
 * to be downloaded. Learners can optionally download Playwright's Chromium.
 */
function existing(paths) { return paths.filter(Boolean).find((p) => { try { return fs.existsSync(p); } catch { return false; } }) || null; }

function edgePath() {
  if (process.platform !== 'win32') return null;
  return existing([
    process.env['ProgramFiles(x86)'] && path.join(process.env['ProgramFiles(x86)'], 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    process.env.ProgramFiles && path.join(process.env.ProgramFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ]);
}

function chromePath() {
  if (process.platform !== 'win32') return null;
  return existing([
    process.env.ProgramFiles && path.join(process.env.ProgramFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    process.env['ProgramFiles(x86)'] && path.join(process.env['ProgramFiles(x86)'], 'Google', 'Chrome', 'Application', 'chrome.exe'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ]);
}

class BrowserService {
  constructor({ dataRoot, appRoot, getConfig }) {
    this.browsersPath = path.join(dataRoot, 'ms-playwright');
    this.appRoot = appRoot;
    this.getConfig = getConfig;
  }

  chromiumInstalled() {
    try { return fs.readdirSync(this.browsersPath).some((d) => d.startsWith('chromium')); } catch { return false; }
  }

  detect() {
    return { msedge: !!edgePath(), chrome: !!chromePath(), chromium: this.chromiumInstalled() };
  }

  /** The channel actually used, falling back to whatever is available. */
  effectiveChannel(lang) {
    const want = (this.getConfig().browser || {}).channel || 'msedge';
    const have = this.detect();
    // Python Playwright pins its own browser build, so prefer a system browser there.
    if (want === 'chromium' && have.chromium && lang !== 'python') return 'chromium';
    if (want === 'chrome' && have.chrome) return 'chrome';
    if (have.msedge) return 'msedge';
    if (have.chrome) return 'chrome';
    if (have.chromium && lang !== 'python') return 'chromium';
    return null;
  }

  env() { return { PLAYWRIGHT_BROWSERS_PATH: this.browsersPath }; }

  cliPath() {
    const p = path.join(this.appRoot, 'node_modules', 'playwright', 'cli.js');
    if (!fs.existsSync(p)) throw new Error('Playwright CLI not found inside the app.');
    return p;
  }

  async installChromium(onLine) {
    const { cmd, env } = nodeCommand(this.env());
    const r = await runProcess(cmd, [this.cliPath(), 'install', 'chromium'], { env, timeoutMs: 20 * 60 * 1000, onLine });
    if (r.code !== 0) throw new Error(`Chromium download failed (exit ${r.code}). ${(r.stderr || r.stdout).slice(-400)}`);
    return this.detect();
  }
}

module.exports = { BrowserService, edgePath, chromePath };
