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

for (const t of content.tracks) {
  for (const k of ['id', 'title', 'logo', 'color', 'blurb', 'about', 'concepts', 'exercises']) if (!t[k]) err(t.id, `missing ${k}`);
  const conceptIds = new Set(t.concepts.map((c) => c.id));
  const ids = new Set();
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
