'use strict';
/**
 * QA Forge - Electron main process.
 *
 * Startup order is deliberately defensive:
 *  1. The window opens immediately (nothing slow happens before it).
 *  2. If first-run setup is not finished, the renderer shows the setup wizard,
 *     which provisions each service step by step with visible logs.
 *  3. Otherwise services start in the background; each reports its own
 *     status. A database that fails to start disables only the exercises
 *     that need it, and never crashes the app.
 */
const path = require('path');
const { app, BrowserWindow, ipcMain, shell, dialog, clipboard } = require('electron');
const elog = require('electron-log/main');
const { APP_ROOT, setLogger } = require('./lib/util');
const { Stores } = require('./lib/stores');
const { ServiceManager } = require('./services/manager');
const { Runner } = require('./runner');
const updater = require('./updater');
const content = require('../content');

elog.initialize();
elog.transports.file.maxSize = 5 * 1024 * 1024;
setLogger(elog);

let win = null;
let stores = null;
let services = null;
let runner = null;
let quitting = false;

function send(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

// ----------------------------------------------------------------- crash safety
process.on('uncaughtException', (err) => {
  elog.error('uncaughtException', err);
  send('app:error', { message: err && err.message ? err.message : String(err) });
});
process.on('unhandledRejection', (err) => {
  elog.error('unhandledRejection', err);
  send('app:error', { message: err && err.message ? err.message : String(err) });
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });
  app.whenReady().then(boot).catch((err) => {
    elog.error('boot failed', err);
    dialog.showErrorBox('QA Forge could not start', `${err.message}\n\nLog file: ${elog.transports.file.getFile().path}`);
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 1040,
    minHeight: 680,
    show: false,
    backgroundColor: '#F0F3F9',
    title: 'QA Forge',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(APP_ROOT, 'renderer', 'index.html'));

  // Links open in the user's browser; the app window never navigates away.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); if (/^https?:\/\//i.test(url)) shell.openExternal(url); }
  });
  win.webContents.on('render-process-gone', (_e, details) => {
    elog.error('renderer gone', details);
    if (!quitting && details.reason !== 'clean-exit') setTimeout(() => win && !win.isDestroyed() && win.reload(), 500);
  });
  win.on('closed', () => { win = null; });
}

async function boot() {
  const dataRoot = app.getPath('userData');
  stores = new Stores(dataRoot);
  services = new ServiceManager({ stores, dataRoot, resourcesPath: process.resourcesPath, appRoot: APP_ROOT });
  runner = new Runner({
    python: services.python, postgres: services.postgres, mongo: services.mongo,
    browsers: services.browsers, demo: services.demo, getConfig: () => stores.getConfig(),
  });
  services.on('status', (list) => send('services:update', list));
  services.on('log', (entry) => send('setup:log', entry));

  registerIpc();
  createWindow();
  updater.init((s) => send('updater:event', s));

  if (stores.getConfig().setupComplete) {
    services.startAll().catch((err) => elog.error('startAll', err));
  } else {
    // The wizard drives setup; the demo shop and detection are always safe to start.
    services.startDemo();
    services.detectPython();
    services.detectBrowser();
  }
  if (stores.getConfig().updates.autoCheck && app.isPackaged) {
    setTimeout(() => updater.check(), 10000);
  }
}

app.on('window-all-closed', () => app.quit());

app.on('before-quit', (e) => {
  if (quitting || !services) return;
  e.preventDefault();
  quitting = true;
  services.stopAll().catch(() => {}).finally(() => app.quit());
});

// ----------------------------------------------------------------- IPC
function handle(channel, fn) {
  ipcMain.handle(channel, async (_e, ...args) => {
    try {
      return await fn(...args);
    } catch (err) {
      elog.error(`[ipc ${channel}]`, err);
      throw new Error(err && err.message ? err.message : String(err));
    }
  });
}

function exerciseKey(track, ex) { return `${track}/${ex}`; }

function registerIpc() {
  handle('app:info', () => ({
    name: app.getName(),
    version: app.getVersion(),
    electron: process.versions.electron,
    node: process.versions.node,
    chrome: process.versions.chrome,
    platform: `${process.platform} ${process.arch}`,
    isPackaged: app.isPackaged,
    userData: app.getPath('userData'),
    logFile: elog.transports.file.getFile().path,
    repo: 'https://github.com/simnew1228-dot/qa-forge',
    homepage: 'https://simnew1228-dot.github.io/qa-forge/',
  }));
  handle('app:relaunch', () => { app.relaunch(); app.quit(); });

  handle('settings:get', () => stores.getConfig());
  handle('settings:set', (patch) => {
    const allowed = ['learnerName', 'languages', 'browser', 'updates', 'ui', 'python'];
    const clean = Object.fromEntries(Object.entries(patch || {}).filter(([k]) => allowed.includes(k)));
    const cfg = stores.saveConfig(clean);
    if (clean.browser) services.detectBrowser();
    return cfg;
  });

  handle('services:status', () => services.list());
  handle('services:action', ({ id, action }) => services.action(id, action));
  handle('setup:run', ({ step, options }) => services.runStep(step, options || {}));
  handle('setup:finish', async () => {
    stores.saveConfig({ setupComplete: true });
    services.startAll().catch((err) => elog.error('startAll', err));
    return stores.getConfig();
  });

  handle('content:roadmap', () => content.roadmap);
  handle('content:tracks', () => content.tracks.map(content.trackSummary));
  handle('content:projects', () => ({ stages: content.STAGES, projects: content.projects.map(content.projectSummary) }));
  handle('content:project', (id) => {
    const p = content.projects.find((x) => x.id === id);
    if (!p) throw new Error(`Unknown project ${id}`);
    return content.projectDetail(p);
  });
  handle('content:track', (id) => {
    const t = content.getTrack(id);
    if (!t) throw new Error(`Unknown track ${id}`);
    return content.trackDetail(t);
  });
  handle('content:exercise', ({ track, exercise }) => {
    const t = content.getTrack(track);
    const ex = content.getExercise(track, exercise);
    if (!t || !ex) throw new Error(`Unknown exercise ${track}/${exercise}`);
    const p = stores.getProgress().exercises[exerciseKey(track, exercise)];
    return content.publicExercise(t, ex, { revealSolution: !!(p && p.status === 'completed') });
  });

  handle('progress:get', () => stores.getProgress());
  handle('progress:roadmap', ({ id, status }) => stores.setRoadmap(id, status));
  handle('progress:saveCode', ({ track, exercise, lang, code }) => stores.saveCode(exerciseKey(track, exercise), lang, code));
  handle('progress:join', (track) => stores.joinTrack(track));
  handle('progress:reset', () => stores.resetProgress());

  handle('run:exercise', async ({ track, exercise, lang, code }) => {
    const ex = content.getExercise(track, exercise);
    if (!ex) throw new Error(`Unknown exercise ${track}/${exercise}`);
    const result = await runner.run({ ex, lang, code });
    stores.recordAttempt(exerciseKey(track, exercise), lang, code, result.status === 'pass');
    if (result.status === 'pass') {
      const pub = content.publicExercise(content.getTrack(track), ex, { revealSolution: true });
      result.solution = pub.solution;
      if (pub.review) result.review = pub.review;
    }
    return result;
  });

  handle('sql:query', (sql) => services.postgres.playgroundQuery(String(sql || '')));
  handle('sql:schema', () => services.postgres.schemaInfo());
  handle('mongo:run', (code) => runner.mongoPlayground(String(code || '')));
  handle('mongo:collections', () => services.mongo.collections());
  handle('demo:info', async () => {
    const url = await services.demo.start();
    const { VARIANTS, USER } = require('./services/demo-server');
    return { url, variants: VARIANTS, user: USER.username, password: USER.password };
  });

  handle('updater:status', () => updater.status());
  handle('updater:check', () => updater.check());
  handle('updater:download', () => updater.download());
  handle('updater:install', () => updater.install(async () => {
    quitting = true;
    await services.stopAll();
  }));

  handle('shell:open', (url) => {
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) throw new Error('Only web links can be opened.');
    return shell.openExternal(url);
  });
  handle('shell:openPath', (which) => {
    const target = which === 'logs' ? path.dirname(elog.transports.file.getFile().path) : app.getPath('userData');
    return shell.openPath(target);
  });
  handle('clipboard:write', (text) => { clipboard.writeText(String(text || '')); return true; });
}
