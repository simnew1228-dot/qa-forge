'use strict';
/**
 * Quiz exercises: scenario questions for QA skills that are not code
 * (test design, bug reports, HTTP, CI/CD, security...). Graded in the main process.
 *
 * quiz({ id, title, difficulty, concept, blurb, instructions, hints, questions: [
 *   { q: 'markdown prompt', code?: 'snippet', codeLang?: 'http'|'yaml'|'json'|..., options: ['A', 'B', ...],
 *     answer: 1 (single choice) | [0, 2] (select all that apply),
 *     why: 'shown once answered correctly', hint?: 'shown when answered wrongly (must not give the answer away)' },
 * ] })
 *
 * starter/solution are derived so the rest of the app (progress, self-test) treats
 * quizzes like any other exercise: the "code" is the JSON array of answers.
 */
function quiz(def) {
  const answers = def.questions.map((q) => (Array.isArray(q.answer) ? [...q.answer].sort((a, b) => a - b) : q.answer));
  return { ...def, kind: 'quiz', starter: { quiz: '[]' }, solution: { quiz: JSON.stringify(answers) } };
}

function sameAnswer(given, expected) {
  if (Array.isArray(expected)) {
    if (!Array.isArray(given)) return false;
    const g = [...new Set(given.map(Number))].sort((a, b) => a - b);
    return g.length === expected.length && g.every((v, i) => v === expected[i]);
  }
  return Number(Array.isArray(given) ? given[0] : given) === expected && given !== null && given !== undefined && given !== '';
}

/** Grade a quiz. `code` is the JSON array of answers the learner picked. */
function gradeQuiz(ex, code) {
  let given = [];
  try { given = JSON.parse(code || '[]'); } catch { given = []; }
  if (!Array.isArray(given)) given = [];
  const tests = ex.questions.map((q, i) => {
    const a = given[i];
    const unanswered = a === undefined || a === null || (Array.isArray(a) && !a.length);
    const ok = !unanswered && sameAnswer(a, q.answer);
    return {
      name: `Question ${i + 1}`,
      status: ok ? 'pass' : 'fail',
      message: ok ? q.why : unanswered ? 'Not answered yet.' : `Not quite. ${q.hint || 'Re-read the lesson on the Instructions tab and try again.'}`,
    };
  });
  const right = tests.filter((t) => t.status === 'pass').length;
  const status = right === tests.length ? 'pass' : 'fail';
  return {
    status,
    headline: status === 'pass' ? `All ${tests.length} answers are correct!` : `${right} of ${tests.length} answers are correct`,
    phases: [{ title: 'Your answers', status, tests }],
  };
}

/** What the renderer may see before the quiz is solved (no answers, no explanations). */
function publicQuestions(ex) {
  return ex.questions.map((q) => ({ q: q.q, doc: q.doc || '', docTitle: q.docTitle || '', code: q.code || '', codeLang: q.codeLang || '', options: q.options, multi: Array.isArray(q.answer) }));
}

/** Full review shown after the quiz is solved. */
function quizReview(ex) {
  return ex.questions.map((q) => ({ q: q.q, options: q.options, answer: Array.isArray(q.answer) ? q.answer : [q.answer], why: q.why }));
}

module.exports = { quiz, gradeQuiz, publicQuestions, quizReview, sameAnswer };
