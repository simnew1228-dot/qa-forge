'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { MongoClient } = require('mongodb');
const { sleep, isPortInUse, findFreePort, killTree, rmrf, withTimeout } = require('../lib/util');
const seed = require('../../content/seed');

const MONGO_VERSION = '7.0.14';
const PLAY_DB = 'qa_shop';
const EXE = process.platform === 'win32' ? 'mongod.exe' : 'mongod';

/**
 * MongoDB for learners. The installer ships mongod.exe (resources/mongodb);
 * if it is missing (dev mode) the setup wizard can download it once.
 */
class MongoService {
  constructor({ dataRoot, resourcesPath, appRoot, getConfig, saveConfig }) {
    this.dataRoot = dataRoot;
    this.dbPath = path.join(dataRoot, 'mongodb', 'data');
    this.resourcesPath = resourcesPath;
    this.appRoot = appRoot;
    this.getConfig = getConfig;
    this.saveConfig = saveConfig;
    this.proc = null;
    this.client = null;
    this.lastLines = [];
  }

  cfg() { return this.getConfig().mongo; }

  binaryCandidates() {
    const c = this.cfg();
    return [
      c.binaryPath,
      this.resourcesPath && path.join(this.resourcesPath, 'mongodb', EXE),
      path.join(this.appRoot, 'vendor', 'mongodb', EXE),
    ].filter(Boolean);
  }

  findBinary() { return this.binaryCandidates().find((p) => fs.existsSync(p)) || null; }

  uri() {
    const c = this.cfg();
    return c.mode === 'external' ? c.externalUrl : `mongodb://127.0.0.1:${c.port}/?directConnection=true`;
  }

  /** One-time download of the MongoDB server (only when not bundled). */
  async download(onLine = () => {}) {
    const { MongoBinary } = require('mongodb-memory-server-core');
    const downloadDir = path.join(this.dataRoot, 'mongodb', 'bin');
    fs.mkdirSync(downloadDir, { recursive: true });
    process.env.MONGOMS_DOWNLOAD_DIR = downloadDir;
    onLine(`Downloading MongoDB ${MONGO_VERSION} server (one time, a few hundred MB)…`);
    const bin = await MongoBinary.getPath({ version: MONGO_VERSION, downloadDir });
    if (!bin || !fs.existsSync(bin)) throw new Error('MongoDB download finished but mongod was not found.');
    this.saveConfig({ mongo: { binaryPath: bin } });
    onLine(`MongoDB server ready at ${bin}`);
    return bin;
  }

  async ping(uri = this.uri(), timeout = 1500) {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: timeout, connectTimeoutMS: timeout });
    try { await client.connect(); await client.db('admin').command({ ping: 1 }); return true; } catch { return false; } finally { await client.close().catch(() => {}); }
  }

  async start(onLine = () => {}) {
    const c = this.cfg();
    if (c.mode === 'external') {
      if (!c.externalUrl) throw new Error('No external MongoDB URI configured.');
      onLine('Connecting to your MongoDB server…');
      await this.connect();
      await this.ensureSeed(onLine);
      return;
    }
    if (await isPortInUse(c.port)) {
      if (await this.ping()) {
        onLine(`Reusing MongoDB already running on port ${c.port}.`);
        await this.connect();
        await this.ensureSeed(onLine);
        return;
      }
      const port = await findFreePort(c.port + 1);
      onLine(`Port ${c.port} is used by another program, switching to ${port}.`);
      this.saveConfig({ mongo: { port } });
    }
    let bin = this.findBinary();
    if (!bin) bin = await this.download(onLine);

    fs.mkdirSync(this.dbPath, { recursive: true });
    const port = this.cfg().port;
    onLine(`Starting MongoDB on port ${port}…`);
    this.lastLines = [];
    const proc = spawn(bin, ['--dbpath', this.dbPath, '--port', String(port), '--bind_ip', '127.0.0.1',
      '--quiet', '--wiredTigerCacheSizeGB', '0.25'], { windowsHide: true });
    this.proc = proc;
    let exited = null;
    const keep = (d) => {
      for (const line of d.toString('utf8').split(/\r?\n/)) {
        if (!line.trim()) continue;
        this.lastLines.push(line);
        if (this.lastLines.length > 60) this.lastLines.shift();
      }
    };
    proc.stdout.on('data', keep);
    proc.stderr.on('data', keep);
    proc.on('error', (err) => { exited = { code: -1, err }; });
    proc.on('exit', (code) => { exited = exited || { code }; if (this.proc === proc) this.proc = null; });

    const deadline = Date.now() + 45000;
    while (Date.now() < deadline) {
      if (exited) throw this.explainExit(exited);
      // eslint-disable-next-line no-await-in-loop
      if (await this.ping(this.uri(), 1000)) break;
      // eslint-disable-next-line no-await-in-loop
      await sleep(500);
    }
    if (exited) throw this.explainExit(exited);
    await this.connect();
    await this.ensureSeed(onLine);
  }

  explainExit({ code, err }) {
    if (err) return new Error(`Could not start mongod: ${err.message}`);
    if (code === 3221225781 || code === -1073741515) {
      return new Error('MongoDB needs the Microsoft Visual C++ Redistributable. Install it from https://aka.ms/vs/17/release/vc_redist.x64.exe and retry.');
    }
    const errors = this.lastLines
      .map((l) => { try { const j = JSON.parse(l); return ['E', 'F'].includes(j.s) ? j.msg + (j.attr && j.attr.error ? `: ${JSON.stringify(j.attr.error)}` : '') : null; } catch { return null; } })
      .filter(Boolean);
    return new Error(`mongod exited with code ${code}. ${errors.slice(-3).join(' | ') || this.lastLines.slice(-3).join(' ')}`);
  }

  async connect() {
    if (this.client) return this.client;
    const client = new MongoClient(this.uri(), { serverSelectionTimeoutMS: 5000 });
    await client.connect();
    this.client = client;
    return client;
  }

  async ensureSeed(onLine = () => {}, force = false) {
    const db = this.client.db(PLAY_DB);
    const count = await db.collection('bugs').estimatedDocumentCount().catch(() => 0);
    if (count && !force) return;
    onLine('Loading the QA sample dataset into MongoDB…');
    await db.dropDatabase().catch(() => {});
    for (const [name, docs] of Object.entries(seed.mongo)) {
      // eslint-disable-next-line no-await-in-loop
      if (docs.length) await db.collection(name).insertMany(structuredClone(docs));
    }
  }

  async collections() {
    const db = (await this.connect()).db(PLAY_DB);
    const list = await db.listCollections().toArray();
    const out = [];
    for (const c of list.sort((a, b) => a.name.localeCompare(b.name))) {
      // eslint-disable-next-line no-await-in-loop
      out.push({ name: c.name, count: await db.collection(c.name).estimatedDocumentCount() });
    }
    return out;
  }

  async stop() {
    const client = this.client; this.client = null;
    const proc = this.proc;
    if (client && proc) {
      await client.db('admin').command({ shutdown: 1 }).catch(() => {});
    }
    if (client) await client.close().catch(() => {});
    if (proc) {
      const gone = new Promise((r) => { if (proc.exitCode !== null) r(); else proc.once('exit', r); });
      await withTimeout(gone, 10000, 'mongod shutdown').catch(() => killTree(proc));
    }
    this.proc = null;
  }

  async resetData() {
    await this.stop();
    rmrf(this.dbPath);
  }

  isRunning() { return !!this.client; }
}

module.exports = { MongoService, MONGO_VERSION, PLAY_DB };
