'use strict';
/**
 * Static checks of the learning content (no services needed):
 * - every exercise has the fields its kind needs, for every language
 * - every mutant can be applied to the code under test
 * - roadmap practice links point to real exercises
 */
const content = require('../content');
const { applyMutant } = require('../main/runner');
const { VARIANTS } = require('../main/services/demo-server');

const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
let count = 0;

const STAGE_RANK = { plan: 0, design: 1, execute: 2, report: 3 };
for (const t of content.all) {
  const isProject = t.type === 'project';
  if (isProject) {
    for (const k of ['kindLabel', 'level', 'product']) if (!t[k]) err(t.id, `project missing ${k}`);
    if (t.product && (!t.product.name || !t.product.description)) err(t.id, 'product needs name and description');
    const kinds = new Set(t.exercises.map((e) => e.kind));
    if (!kinds.has('sql') || !kinds.has('mongo')) err(t.id, 'a project must practise both PostgreSQL (sql) and MongoDB (mongo)');
    t.exercises.forEach((ex, i) => {
      if (!(ex.stage in STAGE_RANK)) err(`${t.id}/${ex.id}`, `stage must be plan, design, execute or report (got ${ex.stage})`);
      if (ex.concept !== ex.stage) err(`${t.id}/${ex.id}`, 'in projects, concept must equal stage');
      const prev = t.exercises[i - 1];
      if (prev && STAGE_RANK[ex.stage] < STAGE_RANK[prev.stage]) err(`${t.id}/${ex.id}`, `stage ${ex.stage} comes after ${prev.stage}`);
      if ((ex.kind === 'sql' && !ex.seedSql) || (ex.kind === 'mongo' && !ex.seedMongo)) err(`${t.id}/${ex.id}`, 'project database exercises must use the project dataset (seedSql / seedMongo)');
    });
    for (const s of ['plan', 'design', 'execute', 'report']) if (!t.exercises.some((e) => e.stage === s)) err(t.id, `no ${s} step`);
    const docs = t.docs || [];
    if (docs.length < 4) err(t.id, `a project needs at least 4 source documents (has ${docs.length})`);
    for (const d of docs) {
      for (const k of ['id', 'type', 'title', 'md']) if (!d[k]) err(`${t.id}/docs`, `document missing ${k}`);
      if (!Array.isArray(d.plain) || !d.plain.length) err(`${t.id}/docs/${d.id}`, 'plain must be a non-empty list of plain-language sentences');
      if (!Array.isArray(d.tests) || !d.tests.length) err(`${t.id}/docs/${d.id}`, 'tests must list the test ideas this document leads to');
      if (d.unlockedBy && !t.exercises.some((e) => e.id === d.unlockedBy)) err(`${t.id}/docs/${d.id}`, `unlockedBy ${d.unlockedBy} is not a step`);
    }
  }
  for (const k of ['id', 'title', 'logo', 'color', 'blurb', 'about', 'concepts', 'exercises']) if (!t[k]) err(t.id, `missing ${k}`);
  const conceptIds = new Set(t.concepts.map((c) => c.id));
  const ids = new Set();
  // Exercises unlock one by one in array order, so levels must never go backwards:
  // easy = Beginner, medium = Intermediate, hard = Advanced.
  const RANK = { easy: 0, medium: 1, hard: 2 };
  if (!isProject) t.exercises.forEach((ex, i) => {
    const prev = t.exercises[i - 1];
    if (prev && RANK[ex.difficulty] < RANK[prev.difficulty]) err(`${t.id}/${ex.id}`, `level ${ex.difficulty} comes after ${prev.difficulty} (${prev.id}); order exercises Beginner → Intermediate → Advanced`);
  });
  for (const ex of t.exercises) {
    count++;
    const w = `${t.id}/${ex.id}`;
    if (ids.has(ex.id)) err(w, 'duplicate id'); ids.add(ex.id);
    for (const k of ['title', 'kind', 'difficulty', 'blurb', 'instructions', 'starter', 'solution']) if (!ex[k]) err(w, `missing ${k}`);
    if (!conceptIds.has(ex.concept)) err(w, `unknown concept ${ex.concept}`);
    if (!['easy', 'medium', 'hard'].includes(ex.difficulty)) err(w, `bad difficulty ${ex.difficulty}`);
    const langs = Object.keys(ex.starter || {});
    if (!langs.length) err(w, 'no starter languages');
    const sol = typeof ex.solution === 'string' ? { [langs[0]]: ex.solution } : (ex.solution || {});
    for (const l of langs) if (!sol[l]) err(w, `no solution for ${l}`);
    if (ex.kind === 'implement') for (const l of langs) if (!ex.tests || !ex.tests[l]) err(w, `no tests for ${l}`);
    if (ex.kind === 'write-tests') {
      if (!ex.mutants || !ex.mutants.length) err(w, 'no mutants');
      for (const l of langs) {
        if (!ex.app || !ex.app[l]) { err(w, `no app for ${l}`); continue; }
        for (const m of ex.mutants || []) {
          try {
            const out = applyMutant(ex.app[l], m, l);
            if (out === ex.app[l]) err(w, `mutant "${m.title}" changes nothing in ${l}`);
          } catch (e) { err(w, e.message); }
        }
      }
    }
    if (ex.kind === 'quiz') {
      if (!Array.isArray(ex.questions) || ex.questions.length < 3) err(w, 'a quiz needs at least 3 questions');
      (ex.questions || []).forEach((q, qi) => {
        const qw = `${w} question ${qi + 1}`;
        if (!q.q || !q.why) err(qw, 'needs q and why');
        if (!Array.isArray(q.options) || q.options.length < 2) { err(qw, 'needs at least 2 options'); return; }
        const ans = Array.isArray(q.answer) ? q.answer : [q.answer];
        if (!ans.length || ans.some((a) => !Number.isInteger(a) || a < 0 || a >= q.options.length)) err(qw, `answer ${JSON.stringify(q.answer)} is not a valid option index`);
        if (new Set(ans).size !== ans.length) err(qw, 'duplicate answer index');
        if (new Set(q.options).size !== q.options.length) err(qw, 'duplicate options');
      });
    }
    if (ex.kind === 'playwright') {
      if (!ex.variants || !ex.variants.length) err(w, 'no bug variants');
      for (const v of ex.variants || []) if (!VARIANTS[v]) err(w, `unknown variant ${v}`);
    }
  }
}

const exists = (p) => !!content.getExercise(p.track, p.exercise);
const nodeIds = new Set();
for (const n of content.roadmap.nodes) {
  for (const x of [n, ...n.left, ...n.right]) {
    if (nodeIds.has(x.id)) err('roadmap', `duplicate node id ${x.id}`); nodeIds.add(x.id);
    for (const p of x.practice || []) if (!exists(p)) err(`roadmap/${x.id}`, `practice link to missing exercise ${p.track}/${p.exercise}`);
    for (const r of x.resources || []) if (!/^https:\/\//.test(r.url)) err(`roadmap/${x.id}`, `resource URL must be https: ${r.url}`);
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} content problem(s):\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ Content OK: ${content.tracks.length} tracks, ${count} exercises, ${nodeIds.size} roadmap topics.`);
