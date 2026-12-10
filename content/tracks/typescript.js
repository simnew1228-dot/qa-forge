'use strict';
const { password, shipping, discount } = require('../shared');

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
compiler errors with line numbers, exactly like in a real project, and only then are the tests run.`,
  concepts: [
    { id: 'types', title: 'Basic types', blurb: 'string, number, boolean, return types.' },
    { id: 'interfaces', title: 'Interfaces & unions', blurb: 'Modelling test data with types.' },
    { id: 'jest', title: 'Typed tests', blurb: 'import/export and expect().' },
    { id: 'test-design', title: 'Test design techniques', blurb: 'Boundaries, partitions, decision tables.' },
  ],
  exercises: [
    {
      id: 'typed-greeting',
      title: 'Typed Greeting',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'types',
      blurb: 'Your first typed function and ES module export.',
      instructions: `# Typed Greeting

Implement and **export** \`greet(name: string): string\`:
- returns \`"Hello, <name>! Ready to break things?"\`
- blank names (empty or spaces) greet \`tester\`

## TypeScript basics
\`\`\`ts
export function add(a: number, b: number): number {
  return a + b;
}
\`\`\`
The \`: number\` annotations are checked by the compiler. Try returning a number from \`greet\`
and run the tests to see a real type error.`,
      hints: ['`const who = name.trim() || "tester";`'],
      starter: {
        typescript: `export function greet(name: string): string {
  // TODO: return "Hello, <name>! Ready to break things?"
  // If name is empty (or only spaces) use "tester" instead.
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
      id: 'test-case-model',
      title: 'Test Case Model',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'interfaces',
      blurb: 'Interfaces, union types and array methods.',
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
2. \`idsByPriority(cases: TestCase[], priority: Priority): string[]\`: the ids of all cases with that priority, in the original order.

Because \`Priority\` is a *union type*, \`idsByPriority(cases, 'P4')\` would not even compile.
Types turn a whole class of bugs into compile errors.`,
      hints: ['`cases.filter((c) => c.automated).length`', '`cases.filter(...).map((c) => c.id)`'],
      starter: {
        typescript: `export type Priority = 'P1' | 'P2' | 'P3';

export interface TestCase {
  id: string;
  title: string;
  priority: Priority;
  automated: boolean;
}

export function automationCoverage(cases: TestCase[]): number {
  // TODO
  return -1;
}

export function idsByPriority(cases: TestCase[], priority: Priority): string[] {
  // TODO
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
      id: 'bug-severity',
      title: 'Typed Severity',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'interfaces',
      blurb: 'Return a union type instead of any string.',
      instructions: `# Typed Severity

Implement \`classify(score: number): Severity\` where

\`\`\`ts
export type Severity = 'critical' | 'major' | 'minor' | 'trivial';
\`\`\`

| Score | Severity |
|---|---|
| 9 – 10 | critical |
| 7 – below 9 | major |
| 4 – below 7 | minor |
| 0 – below 4 | trivial |
| outside 0 – 10 | throw \`RangeError\` |

Try returning \`'blocker'\`: the compiler refuses, because it is not a \`Severity\`.`,
      hints: ['Check the invalid range first, then go from the highest band down.'],
      starter: {
        typescript: `export type Severity = 'critical' | 'major' | 'minor' | 'trivial';

export function classify(score: number): Severity {
  // TODO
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
      id: 'first-assertions',
      title: 'Password Rules',
      kind: 'write-tests',
      difficulty: 'easy',
      concept: 'jest',
      blurb: 'Write typed tests for a password validator.',
      instructions: `# Password Rules: now YOU write the tests

\`isValidPassword(password: string): boolean\` accepts passwords with
8 to 64 characters, at least one digit and at least one uppercase letter.

Write tests in \`app.test.ts\`. They must pass on the correct code and catch 5 hidden bugs (mutants).
The compiler checks your test file too: \`isValidPassword(12345678)\` would be a type error.`,
      hints: ['Test 7/8 and 64/65 characters: `\'A1\' + \'a\'.repeat(62)` is 64 characters.'],
      minTests: 3,
      app: { typescript: password.app.typescript },
      mutants: password.mutants,
      starter: { typescript: password.starter.typescript },
      solution: { typescript: password.solution.typescript },
    },
    {
      id: 'boundary-hunter',
      title: 'Boundary Hunter',
      kind: 'write-tests',
      difficulty: 'medium',
      concept: 'test-design',
      blurb: 'Partitions and boundaries with typed test tables.',
      instructions: `# Boundary Hunter

\`shippingFee(orderTotal: number): number\`: negative throws \`RangeError\`, below 50 costs 5.00,
50 to 99.99 costs 2.50, 100 and more is free.

Typed test tables are great for boundary testing:

\`\`\`ts
const cases: Array<[number, number]> = [[49.99, 5], [50, 2.5]];
\`\`\``,
      hints: ['Boundary values: 49.99, 50, 99.99, 100 and one negative value.'],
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

\`finalPrice(total: number, isMember: boolean, coupon?: string): number\`
- \`'SAVE10'\` takes 10 off orders of 50 or more
- unknown coupons throw \`Error('unknown coupon')\`
- members get 5% off after the coupon
- rounded to 2 decimals

Turn each row of the decision table into a test. Use \`toBeCloseTo(expected, 2)\` for money.`,
      hints: ['100 + member + SAVE10 = 85.50; 50 + SAVE10 = 40.00; 49 + SAVE10 = 49.00.'],
      minTests: 5,
      app: { typescript: discount.app.typescript },
      mutants: discount.mutants,
      starter: { typescript: discount.starter.typescript },
      solution: { typescript: discount.solution.typescript },
    },
  ],
};
