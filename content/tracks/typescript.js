'use strict';
const { password, shipping, discount } = require('../shared');

// ------------------------------------------------------------------ bug payload guard (write-tests capstone)
// Defined here (not in shared.js) because only the TypeScript track uses it.
const bugGuard = {
  app: `/**
 * Validates a bug report that arrives as JSON from the bug tracker API.
 * A valid payload:
 * - is an object (not null)
 * - id: a string like "BUG-42": exactly "BUG-" followed by one or more digits, nothing else
 * - title: a string that is not blank (not empty, not only spaces)
 * - severity: exactly one of 'critical', 'major', 'minor', 'trivial' (lowercase)
 * - steps: a non-empty array, and every step is a string
 */
export type Severity = 'critical' | 'major' | 'minor' | 'trivial';

export interface BugPayload {
  id: string;
  title: string;
  severity: Severity;
  steps: string[];
}

const SEVERITIES: readonly string[] = ['critical', 'major', 'minor', 'trivial'];

export function isBugPayload(value: unknown): value is BugPayload {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  if (typeof v.id !== 'string' || !/^BUG-[0-9]+$/.test(v.id)) {
    return false;
  }
  if (typeof v.title !== 'string' || v.title.trim().length === 0) {
    return false;
  }
  if (typeof v.severity !== 'string' || !SEVERITIES.includes(v.severity)) {
    return false;
  }
  if (!Array.isArray(v.steps) || v.steps.length === 0) {
    return false;
  }
  return v.steps.every((s) => typeof s === 'string');
}
`,
  mutants: [
    { title: 'A null body crashes the guard', hint: 'JSON.parse("null") is a real API response. What does the guard do with null?',
      replace: [["typeof value !== 'object' || value === null", "typeof value !== 'object'"]] },
    { title: 'Any string is accepted as an id', hint: 'Try an id in the wrong format, e.g. "ISSUE-42".',
      replace: [["typeof v.id !== 'string' || !/^BUG-[0-9]+$/.test(v.id)", "typeof v.id !== 'string'"]] },
    { title: 'The id pattern is not anchored', hint: 'Ids that only CONTAIN a valid id must be rejected too: "BUG-42a", "OLD-BUG-42".',
      replace: [['/^BUG-[0-9]+$/', '/BUG-[0-9]+/']] },
    { title: 'A blank title is accepted', hint: 'A title of only spaces is not a real title.',
      replace: [['v.title.trim().length === 0', 'v.title.length === 0']] },
    { title: 'A missing title is accepted', hint: 'Leave the title out completely (or send a number). String(undefined) is "undefined"...',
      replace: [["typeof v.title !== 'string' || v.title.trim().length === 0", 'String(v.title).trim().length === 0']] },
    { title: 'Unknown severities are accepted', hint: 'Send a severity that is not in the list, e.g. "blocker".',
      replace: [["typeof v.severity !== 'string' || !SEVERITIES.includes(v.severity)", "typeof v.severity !== 'string'"]] },
    { title: 'Severity is compared case-insensitively', hint: 'The rule says lowercase only. What about "MAJOR"?',
      replace: [['!SEVERITIES.includes(v.severity)', '!SEVERITIES.includes(v.severity.toLowerCase())']] },
    { title: 'An empty steps list is accepted', hint: 'A bug without reproduction steps: steps: [].',
      replace: [[' || v.steps.length === 0', '']] },
    { title: 'Step items are not checked', hint: 'Put a number inside the steps array.',
      replace: [["return v.steps.every((s) => typeof s === 'string');", 'return true;']] },
  ],
  starter: `import { isBugPayload } from './app';

// A known-good payload. In every test change ONE field, so a failing test
// points at exactly one rule.
function bug(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'BUG-42',
    title: 'Login button does nothing',
    severity: 'major',
    steps: ['Open /login', 'Click Login'],
    ...overrides,
  };
}

test('a complete payload is valid', () => {
  expect(isBugPayload(bug())).toBe(true);
});

test('a blank title is rejected', () => {
  expect(isBugPayload(bug({ title: '   ' }))).toBe(false);
});

// TODO: cover every rule in app.ts. Think like a broken (or hostile) API:
//  - null and values that are not objects at all
//  - ids that only LOOK right: wrong prefix, extra text before or after, no digits
//  - a missing title (title: undefined)
//  - severities that are not in the list, or not lowercase
//  - steps: missing, empty, or containing something that is not a string
// Tip: a typed table keeps this short:
//   const invalid: Array<[string, Record<string, unknown>]> = [['unknown severity', { severity: 'blocker' }]];
`,
  solution: `import { isBugPayload } from './app';

function bug(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'BUG-42',
    title: 'Login button does nothing',
    severity: 'major',
    steps: ['Open /login', 'Click Login'],
    ...overrides,
  };
}

test('a complete payload is valid', () => {
  expect(isBugPayload(bug())).toBe(true);
});

test('the guard narrows unknown to BugPayload', () => {
  const body: unknown = JSON.parse(JSON.stringify(bug()));
  if (!isBugPayload(body)) {
    throw new Error('expected a valid payload');
  }
  // Inside this branch TypeScript knows body is a BugPayload.
  expect(body.steps).toHaveLength(2);
});

test('null is rejected', () => {
  expect(isBugPayload(null)).toBe(false);
});

test('values that are not objects are rejected', () => {
  for (const value of ['BUG-42', 42, undefined]) {
    expect(isBugPayload(value)).toBe(false);
  }
});

const invalid: Array<[string, Record<string, unknown>]> = [
  ['an id with another prefix', { id: 'ISSUE-42' }],
  ['an id with text before it', { id: 'OLD-BUG-42' }],
  ['an id with text after it', { id: 'BUG-42a' }],
  ['an id without digits', { id: 'BUG-' }],
  ['a numeric id', { id: 42 }],
  ['a missing title', { title: undefined }],
  ['an empty title', { title: '' }],
  ['a blank title', { title: '   ' }],
  ['an unknown severity', { severity: 'blocker' }],
  ['an uppercase severity', { severity: 'MAJOR' }],
  ['missing steps', { steps: undefined }],
  ['an empty steps list', { steps: [] }],
  ['steps that are not strings', { steps: ['Open /login', 2] }],
  ['steps given as one string', { steps: 'Open /login' }],
];

describe('isBugPayload rejects', () => {
  for (const [name, overrides] of invalid) {
    test(name, () => {
      expect(isBugPayload(bug(overrides))).toBe(false);
    });
  }
});
`,
};

module.exports = {
  id: 'typescript',
  title: 'TypeScript for QA',
  logo: 'typescript',
  color: '#3178C6',
  langs: ['typescript'],
  blurb: 'JavaScript with types: the default for modern Playwright projects.',
  about: `Most professional Playwright suites are written in **TypeScript**. Types catch mistakes
(wrong argument, typo in a property name) *before* the test even runs.

In this track QA Forge type-checks your code in **strict mode** first. If the types are wrong, you see
compiler errors with line numbers, exactly like in a real project, and only then are the tests run.

You start with single typed values, then model real QA data (test cases, bug reports, test runs),
and finish by validating API payloads and writing typed test suites that must catch hidden bugs.`,
  concepts: [
    { id: 'types', title: 'Basic types', blurb: 'string, number, boolean and type annotations.' },
    { id: 'functions', title: 'Typed functions', blurb: 'Parameter types and return types.' },
    { id: 'unions', title: 'Union & literal types', blurb: 'A value that may only be one of a few options.' },
    { id: 'interfaces', title: 'Interfaces & arrays', blurb: 'Modelling test data with object types.' },
    { id: 'enums', title: 'Enums', blurb: 'Named constants for statuses and states.' },
    { id: 'narrowing', title: 'Optional fields & narrowing', blurb: 'Handling values that may be missing.' },
    { id: 'generics', title: 'Generics', blurb: 'Helpers that work for any type, safely.' },
    { id: 'type-guards', title: 'Type guards', blurb: 'Turning unknown API data into trusted types.' },
    { id: 'discriminated', title: 'Discriminated unions', blurb: 'One type field decides the shape.' },
    { id: 'jest', title: 'Typed tests', blurb: 'import/export, test() and expect().' },
    { id: 'test-design', title: 'Test design techniques', blurb: 'Boundaries, partitions, decision tables.' },
  ],
  exercises: [
    // ================================================================ Beginner
    {
      id: 'first-types',
      title: 'Your First Types',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'types',
      blurb: 'Store text, a number and true/false in typed variables.',
      instructions: `# Your First Types

Welcome! In TypeScript every value has a **type**. These three are the ones you will use every day:

| Type | Example values | Used for |
|---|---|---|
| \`string\` | \`'Login page'\`, \`'Alice'\` | text (always in quotes) |
| \`number\` | \`3\`, \`4.5\`, \`-1\` | numbers (no quotes) |
| \`boolean\` | \`true\`, \`false\` | yes / no (no quotes) |

You write the type after a colon, between the name and the \`=\`:

\`\`\`ts
const testerName: string = 'Alice';
\`\`\`

## Your task
A test run just finished. In the editor, give the three variables these values:

| Variable | Type | Value |
|---|---|---|
| \`projectName\` | \`string\` | \`'QA Forge'\` |
| \`bugsFound\` | \`number\` | \`3\` |
| \`allTestsPassed\` | \`boolean\` | \`false\` |

Only change what comes after the \`=\`. Keep the word \`export\` at the front: it lets the tests read the variable.
Then click **Run**.

## Try this afterwards
Change the value of \`bugsFound\` to \`'3'\` (with quotes) and run again. The compiler stops you:
*Type 'string' is not assignable to type 'number'*. That is TypeScript catching a bug before any test runs.
Put it back to \`3\` when you are done.`,
      hints: [
        'Text goes between quotes, numbers do not: write `3`, not `\'3\'`.',
        '`true` and `false` are written without quotes, just like numbers.',
        'The three lines should end with `= \'QA Forge\';`, `= 3;` and `= false;`.',
      ],
      starter: {
        typescript: `// A test run just finished. Store its results in these three variables.
// The word after the colon (string, number, boolean) is the TYPE.

// TODO 1: put the text QA Forge between the quotes
export const projectName: string = '';

// TODO 2: replace 0 with the number of bugs found: 3
export const bugsFound: number = 0;

// TODO 3: did all tests pass? No! Replace true with false
export const allTestsPassed: boolean = true;
`,
      },
      tests: {
        typescript: `import { projectName, bugsFound, allTestsPassed } from './solution';

test('projectName is the text "QA Forge"', () => {
  expect(projectName).toBe('QA Forge');
});

test('bugsFound is the number 3', () => {
  expect(bugsFound).toBe(3);
});

test('allTestsPassed is false', () => {
  expect(allTestsPassed).toBe(false);
});
`,
      },
      solution: {
        typescript: `export const projectName: string = 'QA Forge';

export const bugsFound: number = 3;

export const allTestsPassed: boolean = false;
`,
      },
    },
    {
      id: 'typed-greeting',
      title: 'Typed Greeting',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'functions',
      blurb: 'Your first typed function: a string goes in, a string comes out.',
      instructions: `# Typed Greeting

A **function** takes inputs (parameters) and returns an output. In TypeScript you write the type of every
parameter, and the type of the result after the brackets:

\`\`\`ts
export function add(a: number, b: number): number {
  return a + b;
}
\`\`\`

Here \`a\` and \`b\` must be numbers, and the function promises to return a number.

## Your task
Complete \`greet(name: string): string\`. It returns a greeting for the tester.
If the name is empty or only spaces, greet \`tester\` instead.

| Call | Returns |
|---|---|
| \`greet('Alice')\` | \`'Hello, Alice! Ready to break things?'\` |
| \`greet('')\` | \`'Hello, tester! Ready to break things?'\` |
| \`greet('   ')\` | \`'Hello, tester! Ready to break things?'\` |

## Try this afterwards
Make \`greet\` return the number \`42\` and run: the compiler refuses, because you promised a \`string\`.`,
      hints: [
        '`name.trim()` removes spaces at both ends: `\'   \'.trim()` is the empty string `\'\'`.',
        'An empty string counts as "false", so `a || b` gives `b` when `a` is empty: `\'\' || \'tester\'` is `\'tester\'`.',
        'Two lines: `const who = name.trim() || \'tester\';` and then return a backtick string with `${who}` inside it.',
      ],
      starter: {
        typescript: `//                     parameter type    return type
//                             v              v
export function greet(name: string): string {
  // TODO 1: make a variable "who": the name without spaces around it,
  //         or 'tester' when that is empty.
  // TODO 2: return "Hello, <who>! Ready to break things?"
  //         Tip: backtick strings can insert values: \`Hi \${who}\`
  return '';
}
`,
      },
      tests: {
        typescript: `import { greet } from './solution';

test('greets by name', () => {
  expect(greet('Alice')).toBe('Hello, Alice! Ready to break things?');
});

test('empty name greets tester', () => {
  expect(greet('')).toBe('Hello, tester! Ready to break things?');
});

test('blank name greets tester', () => {
  expect(greet('   ')).toBe('Hello, tester! Ready to break things?');
});
`,
      },
      solution: {
        typescript: `export function greet(name: string): string {
  const who = name.trim() || 'tester';
  return \`Hello, \${who}! Ready to break things?\`;
}
`,
      },
    },
    {
      id: 'green-run',
      title: 'Is the Run Green?',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'types',
      blurb: 'Two numbers in, one boolean out: decide if a test run passed.',
      instructions: `# Is the Run Green?

After a test run, a CI server shows a **green** light when everything passed. Write the function that decides it.

\`isGreenRun(passed: number, failed: number): boolean\` returns \`true\` only when
- at least one test passed, **and**
- no test failed.

| passed | failed | Returns | Why |
|---|---|---|---|
| \`10\` | \`0\` | \`true\` | all good |
| \`9\` | \`1\` | \`false\` | one failure is enough to be red |
| \`0\` | \`2\` | \`false\` | everything failed |
| \`0\` | \`0\` | \`false\` | nothing ran, so nothing was proven |

That last row is a classic QA trap: a run with **zero tests** must never look green.

## New here
- \`passed > 0\` and \`failed === 0\` are comparisons. Their result is already a \`boolean\`.
- \`&&\` means AND: \`x && y\` is \`true\` only if both are \`true\`.`,
      hints: [
        'You need two checks: "passed is more than 0" and "failed is exactly 0".',
        'Join both checks with `&&` and return the result directly. No `if` needed.',
        '`return passed > 0 && failed === 0;`',
      ],
      starter: {
        typescript: `// Two numbers go in, one boolean (true or false) comes out.
export function isGreenRun(passed: number, failed: number): boolean {
  // TODO: return true only when passed is more than 0 AND failed is exactly 0.
  return false;
}
`,
      },
      tests: {
        typescript: `import { isGreenRun } from './solution';

const cases: Array<[number, number, boolean]> = [
  [10, 0, true],
  [1, 0, true],
  [9, 1, false],
  [0, 2, false],
  [0, 0, false],
];

for (const [passed, failed, expected] of cases) {
  test(\`passed=\${passed}, failed=\${failed} gives \${expected}\`, () => {
    expect(isGreenRun(passed, failed)).toBe(expected);
  });
}
`,
      },
      solution: {
        typescript: `export function isGreenRun(passed: number, failed: number): boolean {
  return passed > 0 && failed === 0;
}
`,
      },
    },
    {
      id: 'bug-severity',
      title: 'Typed Severity',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'unions',
      blurb: 'Return a union type instead of any string.',
      instructions: `# Typed Severity

A **union type** lists the only values that are allowed:

\`\`\`ts
export type Severity = 'critical' | 'major' | 'minor' | 'trivial';
\`\`\`

The \`|\` means "or". A \`Severity\` can be exactly one of these four strings, nothing else.

## Your task
Complete \`classify(score: number): Severity\`. It turns a bug score from 0 to 10 into a severity:

| Score | Returns |
|---|---|
| 9 to 10 | \`'critical'\` |
| 7 up to (not including) 9 | \`'major'\` |
| 4 up to (not including) 7 | \`'minor'\` |
| 0 up to (not including) 4 | \`'trivial'\` |
| below 0 or above 10 | throw a \`RangeError\` |

Examples: \`classify(9.5)\` is \`'critical'\`, \`classify(4)\` is \`'minor'\`, \`classify(3.9)\` is \`'trivial'\`, \`classify(11)\` throws.

## Try this afterwards
Return \`'blocker'\` somewhere: the compiler refuses, because \`'blocker'\` is not a \`Severity\`.`,
      hints: [
        'Check the invalid scores first, then go from the highest band down with `if (score >= 9) return \'critical\';`.',
        'Because each `if` returns, the next `if` only runs for smaller scores. So `if (score >= 7)` already means "7 up to 9".',
        'Start with `if (score < 0 || score > 10) { throw new RangeError(\'score must be between 0 and 10\'); }`, then three `if (score >= ...) return ...;` lines and finally `return \'trivial\';`.',
      ],
      starter: {
        typescript: `// Severity can ONLY be one of these four strings (a "union type").
export type Severity = 'critical' | 'major' | 'minor' | 'trivial';

export function classify(score: number): Severity {
  // TODO 1: if score is below 0 or above 10:
  //         throw new RangeError('score must be between 0 and 10');
  // TODO 2: if score is 9 or more, return 'critical'
  // TODO 3: if score is 7 or more, return 'major'
  // TODO 4: if score is 4 or more, return 'minor'
  // TODO 5: otherwise return 'trivial'
  return 'trivial';
}
`,
      },
      tests: {
        typescript: `import { classify } from './solution';

const cases: Array<[number, string]> = [
  [0, 'trivial'], [3.9, 'trivial'], [4, 'minor'], [6.9, 'minor'],
  [7, 'major'], [8.9, 'major'], [9, 'critical'], [10, 'critical'],
];

for (const [score, expected] of cases) {
  test(\`score \${score} is \${expected}\`, () => {
    expect(classify(score)).toBe(expected);
  });
}

test('invalid scores throw RangeError', () => {
  expect(() => classify(-1)).toThrow(RangeError);
  expect(() => classify(10.1)).toThrow(RangeError);
});
`,
      },
      solution: {
        typescript: `export type Severity = 'critical' | 'major' | 'minor' | 'trivial';

export function classify(score: number): Severity {
  if (score < 0 || score > 10) {
    throw new RangeError('score must be between 0 and 10');
  }
  if (score >= 9) return 'critical';
  if (score >= 7) return 'major';
  if (score >= 4) return 'minor';
  return 'trivial';
}
`,
      },
    },
    {
      id: 'typed-results',
      title: 'Typed Test Results',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'interfaces',
      blurb: 'Describe a test result with an interface and loop over an array of them.',
      instructions: `# Typed Test Results

An **interface** describes the shape of an object: which properties it has and their types.

\`\`\`ts
export interface TestResult {
  name: string;
  passed: boolean;
  durationMs: number;
}
\`\`\`

\`TestResult[]\` means "an array (a list) of TestResult objects".

## Your task
1. **Run the code first.** You will see compiler errors: the tests create results with a \`durationMs\`
   property, but the interface in the editor does not have it yet. Add \`durationMs: number;\` to the interface.
2. Complete \`failedNames(results: TestResult[]): string[]\`: it returns the **names** of all results that did
   **not** pass, in the original order.

| Input | Returns |
|---|---|
| login (passed), checkout (failed), search (passed), logout (failed) | \`['checkout', 'logout']\` |
| login (passed), search (passed) | \`[]\` |
| \`[]\` (empty list) | \`[]\` |

## New here
- \`for (const r of results) { ... }\` runs the block once for every item in the array.
- \`names.push(x)\` adds \`x\` to the end of the array \`names\`.
- \`!r.passed\` means "r did NOT pass".`,
      hints: [
        'The interface needs one more line: `durationMs: number;`.',
        'Inside the loop, check `if (!r.passed)` and only then add the name.',
        'The loop is: `for (const r of results) { if (!r.passed) { names.push(r.name); } }`',
      ],
      starter: {
        typescript: `export interface TestResult {
  name: string;
  passed: boolean;
  // TODO 1: add a property durationMs that is a number
}

export function failedNames(results: TestResult[]): string[] {
  const names: string[] = [];
  // TODO 2: loop over every result:   for (const r of results) { ... }
  //         if the result did NOT pass, add its name:   names.push(r.name);
  return names;
}
`,
      },
      tests: {
        typescript: `import { failedNames, TestResult } from './solution';

const results: TestResult[] = [
  { name: 'login', passed: true, durationMs: 120 },
  { name: 'checkout', passed: false, durationMs: 800 },
  { name: 'search', passed: true, durationMs: 95 },
  { name: 'logout', passed: false, durationMs: 60 },
];

test('returns the names of failed tests in order', () => {
  expect(failedNames(results)).toEqual(['checkout', 'logout']);
});

test('all passed gives an empty list', () => {
  expect(failedNames([results[0], results[2]])).toEqual([]);
});

test('a single failure', () => {
  expect(failedNames([results[1]])).toEqual(['checkout']);
});

test('an empty list gives an empty list', () => {
  expect(failedNames([])).toEqual([]);
});
`,
      },
      solution: {
        typescript: `export interface TestResult {
  name: string;
  passed: boolean;
  durationMs: number;
}

export function failedNames(results: TestResult[]): string[] {
  const names: string[] = [];
  for (const r of results) {
    if (!r.passed) {
      names.push(r.name);
    }
  }
  return names;
}
`,
      },
    },
    // ================================================================ Intermediate
    {
      id: 'test-case-model',
      title: 'Test Case Model',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'interfaces',
      blurb: 'Model test cases with an interface and a union, then query them with filter and map.',
      instructions: `# Test Case Model

A test management tool stores test cases like this:

\`\`\`ts
export type Priority = 'P1' | 'P2' | 'P3';

export interface TestCase {
  id: string;
  title: string;
  priority: Priority;
  automated: boolean;
}
\`\`\`

Implement:
1. \`automationCoverage(cases: TestCase[]): number\`: the percentage of automated test cases,
   rounded to a whole number. Return \`0\` for an empty list.
2. \`idsByPriority(cases: TestCase[], priority: Priority): string[]\`: the ids of all cases with that priority,
   in the original order.

| Cases | Call | Returns |
|---|---|---|
| TC-1 (P1, automated), TC-2 (P2, automated), TC-3 (P1, manual) | \`automationCoverage(cases)\` | \`67\` (2 of 3) |
| same | \`idsByPriority(cases, 'P1')\` | \`['TC-1', 'TC-3']\` |
| \`[]\` | \`automationCoverage([])\` | \`0\` |

## Array methods you will want
- \`cases.filter((c) => c.automated)\` keeps only the items where the arrow function returns true.
- \`cases.map((c) => c.id)\` turns every item into something else (here: its id).

Because \`Priority\` is a union type, \`idsByPriority(cases, 'P4')\` would not even compile.
Types turn a whole class of bugs into compile errors.`,
      hints: [
        'Guard against dividing by zero first: `if (cases.length === 0) return 0;`.',
        'Coverage: `Math.round((automatedCount / cases.length) * 100)` where `automatedCount = cases.filter((c) => c.automated).length`.',
        'Ids: `return cases.filter((c) => c.priority === priority).map((c) => c.id);`',
      ],
      starter: {
        typescript: `export type Priority = 'P1' | 'P2' | 'P3';

export interface TestCase {
  id: string;
  title: string;
  priority: Priority;
  automated: boolean;
}

export function automationCoverage(cases: TestCase[]): number {
  // TODO: percentage of automated cases, rounded. 0 for an empty list.
  return -1;
}

export function idsByPriority(cases: TestCase[], priority: Priority): string[] {
  // TODO: ids of the cases with this priority, in the original order.
  return [];
}
`,
      },
      tests: {
        typescript: `import { automationCoverage, idsByPriority, TestCase } from './solution';

const cases: TestCase[] = [
  { id: 'TC-1', title: 'Login works', priority: 'P1', automated: true },
  { id: 'TC-2', title: 'Logout works', priority: 'P2', automated: true },
  { id: 'TC-3', title: 'Reset password', priority: 'P1', automated: false },
];

test('coverage is the rounded percentage of automated cases', () => {
  expect(automationCoverage(cases)).toBe(67);
});

test('coverage of an empty list is 0', () => {
  expect(automationCoverage([])).toBe(0);
});

test('ids by priority keep the original order', () => {
  expect(idsByPriority(cases, 'P1')).toEqual(['TC-1', 'TC-3']);
});

test('no match gives an empty array', () => {
  expect(idsByPriority(cases, 'P3')).toEqual([]);
});
`,
      },
      solution: {
        typescript: `export type Priority = 'P1' | 'P2' | 'P3';

export interface TestCase {
  id: string;
  title: string;
  priority: Priority;
  automated: boolean;
}

export function automationCoverage(cases: TestCase[]): number {
  if (cases.length === 0) return 0;
  const automated = cases.filter((c) => c.automated).length;
  return Math.round((automated / cases.length) * 100);
}

export function idsByPriority(cases: TestCase[], priority: Priority): string[] {
  return cases.filter((c) => c.priority === priority).map((c) => c.id);
}
`,
      },
    },
    {
      id: 'run-summary',
      title: 'Test Run Summary',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'enums',
      blurb: 'Count results by an enum status and turn the summary into a verdict.',
      instructions: `# Test Run Summary

An **enum** gives names to a fixed set of values. Test runners use them for statuses:

\`\`\`ts
export enum Status {
  Passed = 'passed',
  Failed = 'failed',
  Skipped = 'skipped',
}
\`\`\`

You write \`Status.Failed\` in code, and the value at runtime is the string \`'failed'\`.
A typo like \`Status.Faild\` is a compile error, while a typo in a plain string would slip through.

## Your task
1. \`summarize(runs: TestRun[]): Summary\` counts the runs per status, plus the total.
2. \`verdict(summary: Summary): Verdict\` decides the colour of the run:
   - \`'red'\` if anything failed
   - otherwise \`'empty'\` if nothing passed (no tests, or everything skipped)
   - otherwise \`'green'\`

| Runs | summarize | verdict |
|---|---|---|
| passed, failed, skipped, passed | \`{ total: 4, passed: 2, failed: 1, skipped: 1 }\` | \`'red'\` |
| passed, skipped | \`{ total: 2, passed: 1, failed: 0, skipped: 1 }\` | \`'green'\` |
| skipped, skipped | \`{ total: 2, passed: 0, failed: 0, skipped: 2 }\` | \`'empty'\` |
| none | \`{ total: 0, passed: 0, failed: 0, skipped: 0 }\` | \`'empty'\` |

This builds on *Is the Run Green?*: a run where everything was skipped proves nothing.`,
      hints: [
        'Start with `const summary: Summary = { total: runs.length, passed: 0, failed: 0, skipped: 0 };` and loop over the runs.',
        'Compare with the enum: `if (run.status === Status.Passed) summary.passed++;`',
        'Verdict: `if (summary.failed > 0) return \'red\'; if (summary.passed === 0) return \'empty\'; return \'green\';`',
      ],
      starter: {
        typescript: `export enum Status {
  Passed = 'passed',
  Failed = 'failed',
  Skipped = 'skipped',
}

export interface TestRun {
  name: string;
  status: Status;
}

export interface Summary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
}

export type Verdict = 'green' | 'red' | 'empty';

export function summarize(runs: TestRun[]): Summary {
  const summary: Summary = { total: 0, passed: 0, failed: 0, skipped: 0 };
  // TODO: set the total and count every run by its status (Status.Passed, ...)
  return summary;
}

export function verdict(summary: Summary): Verdict {
  // TODO: 'red' if anything failed, 'empty' if nothing passed, otherwise 'green'
  return 'green';
}
`,
      },
      tests: {
        typescript: `import { summarize, verdict, Status, TestRun } from './solution';

const run = (name: string, status: Status): TestRun => ({ name, status });

test('counts every status and the total', () => {
  const runs = [run('a', Status.Passed), run('b', Status.Failed), run('c', Status.Skipped), run('d', Status.Passed)];
  expect(summarize(runs)).toEqual({ total: 4, passed: 2, failed: 1, skipped: 1 });
});

test('an empty run has all zeros', () => {
  expect(summarize([])).toEqual({ total: 0, passed: 0, failed: 0, skipped: 0 });
});

test('only skipped runs', () => {
  expect(summarize([run('a', Status.Skipped), run('b', Status.Skipped)])).toEqual({ total: 2, passed: 0, failed: 0, skipped: 2 });
});

test('any failure makes the run red', () => {
  expect(verdict({ total: 10, passed: 9, failed: 1, skipped: 0 })).toBe('red');
});

test('passes and skips without failures are green', () => {
  expect(verdict({ total: 2, passed: 1, failed: 0, skipped: 1 })).toBe('green');
});

test('everything skipped is empty, not green', () => {
  expect(verdict({ total: 3, passed: 0, failed: 0, skipped: 3 })).toBe('empty');
});

test('no tests at all is empty', () => {
  expect(verdict({ total: 0, passed: 0, failed: 0, skipped: 0 })).toBe('empty');
});

test('summarize and verdict work together', () => {
  expect(verdict(summarize([run('a', Status.Failed)]))).toBe('red');
  expect(verdict(summarize([run('a', Status.Passed)]))).toBe('green');
});
`,
      },
      solution: {
        typescript: `export enum Status {
  Passed = 'passed',
  Failed = 'failed',
  Skipped = 'skipped',
}

export interface TestRun {
  name: string;
  status: Status;
}

export interface Summary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
}

export type Verdict = 'green' | 'red' | 'empty';

export function summarize(runs: TestRun[]): Summary {
  const summary: Summary = { total: runs.length, passed: 0, failed: 0, skipped: 0 };
  for (const run of runs) {
    if (run.status === Status.Passed) summary.passed++;
    else if (run.status === Status.Failed) summary.failed++;
    else summary.skipped++;
  }
  return summary;
}

export function verdict(summary: Summary): Verdict {
  if (summary.failed > 0) return 'red';
  if (summary.passed === 0) return 'empty';
  return 'green';
}
`,
      },
    },
    {
      id: 'first-assertions',
      title: 'Password Rules',
      kind: 'write-tests',
      difficulty: 'medium',
      concept: 'jest',
      blurb: 'Now you write the tests: typed tests for a password validator.',
      instructions: `# Password Rules: now YOU write the tests

Until now the tests were given and you wrote the code. Now it is the other way round: the code is given
(see \`app.ts\`) and you write the tests in \`app.test.ts\`.

\`isValidPassword(password: string): boolean\` accepts passwords with
- 8 to 64 characters (both ends included),
- at least one digit,
- at least one uppercase letter.

## Anatomy of a test
\`\`\`ts
import { isValidPassword } from './app';

test('a strong password is valid', () => {
  expect(isValidPassword('Secret123')).toBe(true);
});
\`\`\`
\`test(name, fn)\` registers a test, \`expect(actual).toBe(expected)\` checks a result.

## How you are graded
Your tests must pass on the correct code. Then QA Forge runs them against **5 hidden buggy copies**
(mutants) of \`isValidPassword\`. A good suite fails on every one of them. Write at least 3 tests.

The compiler checks your test file too: \`isValidPassword(12345678)\` is a type error.`,
      hints: [
        'Test each rule on its own: one password that only lacks a digit, one that only lacks an uppercase letter.',
        'Bugs hide at the edges: test exactly 7 and 8 characters, and exactly 64 and 65.',
        '`\'A1\' + \'a\'.repeat(62)` is 64 characters (valid), `\'A1\' + \'a\'.repeat(63)` is 65 (invalid), `\'Abcdef1\'` is 7 (invalid).',
      ],
      minTests: 3,
      app: { typescript: password.app.typescript },
      mutants: password.mutants,
      starter: { typescript: password.starter.typescript },
      solution: { typescript: password.solution.typescript },
    },
    {
      id: 'bug-report-fields',
      title: 'Bug Report: Optional Fields',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'narrowing',
      blurb: 'Optional properties, undefined checks and the ?? operator.',
      instructions: `# Bug Report: Optional Fields

Not every bug report is complete. A \`?\` after a property name makes it **optional**:

\`\`\`ts
export interface BugReport {
  id: string;
  title: string;
  severity: Severity;
  assignee?: string;   // nobody may be assigned yet
  steps?: string[];    // steps to reproduce may be missing
}
\`\`\`

The type of \`bug.assignee\` is now \`string | undefined\`. In strict mode TypeScript makes you handle the
missing case: \`bug.steps.length\` is a compile error (*'bug.steps' is possibly 'undefined'*) until you check it.
That check is called **narrowing**.

## Your task
1. \`bugLine(bug)\`: one line for a bug list: \`"<id> [<severity>] <title> -> <assignee>"\`, using \`unassigned\` when there is no assignee.
2. \`isReproducible(bug)\`: \`true\` when the bug has at least one step.
3. \`needsTriage(bug)\`: \`true\` when the severity is \`'critical'\` or \`'major'\` and nobody is assigned.

| Bug | bugLine | isReproducible | needsTriage |
|---|---|---|---|
| BUG-7, major, "Login fails", assignee Bob, 2 steps | \`'BUG-7 [major] Login fails -> Bob'\` | \`true\` | \`false\` |
| BUG-8, critical, "Crash on save", no assignee, no steps | \`'BUG-8 [critical] Crash on save -> unassigned'\` | \`false\` | \`true\` |
| BUG-9, minor, "Typo", no assignee, \`steps: []\` | \`'BUG-9 [minor] Typo -> unassigned'\` | \`false\` | \`false\` |

## Useful tools
- \`value ?? 'fallback'\` gives \`'fallback'\` when \`value\` is \`undefined\` (or \`null\`).
- \`if (bug.steps !== undefined) { ... }\`: inside the braces, \`bug.steps\` is a \`string[]\`.`,
      hints: [
        'bugLine: build a backtick string and use `bug.assignee ?? \'unassigned\'` for the last part.',
        'isReproducible: `bug.steps !== undefined && bug.steps.length > 0`. The left side narrows the type for the right side.',
        'needsTriage: `(bug.severity === \'critical\' || bug.severity === \'major\') && bug.assignee === undefined`.',
      ],
      starter: {
        typescript: `export type Severity = 'critical' | 'major' | 'minor' | 'trivial';

export interface BugReport {
  id: string;
  title: string;
  severity: Severity;
  assignee?: string;
  steps?: string[];
}

export function bugLine(bug: BugReport): string {
  // TODO: "<id> [<severity>] <title> -> <assignee or unassigned>"
  return '';
}

export function isReproducible(bug: BugReport): boolean {
  // TODO: true when there is at least one step (steps may be missing!)
  return false;
}

export function needsTriage(bug: BugReport): boolean {
  // TODO: true for critical or major bugs that nobody is assigned to
  return false;
}
`,
      },
      tests: {
        typescript: `import { bugLine, isReproducible, needsTriage, BugReport } from './solution';

const assigned: BugReport = { id: 'BUG-7', title: 'Login fails', severity: 'major', assignee: 'Bob', steps: ['Open /login', 'Click Login'] };
const critical: BugReport = { id: 'BUG-8', title: 'Crash on save', severity: 'critical' };
const minor: BugReport = { id: 'BUG-9', title: 'Typo', severity: 'minor', steps: [] };

test('bugLine shows the assignee', () => {
  expect(bugLine(assigned)).toBe('BUG-7 [major] Login fails -> Bob');
});

test('bugLine says unassigned when nobody is assigned', () => {
  expect(bugLine(critical)).toBe('BUG-8 [critical] Crash on save -> unassigned');
  expect(bugLine(minor)).toBe('BUG-9 [minor] Typo -> unassigned');
});

test('a bug with steps is reproducible', () => {
  expect(isReproducible(assigned)).toBe(true);
  expect(isReproducible({ ...minor, steps: ['Open the footer'] })).toBe(true);
});

test('missing steps are not reproducible', () => {
  expect(isReproducible(critical)).toBe(false);
});

test('an empty steps list is not reproducible', () => {
  expect(isReproducible(minor)).toBe(false);
});

test('unassigned critical and major bugs need triage', () => {
  expect(needsTriage(critical)).toBe(true);
  expect(needsTriage({ ...assigned, assignee: undefined })).toBe(true);
});

test('assigned bugs do not need triage', () => {
  expect(needsTriage(assigned)).toBe(false);
  expect(needsTriage({ ...critical, assignee: 'Ann' })).toBe(false);
});

test('unassigned minor bugs do not need triage', () => {
  expect(needsTriage(minor)).toBe(false);
  expect(needsTriage({ ...minor, severity: 'trivial' })).toBe(false);
});
`,
      },
      solution: {
        typescript: `export type Severity = 'critical' | 'major' | 'minor' | 'trivial';

export interface BugReport {
  id: string;
  title: string;
  severity: Severity;
  assignee?: string;
  steps?: string[];
}

export function bugLine(bug: BugReport): string {
  return \`\${bug.id} [\${bug.severity}] \${bug.title} -> \${bug.assignee ?? 'unassigned'}\`;
}

export function isReproducible(bug: BugReport): boolean {
  return bug.steps !== undefined && bug.steps.length > 0;
}

export function needsTriage(bug: BugReport): boolean {
  return (bug.severity === 'critical' || bug.severity === 'major') && bug.assignee === undefined;
}
`,
      },
    },
    {
      id: 'generic-helpers',
      title: 'Generic Helpers',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'generics',
      blurb: 'Write countBy and a CI shard splitter that work for any item type.',
      instructions: `# Generic Helpers

Test code is full of small helpers that should work for *any* kind of item: test cases, bug reports,
plain strings. A **generic** function has a type parameter \`<T>\` that stands for "whatever type the caller uses":

\`\`\`ts
export function last<T>(items: T[]): T | undefined {
  return items[items.length - 1];
}
const name = last(['login', 'logout']);   // TypeScript knows: string | undefined
\`\`\`

## Your task
1. \`countBy<T>(items: T[], keyOf: (item: T) => string): Record<string, number>\` counts the items per key.
   \`keyOf\` is a function you call for every item to get its key.
2. \`shard<T>(items: T[], current: number, total: number): T[]\` splits tests across CI machines, like
   Playwright's \`--shard=1/3\`. Shard \`current\` (counting from 1) gets every item whose position \`i\`
   (counting from 0) satisfies \`i % total === current - 1\`. If \`total < 1\`, \`current < 1\` or
   \`current > total\`, throw a \`RangeError\`.

| Call | Returns |
|---|---|
| \`countBy(bugs, (b) => b.severity)\` | \`{ major: 2, minor: 1 }\` |
| \`countBy([], (x) => x)\` | \`{}\` |
| \`shard(['t1','t2','t3','t4','t5','t6','t7'], 1, 3)\` | \`['t1', 't4', 't7']\` |
| \`shard(['t1','t2','t3','t4','t5','t6','t7'], 3, 3)\` | \`['t3', 't6']\` |
| \`shard([1, 2, 3], 1, 1)\` | \`[1, 2, 3]\` |
| \`shard(['t1'], 4, 3)\` | throws \`RangeError\` |

Thanks to \`<T>\`, \`shard\` on a \`number[]\` returns a \`number[]\`, not a vague \`any[]\`.`,
      hints: [
        'countBy: start with `const counts: Record<string, number> = {};` and for every item do `counts[key] = (counts[key] || 0) + 1;`.',
        'shard: `filter` passes the position as the second argument: `items.filter((_, i) => ...)`.',
        'shard: first `if (total < 1 || current < 1 || current > total) throw new RangeError(\'invalid shard\');` then `return items.filter((_, i) => i % total === current - 1);`',
      ],
      starter: {
        typescript: `export function countBy<T>(items: T[], keyOf: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  // TODO: for every item, get its key with keyOf(item) and add 1 to counts[key]
  return counts;
}

export function shard<T>(items: T[], current: number, total: number): T[] {
  // TODO 1: throw a RangeError for an invalid shard (total < 1, current < 1, current > total)
  // TODO 2: keep the items whose position i satisfies i % total === current - 1
  return [];
}
`,
      },
      tests: {
        typescript: `import { countBy, shard } from './solution';

interface Bug { id: string; severity: string; }
const bugs: Bug[] = [
  { id: 'BUG-1', severity: 'major' },
  { id: 'BUG-2', severity: 'minor' },
  { id: 'BUG-3', severity: 'major' },
];
const tests = ['t1', 't2', 't3', 't4', 't5', 't6', 't7'];

test('countBy counts items per key', () => {
  expect(countBy(bugs, (b) => b.severity)).toEqual({ major: 2, minor: 1 });
});

test('countBy works for plain strings too', () => {
  expect(countBy(['pass', 'fail', 'pass', 'pass'], (s) => s)).toEqual({ pass: 3, fail: 1 });
});

test('countBy of an empty list is an empty object', () => {
  expect(countBy([] as string[], (s) => s)).toEqual({});
});

test('shard 1 of 3', () => {
  expect(shard(tests, 1, 3)).toEqual(['t1', 't4', 't7']);
});

test('shard 2 of 3', () => {
  expect(shard(tests, 2, 3)).toEqual(['t2', 't5']);
});

test('shard 3 of 3', () => {
  expect(shard(tests, 3, 3)).toEqual(['t3', 't6']);
});

test('the shards together contain every test exactly once', () => {
  const all = [...shard(tests, 1, 3), ...shard(tests, 2, 3), ...shard(tests, 3, 3)];
  expect(all.sort()).toEqual([...tests].sort());
});

test('a single shard gets everything and keeps the item type', () => {
  const numbers: number[] = shard([1, 2, 3], 1, 1);
  expect(numbers).toEqual([1, 2, 3]);
});

test('invalid shards throw RangeError', () => {
  expect(() => shard(tests, 0, 3)).toThrow(RangeError);
  expect(() => shard(tests, 4, 3)).toThrow(RangeError);
  expect(() => shard(tests, 1, 0)).toThrow(RangeError);
});
`,
      },
      solution: {
        typescript: `export function countBy<T>(items: T[], keyOf: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const key = keyOf(item);
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

export function shard<T>(items: T[], current: number, total: number): T[] {
  if (total < 1 || current < 1 || current > total) {
    throw new RangeError(\`invalid shard \${current}/\${total}\`);
  }
  return items.filter((_, i) => i % total === current - 1);
}
`,
      },
    },
    // ================================================================ Advanced
    {
      id: 'payload-guard',
      title: 'Validate an API Payload',
      kind: 'implement',
      difficulty: 'hard',
      concept: 'type-guards',
      blurb: 'Type guards turn unknown JSON into a trusted TestResultPayload.',
      instructions: `# Validate an API Payload

Data from an API is \`unknown\`: the types in your code are only a promise, and a buggy backend can send anything.
A **type guard** is a function that checks a value at runtime and tells the compiler what it is:

\`\`\`ts
function isString(value: unknown): value is string {
  return typeof value === 'string';
}
\`\`\`

After \`if (isString(x))\`, TypeScript treats \`x\` as a \`string\`. API tests use guards like this to check
that a response really has the promised shape.

## Your task
1. \`isTestResultPayload(value: unknown): value is TestResultPayload\` returns \`true\` only when **all** rules hold:

| Field | Rule |
|---|---|
| (the value) | an object, not \`null\` |
| \`id\` | a whole number greater than 0 |
| \`name\` | a string that is not blank |
| \`status\` | exactly \`'passed'\`, \`'failed'\` or \`'skipped'\` |
| \`durationMs\` | a finite number, 0 or more (\`NaN\` is not allowed) |
| \`tags\` | optional; if present, an array of strings |

2. \`parseResults(body: unknown): TestResultPayload[]\` checks a whole response:
   - not an array: throw \`TypeError('expected an array')\`
   - an invalid item: throw \`TypeError('invalid result at index <i>')\` for the **first** invalid item
   - otherwise return the items

| Input | Result |
|---|---|
| \`{ id: 1, name: 'login', status: 'passed', durationMs: 120 }\` | \`true\` |
| same with \`id: 0\`, \`id: 1.5\` or \`id: '1'\` | \`false\` |
| same with \`status: 'PASSED'\` | \`false\` |
| same with \`tags: ['smoke', 3]\` | \`false\` |
| \`null\` | \`false\` |
| \`parseResults({})\` | throws \`expected an array\` |

## The trick
After \`typeof value === 'object' && value !== null\`, cast once: \`const v = value as Record<string, unknown>;\`
Then every \`v.id\`, \`v.name\`, ... is \`unknown\` and must be checked before you use it.`,
      hints: [
        'Check one field at a time and `return false` early: `if (typeof v.id !== \'number\' || !Number.isInteger(v.id) || v.id <= 0) return false;`.',
        'For status, keep the allowed values in an array and use `includes`. For tags: `v.tags === undefined || (Array.isArray(v.tags) && v.tags.every((t) => typeof t === \'string\'))`.',
        'parseResults: `if (!Array.isArray(body)) throw new TypeError(\'expected an array\');` then loop with an index, `const item: unknown = body[i];`, throw if `!isTestResultPayload(item)`, else `out.push(item)`.',
      ],
      starter: {
        typescript: `export type ResultStatus = 'passed' | 'failed' | 'skipped';

export interface TestResultPayload {
  id: number;
  name: string;
  status: ResultStatus;
  durationMs: number;
  tags?: string[];
}

export function isTestResultPayload(value: unknown): value is TestResultPayload {
  // TODO: check every rule. Start with: is value an object and not null?
  //       Then: const v = value as Record<string, unknown>;
  return false;
}

export function parseResults(body: unknown): TestResultPayload[] {
  // TODO: throw TypeError('expected an array') if body is not an array,
  //       TypeError('invalid result at index <i>') for the first invalid item,
  //       otherwise return the items.
  return [];
}
`,
      },
      tests: {
        typescript: `import { isTestResultPayload, parseResults } from './solution';

const ok = { id: 1, name: 'login works', status: 'passed', durationMs: 120 };
const withField = (field: string, value: unknown): Record<string, unknown> => ({ ...ok, [field]: value });

test('a complete payload is valid', () => {
  expect(isTestResultPayload(ok)).toBe(true);
});

test('optional tags may be present', () => {
  expect(isTestResultPayload(withField('tags', ['smoke', 'login']))).toBe(true);
  expect(isTestResultPayload(withField('tags', []))).toBe(true);
});

test('failed and skipped are valid statuses, 0 ms is a valid duration', () => {
  expect(isTestResultPayload(withField('status', 'failed'))).toBe(true);
  expect(isTestResultPayload({ ...ok, status: 'skipped', durationMs: 0 })).toBe(true);
});

test('null and non-objects are rejected', () => {
  expect(isTestResultPayload(null)).toBe(false);
  expect(isTestResultPayload(undefined)).toBe(false);
  expect(isTestResultPayload('login works')).toBe(false);
  expect(isTestResultPayload(42)).toBe(false);
});

const invalid: Array<[string, unknown]> = [
  ['id', 0], ['id', -1], ['id', 1.5], ['id', '1'], ['id', undefined],
  ['name', ''], ['name', '   '], ['name', 7],
  ['status', 'PASSED'], ['status', 'broken'], ['status', undefined],
  ['durationMs', -1], ['durationMs', Number.NaN], ['durationMs', '120'],
  ['tags', 'smoke'], ['tags', ['smoke', 3]],
];

const show = (v: unknown): string => (typeof v === 'string' || Array.isArray(v) ? JSON.stringify(v) : String(v));

for (const [field, value] of invalid) {
  test(\`rejects \${field} = \${show(value)}\`, () => {
    expect(isTestResultPayload(withField(field, value))).toBe(false);
  });
}

test('parseResults returns typed results', () => {
  const body: unknown = JSON.parse(JSON.stringify([ok, withField('id', 2)]));
  const results = parseResults(body);
  expect(results).toHaveLength(2);
  expect(results[1].id).toBe(2);
  expect(results[0].name.toUpperCase()).toBe('LOGIN WORKS');
});

test('parseResults accepts an empty array', () => {
  expect(parseResults([])).toEqual([]);
});

test('parseResults rejects a body that is not an array', () => {
  expect(() => parseResults({ results: [ok] })).toThrow(TypeError);
  expect(() => parseResults(null)).toThrow('expected an array');
});

test('parseResults names the first invalid index', () => {
  expect(() => parseResults([ok, withField('status', 'broken'), null])).toThrow('invalid result at index 1');
  expect(() => parseResults([ok, ok, null])).toThrow(TypeError);
});
`,
      },
      solution: {
        typescript: `export type ResultStatus = 'passed' | 'failed' | 'skipped';

export interface TestResultPayload {
  id: number;
  name: string;
  status: ResultStatus;
  durationMs: number;
  tags?: string[];
}

const STATUSES: readonly string[] = ['passed', 'failed', 'skipped'];

export function isTestResultPayload(value: unknown): value is TestResultPayload {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== 'number' || !Number.isInteger(v.id) || v.id <= 0) return false;
  if (typeof v.name !== 'string' || v.name.trim() === '') return false;
  if (typeof v.status !== 'string' || !STATUSES.includes(v.status)) return false;
  if (typeof v.durationMs !== 'number' || !Number.isFinite(v.durationMs) || v.durationMs < 0) return false;
  if (v.tags !== undefined) {
    if (!Array.isArray(v.tags) || !v.tags.every((t) => typeof t === 'string')) return false;
  }
  return true;
}

export function parseResults(body: unknown): TestResultPayload[] {
  if (!Array.isArray(body)) {
    throw new TypeError('expected an array');
  }
  const out: TestResultPayload[] = [];
  for (let i = 0; i < body.length; i++) {
    const item: unknown = body[i];
    if (!isTestResultPayload(item)) {
      throw new TypeError(\`invalid result at index \${i}\`);
    }
    out.push(item);
  }
  return out;
}
`,
      },
    },
    {
      id: 'event-union',
      title: 'Test Events: Discriminated Unions',
      kind: 'implement',
      difficulty: 'hard',
      concept: 'discriminated',
      blurb: 'Handle a stream of test runner events whose type field decides their shape.',
      instructions: `# Test Events: Discriminated Unions

Test runners report progress as a stream of events. Each kind of event carries different data, and a
shared \`type\` field tells them apart. That pattern is a **discriminated union**:

\`\`\`ts
export type TestEvent =
  | { type: 'start'; test: string; at: number }
  | { type: 'pass'; test: string; at: number }
  | { type: 'fail'; test: string; at: number; error: string }
  | { type: 'skip'; test: string; reason: string };
\`\`\`

Inside \`switch (event.type) { case 'fail': ... }\` TypeScript knows the event has an \`error\`. A \`'skip'\`
event has no \`at\`, so reading \`event.at\` there is a compile error. The given \`assertNever\` helper makes
the compiler complain if you forget a case (try deleting one).

## Your task
1. \`describeEvent(event)\` returns one log line:

| Event | Returns |
|---|---|
| \`{ type: 'start', test: 'login', at: 100 }\` | \`'START login'\` |
| \`{ type: 'pass', test: 'login', at: 250 }\` | \`'PASS login'\` |
| \`{ type: 'fail', test: 'checkout', at: 900, error: 'timeout' }\` | \`'FAIL checkout: timeout'\` |
| \`{ type: 'skip', test: 'search', reason: 'flag off' }\` | \`'SKIP search (flag off)'\` |

2. \`buildReport(events)\` returns a \`RunReport\`:
   - \`passed\`, \`failed\`, \`skipped\`: test names in the order their pass / fail / skip event arrived
   - \`durations\`: for every pass or fail event that has an earlier \`start\` of the same test,
     \`end.at - start.at\`. Tests that never started get no duration.

For the events start login@100, pass login@250, start checkout@300, fail checkout@900, skip search, start logout@1000
the report is \`{ passed: ['login'], failed: ['checkout'], skipped: ['search'], durations: { login: 150, checkout: 600 } }\`.
(\`logout\` started but has not finished yet, so it is in no list.)`,
      hints: [
        'describeEvent: one `case` per type, each returning a backtick string, and `default: return assertNever(event);`.',
        'buildReport: keep `const startedAt: Record<string, number> = {};` and fill it on every start event.',
        'On pass/fail: push the name, then `if (event.test in startedAt) report.durations[event.test] = event.at - startedAt[event.test];`.',
      ],
      starter: {
        typescript: `export type TestEvent =
  | { type: 'start'; test: string; at: number }
  | { type: 'pass'; test: string; at: number }
  | { type: 'fail'; test: string; at: number; error: string }
  | { type: 'skip'; test: string; reason: string };

export interface RunReport {
  passed: string[];
  failed: string[];
  skipped: string[];
  durations: Record<string, number>;
}

/** Use in a switch's default case: it only compiles if every case was handled. */
export function assertNever(value: never): never {
  throw new Error(\`unexpected event: \${JSON.stringify(value)}\`);
}

export function describeEvent(event: TestEvent): string {
  switch (event.type) {
    // TODO: one case per event type: 'start', 'pass', 'fail', 'skip'
    //       then:  default: return assertNever(event);
  }
  return '';
}

export function buildReport(events: TestEvent[]): RunReport {
  const report: RunReport = { passed: [], failed: [], skipped: [], durations: {} };
  // TODO: loop over the events, remember start times, fill the lists and durations
  return report;
}
`,
      },
      tests: {
        typescript: `import { describeEvent, buildReport, TestEvent } from './solution';

test('describes a start event', () => {
  expect(describeEvent({ type: 'start', test: 'login', at: 100 })).toBe('START login');
});

test('describes a pass event', () => {
  expect(describeEvent({ type: 'pass', test: 'login', at: 250 })).toBe('PASS login');
});

test('describes a fail event with its error', () => {
  expect(describeEvent({ type: 'fail', test: 'checkout', at: 900, error: 'timeout' })).toBe('FAIL checkout: timeout');
});

test('describes a skip event with its reason', () => {
  expect(describeEvent({ type: 'skip', test: 'search', reason: 'flag off' })).toBe('SKIP search (flag off)');
});

const events: TestEvent[] = [
  { type: 'start', test: 'login', at: 100 },
  { type: 'pass', test: 'login', at: 250 },
  { type: 'start', test: 'checkout', at: 300 },
  { type: 'fail', test: 'checkout', at: 900, error: 'timeout' },
  { type: 'skip', test: 'search', reason: 'flag off' },
  { type: 'start', test: 'logout', at: 1000 },
];

test('builds a full report', () => {
  expect(buildReport(events)).toEqual({
    passed: ['login'],
    failed: ['checkout'],
    skipped: ['search'],
    durations: { login: 150, checkout: 600 },
  });
});

test('keeps the order in which results arrived', () => {
  const r = buildReport([
    { type: 'pass', test: 'b', at: 5 },
    { type: 'pass', test: 'a', at: 6 },
    { type: 'fail', test: 'd', at: 7, error: 'x' },
    { type: 'fail', test: 'c', at: 8, error: 'y' },
  ]);
  expect(r.passed).toEqual(['b', 'a']);
  expect(r.failed).toEqual(['d', 'c']);
});

test('a result without a start gets no duration', () => {
  expect(buildReport([{ type: 'pass', test: 'orphan', at: 50 }]).durations).toEqual({});
});

test('a test that started at 0 still gets a duration', () => {
  expect(buildReport([{ type: 'start', test: 'boot', at: 0 }, { type: 'pass', test: 'boot', at: 40 }]).durations).toEqual({ boot: 40 });
});

test('no events gives an empty report', () => {
  expect(buildReport([])).toEqual({ passed: [], failed: [], skipped: [], durations: {} });
});
`,
      },
      solution: {
        typescript: `export type TestEvent =
  | { type: 'start'; test: string; at: number }
  | { type: 'pass'; test: string; at: number }
  | { type: 'fail'; test: string; at: number; error: string }
  | { type: 'skip'; test: string; reason: string };

export interface RunReport {
  passed: string[];
  failed: string[];
  skipped: string[];
  durations: Record<string, number>;
}

/** Use in a switch's default case: it only compiles if every case was handled. */
export function assertNever(value: never): never {
  throw new Error(\`unexpected event: \${JSON.stringify(value)}\`);
}

export function describeEvent(event: TestEvent): string {
  switch (event.type) {
    case 'start':
      return \`START \${event.test}\`;
    case 'pass':
      return \`PASS \${event.test}\`;
    case 'fail':
      return \`FAIL \${event.test}: \${event.error}\`;
    case 'skip':
      return \`SKIP \${event.test} (\${event.reason})\`;
    default:
      return assertNever(event);
  }
}

export function buildReport(events: TestEvent[]): RunReport {
  const report: RunReport = { passed: [], failed: [], skipped: [], durations: {} };
  const startedAt: Record<string, number> = {};
  for (const event of events) {
    switch (event.type) {
      case 'start':
        startedAt[event.test] = event.at;
        break;
      case 'pass':
      case 'fail':
        (event.type === 'pass' ? report.passed : report.failed).push(event.test);
        if (event.test in startedAt) {
          report.durations[event.test] = event.at - startedAt[event.test];
        }
        break;
      case 'skip':
        report.skipped.push(event.test);
        break;
      default:
        assertNever(event);
    }
  }
  return report;
}
`,
      },
    },
    {
      id: 'boundary-hunter',
      title: 'Boundary Hunter',
      kind: 'write-tests',
      difficulty: 'hard',
      concept: 'test-design',
      blurb: 'Partitions and boundary values with typed test tables.',
      instructions: `# Boundary Hunter

\`shippingFee(orderTotal: number): number\` (see \`app.ts\`):

| Order total | Fee |
|---|---|
| negative | throws \`RangeError\` |
| 0 up to 49.99 | 5.00 |
| 50 up to 99.99 | 2.50 |
| 100 and more | free (0) |

## Technique: partitions and boundaries
1. **Equivalence partitions**: one value from the middle of each row (e.g. 10, 75, 250, -1).
2. **Boundary values**: both sides of every edge (49.99 / 50 and 99.99 / 100). Most real bugs are a \`<\` that
   should be \`<=\` exactly there.

Typed test tables keep this compact, and the compiler checks every row:

\`\`\`ts
const cases: Array<[number, number]> = [[49.99, 5], [50, 2.5]];
for (const [total, fee] of cases) {
  test(\`order of \${total} pays \${fee}\`, () => {
    expect(shippingFee(total)).toBe(fee);
  });
}
\`\`\`

Your suite must catch **5 hidden bugs**. Write at least 4 tests.`,
      hints: [
        'One test per partition is not enough: a moved boundary hides between your values.',
        'Boundary values: 49.99, 50, 99.99, 100. Partition values: 10, 75, 250. Invalid: -1.',
        'Check exact fees with `toBe` (5, 2.5, 0) and the error with `expect(() => shippingFee(-1)).toThrow(RangeError)`.',
      ],
      minTests: 4,
      app: { typescript: shipping.app.typescript },
      mutants: shipping.mutants,
      starter: { typescript: shipping.starter.typescript },
      solution: { typescript: shipping.solution.typescript },
    },
    {
      id: 'decision-table',
      title: 'Discount Decision Table',
      kind: 'write-tests',
      difficulty: 'hard',
      concept: 'test-design',
      blurb: 'Decision tables with tuple types.',
      instructions: `# Discount Decision Table

\`finalPrice(total: number, isMember: boolean, coupon?: string): number\` (see \`app.ts\`):
- \`'SAVE10'\` takes 10 off orders of 50 or more (ignored below 50)
- any other coupon throws \`Error('unknown coupon')\`
- members get 5% off, applied **after** the coupon
- the result is rounded to 2 decimals

## Technique: decision tables
When several conditions combine, list every relevant combination as a row, work out the expected result
by hand, and turn each row into a test. A tuple type documents the columns:

\`\`\`ts
const table: Array<[number, boolean, string | undefined, number]> = [
  [100, false, undefined, 100],
];
\`\`\`

The starter contains the table with the expected column still empty. Fill it in, then test every row.
Use \`toBeCloseTo(expected, 2)\` for money. Your suite must catch **5 hidden bugs**; write at least 5 tests.`,
      hints: [
        'Order matters: coupon first, then the member discount. 100 with SAVE10 for a member is (100 - 10) * 0.95.',
        'The coupon boundary is at 50: test exactly 50 and 49.',
        '100 member = 95.00; 100 + SAVE10 = 90.00; 100 + member + SAVE10 = 85.50; 50 + SAVE10 = 40.00; 49 + SAVE10 = 49.00; FREE100 throws.',
      ],
      minTests: 5,
      app: { typescript: discount.app.typescript },
      mutants: discount.mutants,
      starter: { typescript: discount.starter.typescript },
      solution: { typescript: discount.solution.typescript },
    },
    {
      id: 'guard-tests',
      title: 'Guard the API: Test a Type Guard',
      kind: 'write-tests',
      difficulty: 'hard',
      concept: 'type-guards',
      blurb: 'Capstone: a mutation-proof test suite for an API payload validator.',
      instructions: `# Guard the API: Test a Type Guard

In *Validate an API Payload* you wrote a type guard. Now a teammate wrote one for bug reports
(\`isBugPayload\` in \`app.ts\`) and your job is to prove it right. A guard that lets bad data through is how
broken records end up in production, so this suite matters.

A valid payload:

| Field | Rule |
|---|---|
| (the value) | an object, not \`null\` |
| \`id\` | exactly \`BUG-\` followed by digits, nothing before or after (\`'BUG-42'\`) |
| \`title\` | a string that is not blank |
| \`severity\` | exactly \`'critical'\`, \`'major'\`, \`'minor'\` or \`'trivial'\` (lowercase) |
| \`steps\` | a non-empty array whose items are all strings |

## Technique: one change per test
Start from a payload that is known to be valid, and in every negative test break **one** field.
If a test fails, you know exactly which rule is broken. The starter gives you a \`bug(overrides)\` factory for this.

Combine everything from this track: typed tables, boundary thinking (empty vs blank, \`'BUG-'\` with no digits),
and wrong *types* (a number where a string belongs), which a type guard must reject without crashing.

Your suite must catch **9 hidden bugs**. Write at least 6 tests.`,
      hints: [
        'Do not forget the "weird" bodies: `null`, a plain string, `undefined`. A guard must return false, not crash.',
        'For the id, test near-misses: `\'ISSUE-42\'`, `\'BUG-\'`, `\'BUG-42a\'` and `\'OLD-BUG-42\'` (a pattern without ^ and $ accepts the last two).',
        'Remaining rows: `{ title: undefined }`, `{ title: \'   \' }`, `{ severity: \'blocker\' }`, `{ severity: \'MAJOR\' }`, `{ steps: [] }`, `{ steps: [\'Open\', 2] }`.',
      ],
      minTests: 6,
      app: { typescript: bugGuard.app },
      mutants: bugGuard.mutants,
      starter: { typescript: bugGuard.starter },
      solution: { typescript: bugGuard.solution },
    },
  ],
};
