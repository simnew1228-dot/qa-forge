'use strict';
const roadmap = require('./roadmap');

const TRACK_ORDER = ['python', 'javascript', 'typescript', 'sql', 'mongodb', 'playwright'];
const tracks = TRACK_ORDER.map((id) => require(`./tracks/${id}`));
const byId = Object.fromEntries(tracks.map((t) => [t.id, t]));

/** Editor/runner language for a track language key. */
const LANG_MODE = {
  python: 'python', javascript: 'javascript', typescript: 'typescript', sql: 'sql', mongodb: 'javascript',
};

function getTrack(id) { return byId[id] || null; }
function getExercise(trackId, exId) {
  const t = byId[trackId];
  return t ? t.exercises.find((e) => e.id === exId) || null : null;
}

/** What the renderer may see. Solutions and mutants stay in the main process. */
function publicExercise(track, ex, { revealSolution = false } = {}) {
  const out = {
    id: ex.id, title: ex.title, kind: ex.kind, difficulty: ex.difficulty, concept: ex.concept, blurb: ex.blurb,
    instructions: ex.instructions, hints: ex.hints || [], starter: ex.starter, langs: Object.keys(ex.starter || {}),
    trackId: track.id, trackTitle: track.title, logo: track.logo, minTests: ex.minTests || 1,
  };
  if (ex.kind === 'implement') out.tests = ex.tests;
  if (ex.kind === 'write-tests') { out.app = ex.app; out.mutantCount = ex.mutants.length; }
  if (ex.kind === 'playwright') out.variantCount = ex.variants.length;
  if (ex.kind === 'sql' || ex.kind === 'mongo') out.ordered = !!ex.ordered;
  if (revealSolution) out.solution = typeof ex.solution === 'string' ? { [out.langs[0]]: ex.solution } : ex.solution;
  return out;
}

function trackSummary(t) {
  const counts = { easy: 0, medium: 0, hard: 0 };
  for (const e of t.exercises) counts[e.difficulty] += 1;
  return {
    id: t.id, title: t.title, logo: t.logo, color: t.color, langs: t.langs, blurb: t.blurb,
    exerciseCount: t.exercises.length, conceptCount: t.concepts.length, difficulty: counts,
  };
}

function trackDetail(t) {
  return {
    ...trackSummary(t), about: t.about, concepts: t.concepts,
    exercises: t.exercises.map((e) => ({ id: e.id, title: e.title, kind: e.kind, difficulty: e.difficulty, concept: e.concept, blurb: e.blurb })),
  };
}

function allExerciseKeys() {
  return tracks.flatMap((t) => t.exercises.map((e) => `${t.id}/${e.id}`));
}

module.exports = { roadmap, tracks, getTrack, getExercise, publicExercise, trackSummary, trackDetail, allExerciseKeys, LANG_MODE };
