'use strict';
/**
 * QA Forge MongoDB harness: runs learner JavaScript against MongoDB in a child
 * process so an infinite loop or crash can never take the app down.
 *
 *   node harness-mongo.js <job.json>
 * job = { uri, mode: 'playground' | 'grade', db, code, solution, check, ordered, seed }
 * Learner code receives `db` (a MongoDB Node.js driver Db) and may either be a
 * single expression or a function body that uses `return`.
 */
const fs = require('fs');
const path = require('path');
const Module = require('module');

process.env.NODE_PATH = [path.join(__dirname, '..', 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
Module._initPaths();
const { MongoClient, ObjectId } = require('mongodb');

const MARK = '__QAFORGE_RESULT__';
function finish(obj) {
  process.stdout.write(`\n${MARK}${JSON.stringify(obj)}\n`, () => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
function compile(code) {
  const src = String(code || '').trim().replace(/;+\s*$/, '');
  if (!src) throw new Error('Your code is empty.');
  try { return new AsyncFunction('db', 'ObjectId', `return (\n${src}\n);`); } catch { /* not a single expression */ }
  return new AsyncFunction('db', 'ObjectId', String(code));
}

async function run(fn, db) {
  let value = await fn(db, ObjectId);
  if (value && typeof value.toArray === 'function') value = await value.toArray(); // forgot .toArray()
  return value;
}

function plain(v) {
  return JSON.parse(JSON.stringify(v === undefined ? null : v, (k, x) => {
    if (x && typeof x === 'object' && x._bsontype === 'ObjectId') return String(x);
    if (typeof x === 'bigint') return Number(x);
    return x;
  }));
}

function normalize(v, ordered) {
  const p = plain(v);
  const sortKeys = (x) => {
    if (Array.isArray(x)) return x.map(sortKeys);
    if (x && typeof x === 'object') return Object.fromEntries(Object.keys(x).sort().map((k) => [k, sortKeys(x[k])]));
    return x;
  };
  const s = sortKeys(p);
  if (Array.isArray(s) && !ordered) return s.map((x) => JSON.stringify(x)).sort();
  return s;
}

async function seedDb(db, seed) {
  for (const [name, docs] of Object.entries(seed)) {
    if (docs.length) await db.collection(name).insertMany(structuredClone(docs));
  }
}

async function main() {
  const job = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const client = new MongoClient(job.uri, { serverSelectionTimeoutMS: 4000 });
  await client.connect();
  const dbs = [];
  try {
    if (job.mode === 'playground') {
      let fn;
      try { fn = compile(job.code); } catch (e) { return ({ ok: false, error: `SyntaxError: ${e.message}` }); }
      try {
        const value = await run(fn, client.db(job.db));
        return ({ ok: true, value: plain(value) });
      } catch (e) {
        return ({ ok: false, error: `${e.name}: ${e.message}` });
      }
    }

    // grade: learner and reference each get a fresh copy of the dataset
    const tag = Math.random().toString(36).slice(2, 8);
    const userDb = client.db(`qaf_ex_${tag}_u`);
    const refDb = client.db(`qaf_ex_${tag}_r`);
    dbs.push(userDb, refDb);
    await seedDb(userDb, job.seed);
    await seedDb(refDb, job.seed);

    let fn;
    try { fn = compile(job.code); } catch (e) { return ({ pass: false, error: `SyntaxError: ${e.message}` }); }
    let actual;
    try {
      actual = await run(fn, userDb);
      if (job.check) actual = await run(compile(job.check), userDb);
    } catch (e) {
      return ({ pass: false, error: `${e.name}: ${e.message}` });
    }
    let expected = await run(compile(job.solution), refDb);
    if (job.check) expected = await run(compile(job.check), refDb);
    const pass = JSON.stringify(normalize(actual, job.ordered)) === JSON.stringify(normalize(expected, job.ordered));
    return ({ pass, actual: plain(actual), expected: plain(expected) });
  } finally {
    for (const d of dbs) await d.dropDatabase().catch(() => {});
    await client.close().catch(() => {});
  }
}

// main() resolves only after the temporary databases are dropped.
main().then(finish, (e) => finish({ ok: false, pass: false, error: `${e.name}: ${e.message}` }));
