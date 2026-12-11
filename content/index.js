'use strict';
const roadmap = require('./roadmap');
const { publicQuestions, quizReview } = require('./quiz');

const TRACK_ORDER = ['fundamentals', 'reading-specs', 'python', 'javascript', 'typescript', 'sql', 'mongodb', 'playwright', 'qa-practice'];
const tracks = TRACK_ORDER.map((id) => require(`./tracks/${id}`));
// Guided projects: a realistic product tested end to end (plan, design, execute, report).
// They reuse the exercise kinds of the tracks, so grading, progress and unlocking work the same.
const PROJECT_ORDER = ['web-shop', 'mobile-bank', 'gov-image-api', 'hotel-booking', 'clinic-data'];
const projects = PROJECT_ORDER.map((id) => require(`./projects/${id}`));
const all = [...tracks, ...projects];
const byId = Object.fromEntries(all.map((t) => [t.id, t]));
const STAGES = [
  { id: 'plan', title: 'Test planning', icon: 'clipboard-check', text: 'Understand the product, agree on scope, risks and the approach.' },
  { id: 'design', title: 'Test design', icon: 'list-checks', text: 'Turn requirements into concrete test cases and test data.' },
  { id: 'execute', title: 'Test execution', icon: 'play', text: 'Run the tests against the real system and its databases, log results.' },
  { id: 'report', title: 'Reporting', icon: 'file-text', text: 'Report bugs, sum up quality and recommend go or no-go.' },
];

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
  if (ex.kind === 'quiz') { out.questions = publicQuestions(ex); if (revealSolution) out.review = quizReview(ex); }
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
    ...trackSummary(t), about: t.about, concepts: t.concepts, type: t.type || 'track',
    exercises: t.exercises.map((e) => ({ id: e.id, title: e.title, kind: e.kind, difficulty: e.difficulty, concept: e.concept, blurb: e.blurb, stage: e.stage })),
  };
}

function projectSummary(p) {
  return { ...trackSummary(p), type: 'project', kindLabel: p.kindLabel, level: p.level, product: { name: p.product.name, tagline: p.product.tagline } };
}

/** Everything the project page draws. Artifacts are only shown for completed steps. */
function projectDetail(p) {
  return {
    ...trackDetail(p), ...projectSummary(p), stages: STAGES, product: p.product,
    data: { tables: (p.data && p.data.tables) || [], collections: (p.data && p.data.collections) || [] },
    docs: (p.docs || []).map((d) => ({ ...d, unlockedBy: d.unlockedBy || (p.exercises.find((e) => e.stage === 'plan') || {}).id })),
    artifacts: Object.fromEntries(p.exercises.filter((e) => e.artifact).map((e) => [e.id, e.artifact])),
  };
}

function allExerciseKeys() {
  return all.flatMap((t) => t.exercises.map((e) => `${t.id}/${e.id}`));
}

module.exports = { roadmap, tracks, projects, all, STAGES, projectSummary, projectDetail, getTrack, getExercise, publicExercise, trackSummary, trackDetail, allExerciseKeys, LANG_MODE };
