'use strict';
const { app } = require('electron');
const { log } = require('./lib/util');

/**
 * In-app updates from GitHub Releases (electron-updater).
 * Flow: Check → (available) Download → (downloaded) Restart & install.
 * The installer replaces the app in place; settings, progress and databases
 * live in the user's profile and are kept.
 */
let autoUpdater = null;
let last = { state: 'idle' };
let send = () => {};

function plainNotes(notes) {
  if (!notes) return '';
  const text = Array.isArray(notes) ? notes.map((n) => `${n.version}: ${n.note || ''}`).join('\n') : String(notes);
  return text.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h\d)>/gi, '\n').replace(/<li>/gi, '• ')
    .replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n').trim();
}

function emit(s) {
  last = { ...s, at: Date.now() };
  send(last);
}

function friendly(err) {
  const m = String(err && err.message || err);
  if (/404|latest\.yml|Cannot find/i.test(m)) return 'No published release was found yet. Check again after the first release is published.';
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|net::ERR/i.test(m)) return 'Could not reach GitHub. Check your internet connection and try again.';
  if (/rate limit/i.test(m)) return 'GitHub rate limit reached. Please try again in an hour.';
  return m.split('\n')[0].slice(0, 300);
}

function init(sender) {
  send = sender;
  if (!app.isPackaged) { last = { state: 'dev' }; return; }
  try {
    ({ autoUpdater } = require('electron-updater'));
  } catch (err) {
    log().error('electron-updater unavailable', err);
    last = { state: 'error', message: 'Updater component missing.' };
    return;
  }
  autoUpdater.logger = log();
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowPrerelease = false;
  autoUpdater.on('checking-for-update', () => emit({ state: 'checking' }));
  autoUpdater.on('update-available', (info) => emit({ state: 'available', version: info.version, date: info.releaseDate, notes: plainNotes(info.releaseNotes) }));
  autoUpdater.on('update-not-available', (info) => emit({ state: 'latest', version: info.version }));
  autoUpdater.on('download-progress', (p) => emit({ state: 'downloading', version: last.version, notes: last.notes, percent: p.percent, transferred: p.transferred, total: p.total, bytesPerSecond: p.bytesPerSecond }));
  autoUpdater.on('update-downloaded', (info) => emit({ state: 'downloaded', version: info.version, notes: last.notes || plainNotes(info.releaseNotes) }));
  autoUpdater.on('error', (err) => emit({ state: 'error', message: friendly(err), version: last.version }));
}

async function check() {
  if (!autoUpdater) return last;
  try {
    await autoUpdater.checkForUpdates();
  } catch (err) {
    emit({ state: 'error', message: friendly(err) });
  }
  return last;
}

async function download() {
  if (!autoUpdater) return last;
  try {
    emit({ ...last, state: 'downloading', percent: 0 });
    await autoUpdater.downloadUpdate();
  } catch (err) {
    emit({ state: 'error', message: friendly(err) });
  }
  return last;
}

/** Stops services first (via beforeInstall), then quits and runs the installer silently. */
async function install(beforeInstall) {
  if (!autoUpdater || last.state !== 'downloaded') return last;
  emit({ ...last, state: 'installing' });
  try { await beforeInstall(); } catch (err) { log().warn('beforeInstall failed', err); }
  setImmediate(() => autoUpdater.quitAndInstall(true, true));
  return last;
}

function status() { return last; }

module.exports = { init, check, download, install, status };
