'use strict';
const fs = require('fs');
const path = require('path');
const { Pool, types } = require('pg');

// Keep DATE / TIMESTAMP values exactly as PostgreSQL prints them. The default
// parser converts them to local-time JS Dates, which shifts days in UTC+ zones.
for (const oid of [1082, 1114, 1184]) types.setTypeParser(oid, (v) => v);
const { log, randomId, withTimeout, isPortInUse, findFreePort, rmrf } = require('../lib/util');
const seed = require('../../content/seed');

/**
 * PostgreSQL for learners.
 *  - "embedded": real PostgreSQL binaries shipped inside the app (embedded-postgres),
 *    data kept in the user's profile, listening on localhost only.
 *  - "external": the learner's own server via a connection string.
 * Everything QA Forge creates lives in the `qaforge` database, schema `qa_shop`.
 */
const DB_NAME = 'qaforge';
const PLAY_SCHEMA = 'qa_shop';

class PostgresService {
  constructor({ dataRoot, getConfig, saveConfig }) {
    this.dataDir = path.join(dataRoot, 'postgres', 'data');
    this.getConfig = getConfig;
    this.saveConfig = saveConfig;
    this.pg = null; // EmbeddedPostgres instance
    this.pool = null;
    this.state = 'stopped';
  }

  cfg() { return this.getConfig().postgres; }
  isInitialized() { return fs.existsSync(path.join(this.dataDir, 'PG_VERSION')); }

  ensurePassword() {
    const c = this.cfg();
    if (!c.password) { c.password = randomId(12); this.saveConfig({ postgres: { password: c.password } }); }
    return c.password;
  }

  async embedded() {
    const c = this.cfg();
    const mod = await import('embedded-postgres');
    const EmbeddedPostgres = mod.default || mod.EmbeddedPostgres;
    return new EmbeddedPostgres({
      databaseDir: this.dataDir,
      user: 'postgres',
      password: this.ensurePassword(),
      port: c.port,
      persistent: true,
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
      onLog: (m) => log().info(`[postgres] ${String(m).trim()}`),
      onError: (m) => log().warn(`[postgres] ${String(m).trim()}`),
    });
  }

  connectionConfig(database = DB_NAME) {
    const c = this.cfg();
    if (c.mode === 'external') return { connectionString: c.externalUrl };
    return { host: '127.0.0.1', port: c.port, user: 'postgres', password: c.password, database };
  }

  /** Learner-facing connection string (for DBeaver, pgAdmin, psql…). */
  connectionString() {
    const c = this.cfg();
    if (c.mode === 'external') return c.externalUrl;
    return `postgresql://postgres:${c.password}@localhost:${c.port}/${DB_NAME}`;
  }

  async canConnect(database = 'postgres') {
    const cfg = this.connectionConfig(database);
    const pool = new Pool({ ...cfg, max: 1, connectionTimeoutMillis: 3000 });
    try { await pool.query('SELECT 1'); return true; } catch { return false; } finally { await pool.end().catch(() => {}); }
  }

  /** First-time setup: create the cluster. Safe to call repeatedly. */
  async initialise(onLine = () => {}) {
    if (this.cfg().mode === 'external') return;
    if (this.isInitialized()) { onLine('Database cluster already initialised.'); return; }
    if (fs.existsSync(this.dataDir)) { onLine('Removing an incomplete previous setup…'); rmrf(this.dataDir); }
    fs.mkdirSync(path.dirname(this.dataDir), { recursive: true });
    this.ensurePassword();
    onLine('Running initdb (creates the database cluster, ~20s)…');
    this.pg = await this.embedded();
    await withTimeout(this.pg.initialise(), 180000, 'initdb');
    onLine('Cluster created.');
  }

  async start(onLine = () => {}) {
    const c = this.cfg();
    if (c.mode === 'external') {
      if (!c.externalUrl) throw new Error('No external PostgreSQL URL configured.');
      onLine('Connecting to your PostgreSQL server…');
      this.pool = new Pool({ connectionString: c.externalUrl, max: 4, connectionTimeoutMillis: 5000 });
      await this.pool.query('SELECT 1');
      await this.ensureSchema(onLine);
      return;
    }
    if (!this.isInitialized()) await this.initialise(onLine);
    this.ensurePassword();

    if (await isPortInUse(c.port)) {
      if (await this.canConnect()) {
        onLine(`Reusing PostgreSQL already running on port ${c.port}.`);
      } else {
        const port = await findFreePort(c.port + 1);
        onLine(`Port ${c.port} is used by another program, switching to ${port}.`);
        this.saveConfig({ postgres: { port } });
      }
    }
    if (!(await isPortInUse(this.cfg().port))) {
      this.pg = await this.embedded();
      onLine(`Starting PostgreSQL on port ${this.cfg().port}…`);
      try {
        await withTimeout(this.pg.start(), 60000, 'PostgreSQL start');
      } catch (err) {
        // A crash can leave a stale lock file behind; remove it and retry once.
        const pid = path.join(this.dataDir, 'postmaster.pid');
        if (fs.existsSync(pid)) {
          onLine('Found a stale lock file from a previous crash, cleaning up and retrying…');
          rmrf(pid);
          this.pg = await this.embedded();
          await withTimeout(this.pg.start(), 60000, 'PostgreSQL start');
        } else {
          throw friendlyPgError(err);
        }
      }
    }
    await this.ensureDatabase(onLine);
    this.pool = new Pool({ ...this.connectionConfig(), max: 4, connectionTimeoutMillis: 5000 });
    await this.pool.query('SELECT 1');
    await this.ensureSchema(onLine);
  }

  async ensureDatabase(onLine) {
    const admin = new Pool({ ...this.connectionConfig('postgres'), max: 1, connectionTimeoutMillis: 5000 });
    try {
      const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [DB_NAME]);
      if (!rowCount) { onLine(`Creating database "${DB_NAME}"…`); await admin.query(`CREATE DATABASE ${DB_NAME}`); }
    } finally { await admin.end().catch(() => {}); }
  }

  async ensureSchema(onLine = () => {}, force = false) {
    const { rowCount } = await this.pool.query(
      "SELECT 1 FROM information_schema.tables WHERE table_schema = $1 AND table_name = 'bugs'", [PLAY_SCHEMA]);
    if (rowCount && !force) return;
    onLine('Loading the QA sample dataset (users, products, orders, test cases, bugs)…');
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`DROP SCHEMA IF EXISTS ${PLAY_SCHEMA} CASCADE`);
      await client.query(`CREATE SCHEMA ${PLAY_SCHEMA}`);
      await client.query(`SET LOCAL search_path TO ${PLAY_SCHEMA}`);
      await client.query(seed.sql);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally { client.release(); }
  }

  async stop() {
    const pool = this.pool; this.pool = null;
    if (pool) await pool.end().catch(() => {});
    const pg = this.pg; this.pg = null;
    if (pg) await withTimeout(pg.stop(), 20000, 'PostgreSQL stop').catch((e) => log().warn(e.message));
  }

  /** Wipe the cluster entirely (Settings → Repair). */
  async resetData() {
    await this.stop();
    rmrf(this.dataDir);
  }

  requirePool() {
    if (!this.pool) throw new Error('PostgreSQL is not running. Start it in Settings → Environment.');
    return this.pool;
  }

  /** Playground query against the sample dataset. */
  async playgroundQuery(sql) {
    const client = await this.requirePool().connect();
    const started = Date.now();
    try {
      await client.query(`SET statement_timeout = 8000; SET search_path TO ${PLAY_SCHEMA}, public`);
      const res = await client.query({ text: sql, rowMode: 'array' });
      const results = (Array.isArray(res) ? res : [res]).map(toTable);
      return { ok: true, results, ms: Date.now() - started };
    } catch (err) {
      return { ok: false, error: pgErrorText(err, sql), ms: Date.now() - started };
    } finally {
      await client.query('RESET statement_timeout; RESET search_path').catch(() => {});
      client.release();
    }
  }

  async schemaInfo() {
    const { rows } = await this.requirePool().query(
      `SELECT table_name, column_name, data_type FROM information_schema.columns
       WHERE table_schema = $1 ORDER BY table_name, ordinal_position`, [PLAY_SCHEMA]);
    const tables = {};
    for (const r of rows) (tables[r.table_name] ||= []).push({ name: r.column_name, type: r.data_type });
    return tables;
  }

  /**
   * Grade a SQL exercise: run the learner's SQL and the reference solution in
   * two throw-away transactions on a fresh copy of the dataset, then compare.
   */
  async gradeSql(ex, userSql) {
    const user = await this.runIsolated(ex, userSql);
    if (!user.ok) return { pass: false, error: user.error };
    const ref = await this.runIsolated(ex, ex.solution);
    if (!ref.ok) return { pass: false, error: `Reference solution failed (please report): ${ref.error}` };
    const a = normalizeRows(user.table, ex.ordered);
    const b = normalizeRows(ref.table, ex.ordered);
    const sameCols = user.table.fields.length === ref.table.fields.length;
    const pass = sameCols && JSON.stringify(a) === JSON.stringify(b);
    return { pass, actual: user.table, expected: ref.table, sameCols };
  }

  async runIsolated(ex, sql) {
    if (!sql || !sql.trim()) return { ok: false, error: 'Your query is empty.' };
    const client = await this.requirePool().connect();
    const schema = `ex_${randomId(5)}`;
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL statement_timeout = 8000');
      await client.query(`CREATE SCHEMA ${schema}`);
      await client.query(`SET LOCAL search_path TO ${schema}`);
      // Project exercises bring their own dataset (ex.seedSql); tracks use the QA shop data.
      await client.query(ex.seedSql || seed.sql);
      if (ex.setup) await client.query(ex.setup);
      await client.query('SAVEPOINT learner');
      let res;
      try {
        res = await client.query({ text: sql, rowMode: 'array' });
      } catch (err) {
        return { ok: false, error: pgErrorText(err, sql) };
      }
      if (ex.check) res = await client.query({ text: ex.check, rowMode: 'array' });
      const last = Array.isArray(res) ? res[res.length - 1] : res;
      if (!last || !last.fields || !last.fields.length) {
        return { ok: false, error: 'Your SQL did not return any rows. Did you forget the SELECT?' };
      }
      return { ok: true, table: toTable(last) };
    } catch (err) {
      return { ok: false, error: pgErrorText(err, sql) };
    } finally {
      await client.query('ROLLBACK').catch(() => {});
      client.release();
    }
  }
}

function cell(v) {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? String(v) : v.toISOString().replace('T00:00:00.000Z', '');
  if (Buffer.isBuffer(v)) return `\\x${v.toString('hex')}`;
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

function toTable(res) {
  const fields = (res.fields || []).map((f) => f.name);
  const rows = (res.rows || []).slice(0, 1000).map((r) => (Array.isArray(r) ? r : Object.values(r)).map(cell));
  return { command: res.command, rowCount: res.rowCount, fields, rows, truncated: (res.rows || []).length > 1000 };
}

function normalizeRows(table, ordered) {
  const rows = table.rows.map((r) => r.map((v) => (v === null ? null : normNum(v))));
  if (!ordered) rows.sort((x, y) => (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1));
  return rows;
}

/** '66.70' and '66.7' should compare equal; leave non-numbers alone. */
function normNum(v) {
  if (/^-?\d+(\.\d+)?$/.test(v)) return String(Number(v));
  return v;
}

function pgErrorText(err, sql) {
  let msg = err.message || String(err);
  if (err.position && sql) {
    const pos = Number(err.position) - 1;
    const before = sql.slice(0, pos);
    const line = before.split('\n').length;
    msg += ` (line ${line})`;
  }
  if (err.hint) msg += `\nHint: ${err.hint}`;
  if (err.code === '57014') msg = 'Query cancelled: it ran for more than 8 seconds.';
  return msg;
}

function friendlyPgError(err) {
  const m = String(err && err.message || err);
  if (/administrative permissions|administrator/i.test(m)) {
    return new Error('PostgreSQL refuses to run with Administrator rights. Close QA Forge and start it normally (not "Run as administrator").');
  }
  if (/0xC0000135|VCRUNTIME|MSVCP/i.test(m)) {
    return new Error('PostgreSQL needs the Microsoft Visual C++ Redistributable. Install it from https://aka.ms/vs/17/release/vc_redist.x64.exe and retry.');
  }
  return err instanceof Error ? err : new Error(m);
}

module.exports = { PostgresService, DB_NAME, PLAY_SCHEMA };
