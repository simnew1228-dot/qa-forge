'use strict';
const path = require('path');
const { EventEmitter } = require('events');
const { log } = require('../lib/util');
const { PythonService } = require('./python');
const { PostgresService } = require('./postgres');
const { MongoService } = require('./mongo');
const { BrowserService } = require('./browsers');
const { DemoServer } = require('./demo-server');

/**
 * Owns every background service and its status. Nothing here throws to the
 * caller: a failing service is reported as state "error" with a readable
 * message, and the rest of the app keeps working.
 */
const LABELS = {
  python: 'Python 3', postgres: 'PostgreSQL', mongo: 'MongoDB', browser: 'Browser for Playwright', demo: 'Demo shop',
};

class ServiceManager extends EventEmitter {
  constructor({ stores, dataRoot, resourcesPath, appRoot }) {
    super();
    const getConfig = () => stores.getConfig();
    const saveConfig = (p) => stores.saveConfig(p);
    this.stores = stores;
    this.python = new PythonService({ getConfig });
    this.postgres = new PostgresService({ dataRoot, getConfig, saveConfig });
    this.mongo = new MongoService({ dataRoot, resourcesPath, appRoot, getConfig, saveConfig });
    this.browsers = new BrowserService({ dataRoot, appRoot, getConfig });
    this.demo = new DemoServer({ siteDir: path.join(appRoot, 'demo-site') });
    this.status = {};
    for (const id of Object.keys(LABELS)) this.status[id] = { id, label: LABELS[id], state: 'unknown', detail: '' };
    this.busy = new Set();
  }

  set(id, patch) {
    this.status[id] = { ...this.status[id], ...patch, updatedAt: Date.now() };
    this.emit('status', this.list());
  }

  list() { return Object.values(this.status); }

  logger(step) {
    return (line) => {
      log().info(`[${step}] ${line}`);
      this.emit('log', { step, line: String(line).slice(0, 500) });
    };
  }

  async guard(id, fn) {
    if (this.busy.has(id)) return this.status[id];
    this.busy.add(id);
    try {
      await fn();
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      log().error(`[${id}]`, err);
      this.emit('log', { step: id, line: `Error: ${msg}` });
      this.set(id, { state: 'error', detail: msg });
    } finally {
      this.busy.delete(id);
    }
    return this.status[id];
  }

  // ------------------------------------------------------------------ individual services
  detectPython() {
    return this.guard('python', async () => {
      this.set('python', { state: 'starting', detail: 'Looking for Python…' });
      const py = await this.python.detect();
      if (!py) {
        this.set('python', { state: 'missing', detail: 'Python 3.9+ not found. Needed only for Python exercises.' });
      } else {
        this.set('python', {
          state: 'ready', version: py.version,
          detail: `Python ${py.version}${py.playwright ? ` · Playwright ${py.playwright}` : ' · Python Playwright not installed'}`,
          extra: { playwright: py.playwright || null },
        });
      }
    });
  }

  startPostgres() {
    return this.guard('postgres', async () => {
      this.set('postgres', { state: 'starting', detail: 'Starting PostgreSQL…' });
      await this.postgres.start(this.logger('postgres'));
      this.set('postgres', { state: 'ready', detail: this.postgres.connectionString(), extra: { mode: this.postgres.cfg().mode } });
    });
  }

  startMongo() {
    return this.guard('mongo', async () => {
      this.set('mongo', { state: 'starting', detail: 'Starting MongoDB…' });
      await this.mongo.start(this.logger('mongo'));
      this.set('mongo', { state: 'ready', detail: this.mongo.uri().replace('/?directConnection=true', '/qa_shop'), extra: { mode: this.mongo.cfg().mode } });
    });
  }

  detectBrowser() {
    return this.guard('browser', async () => {
      const have = this.browsers.detect();
      const ch = this.browsers.effectiveChannel('javascript');
      const names = { msedge: 'Microsoft Edge', chrome: 'Google Chrome', chromium: 'Playwright Chromium' };
      if (!ch) this.set('browser', { state: 'missing', detail: 'No supported browser found. Install Edge/Chrome or download Chromium.', extra: have });
      else this.set('browser', { state: 'ready', detail: `Using ${names[ch]}`, extra: { ...have, channel: ch } });
    });
  }

  startDemo() {
    return this.guard('demo', async () => {
      const url = await this.demo.start();
      this.set('demo', { state: 'ready', detail: url });
    });
  }

  /** Called at startup (after setup is complete). Services start in parallel. */
  async startAll() {
    const cfg = this.stores.getConfig();
    const jobs = [this.detectPython(), this.detectBrowser(), this.startDemo()];
    if (cfg.postgres.mode !== 'skip') jobs.push(this.startPostgres()); else this.set('postgres', { state: 'skipped', detail: 'Skipped during setup' });
    if (cfg.mongo.mode !== 'skip') jobs.push(this.startMongo()); else this.set('mongo', { state: 'skipped', detail: 'Skipped during setup' });
    await Promise.allSettled(jobs);
  }

  async stopAll() {
    await Promise.allSettled([this.postgres.stop(), this.mongo.stop(), this.demo.stop()]);
  }

  // ------------------------------------------------------------------ setup wizard + settings actions
  async runStep(step, opts = {}) {
    const say = this.logger(step);
    try {
      switch (step) {
        case 'python':
          if (opts.install === 'winget') {
            await this.guard('python', async () => {
              this.set('python', { state: 'starting', detail: 'Installing Python with winget (a few minutes)…' });
              await this.python.installWithWinget(say);
            });
          }
          if (opts.pipPlaywright) {
            await this.guard('python', async () => {
              this.set('python', { state: 'starting', detail: 'Installing the Python Playwright package…' });
              await this.python.installPlaywright(say);
            });
          }
          if (opts.path !== undefined) this.stores.saveConfig({ python: { path: opts.path } });
          return this.detectPython();
        case 'postgres':
          if (opts.mode) this.stores.saveConfig({ postgres: { mode: opts.mode, externalUrl: opts.externalUrl || '' } });
          if (this.stores.getConfig().postgres.mode === 'skip') { await this.postgres.stop(); this.set('postgres', { state: 'skipped', detail: 'Skipped' }); return this.status.postgres; }
          await this.postgres.stop();
          return this.startPostgres();
        case 'mongo':
          if (opts.mode) this.stores.saveConfig({ mongo: { mode: opts.mode, externalUrl: opts.externalUrl || '' } });
          if (this.stores.getConfig().mongo.mode === 'skip') { await this.mongo.stop(); this.set('mongo', { state: 'skipped', detail: 'Skipped' }); return this.status.mongo; }
          await this.mongo.stop();
          return this.startMongo();
        case 'browser':
          if (opts.channel) this.stores.saveConfig({ browser: { channel: opts.channel } });
          if (opts.download) {
            await this.guard('browser', async () => {
              this.set('browser', { state: 'starting', detail: 'Downloading Chromium (~150 MB)…' });
              await this.browsers.installChromium(say);
            });
          }
          return this.detectBrowser();
        default:
          throw new Error(`Unknown setup step ${step}`);
      }
    } catch (err) {
      say(`Error: ${err.message}`);
      return { state: 'error', detail: err.message };
    }
  }

  async action(id, action) {
    const say = this.logger(id);
    try {
      if (action === 'restart' || action === 'start') {
        if (id === 'postgres') { await this.postgres.stop(); return this.startPostgres(); }
        if (id === 'mongo') { await this.mongo.stop(); return this.startMongo(); }
        if (id === 'python') return this.detectPython();
        if (id === 'browser') return this.detectBrowser();
        if (id === 'demo') return this.startDemo();
      }
      if (action === 'stop') {
        if (id === 'postgres') { await this.postgres.stop(); this.set(id, { state: 'stopped', detail: 'Stopped' }); }
        if (id === 'mongo') { await this.mongo.stop(); this.set(id, { state: 'stopped', detail: 'Stopped' }); }
        return this.status[id];
      }
      if (action === 'reseed') {
        if (id === 'postgres') { await this.postgres.ensureSchema(say, true); say('Sample data restored.'); }
        if (id === 'mongo') { await this.mongo.ensureSeed(say, true); say('Sample data restored.'); }
        return this.status[id];
      }
      if (action === 'repair') {
        // Wipe local data and initialise again: the "turn it off and on again" of databases.
        if (id === 'postgres') { this.set(id, { state: 'starting', detail: 'Re-creating the database…' }); await this.postgres.resetData(); return this.startPostgres(); }
        if (id === 'mongo') { this.set(id, { state: 'starting', detail: 'Re-creating the database…' }); await this.mongo.resetData(); return this.startMongo(); }
      }
      throw new Error(`Unsupported action ${action} for ${id}`);
    } catch (err) {
      this.set(id, { state: 'error', detail: err.message });
      return this.status[id];
    }
  }
}

module.exports = { ServiceManager };
