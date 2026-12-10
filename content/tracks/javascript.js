'use strict';
const { password, shipping, discount } = require('../shared');

module.exports = {
  id: 'javascript',
  title: 'JavaScript for QA',
  logo: 'javascript',
  color: '#F7DF1E',
  langs: ['javascript'],
  blurb: 'The language of the web. Learn it with Jest-style tests, async code and test doubles.',
  about: `JavaScript runs in every browser and powers most modern test tools (Playwright, Cypress, Jest).
You will implement small functions against given tests, learn \`async\`/\`await\` (essential for UI and API automation),
and then write your own test suites that are graded by mutation testing.

QA Forge runs your tests with a built-in runner that understands the popular **Jest** syntax:
\`test()\`, \`describe()\`, \`expect(x).toBe(y)\`, \`toEqual\`, \`toThrow\`, \`resolves\`/\`rejects\` and more.`,
  concepts: [
    { id: 'basics', title: 'Strings & functions', blurb: 'const/let, template literals, functions.' },
    { id: 'conditions', title: 'Conditions & errors', blurb: 'if / else, comparisons, throwing errors.' },
    { id: 'collections', title: 'Arrays & objects', blurb: 'Loops, counting, object literals.' },
    { id: 'async', title: 'Async & test doubles', blurb: 'Promises, async/await, fakes and spies.' },
    { id: 'jest', title: 'Assertions with expect', blurb: 'test(), expect(), matchers.' },
    { id: 'test-design', title: 'Test design techniques', blurb: 'Boundaries, partitions, decision tables.' },
  ],
  exercises: [
    {
      id: 'hello-qa',
      title: 'Hello, Tester',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'basics',
      blurb: 'Your first function with a template literal.',
      instructions: `# Hello, Tester

> Implement \`greet(name)\` so that it returns \`"Hello, <name>! Ready to break things?"\`.
> If the name is empty or only contains spaces, greet \`tester\` instead.

| Input | Output |
|---|---|
| \`'Alice'\` | \`'Hello, Alice! Ready to break things?'\` |
| \`''\` | \`'Hello, tester! Ready to break things?'\` |

## What you practice
- \`function\` declarations and \`module.exports\`
- template literals (backtick strings) with \`\${name}\` placeholders
- \`string.trim()\` and the \`||\` operator`,
      hints: ['`name.trim() || "tester"` picks "tester" when the trimmed name is empty.'],
      starter: {
        javascript: `function greet(name) {
  // TODO: return "Hello, <name>! Ready to break things?"
  // If name is empty (or only spaces) use "tester" instead.
}

module.exports = { greet };
`,
      },
      tests: {
        javascript: `const { greet } = require('./solution');

test('greets by name', () => {
  expect(greet('Alice')).toBe('Hello, Alice! Ready to break things?');
});

test('greets another name', () => {
  expect(greet('Bao')).toBe('Hello, Bao! Ready to break things?');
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
        javascript: `function greet(name) {
  const who = name.trim() || 'tester';
  return \`Hello, \${who}! Ready to break things?\`;
}

module.exports = { greet };
`,
      },
    },
    {
      id: 'bug-severity',
      title: 'Bug Severity',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'conditions',
      blurb: 'Turn a 0-10 impact score into a severity label.',
      instructions: `# Bug Severity

Implement \`classify(score)\`:

| Score | Severity |
|---|---|
| 9 – 10 | \`'critical'\` |
| 7 – below 9 | \`'major'\` |
| 4 – below 7 | \`'minor'\` |
| 0 – below 4 | \`'trivial'\` |
| below 0 or above 10 | throw a \`RangeError\` |

The tests check values right at the edges (3.9, 4, 6.9, 7 …): that is **boundary value analysis**.`,
      hints: ['Throw with `throw new RangeError("score must be between 0 and 10")`.'],
      starter: {
        javascript: `function classify(score) {
  // TODO: return 'critical', 'major', 'minor' or 'trivial'
  // and throw a RangeError for scores outside 0..10
}

module.exports = { classify };
`,
      },
      tests: {
        javascript: `const { classify } = require('./solution');

describe('severity bands', () => {
  const cases = [
    [0, 'trivial'], [3.9, 'trivial'],
    [4, 'minor'], [6.9, 'minor'],
    [7, 'major'], [8.9, 'major'],
    [9, 'critical'], [10, 'critical'],
  ];
  for (const [score, expected] of cases) {
    test(\`score \${score} is \${expected}\`, () => {
      expect(classify(score)).toBe(expected);
    });
  }
});

test('negative score throws RangeError', () => {
  expect(() => classify(-1)).toThrow(RangeError);
});

test('score above 10 throws RangeError', () => {
  expect(() => classify(10.1)).toThrow(RangeError);
});
`,
      },
      solution: {
        javascript: `function classify(score) {
  if (score < 0 || score > 10) {
    throw new RangeError('score must be between 0 and 10');
  }
  if (score >= 9) return 'critical';
  if (score >= 7) return 'major';
  if (score >= 4) return 'minor';
  return 'trivial';
}

module.exports = { classify };
`,
      },
    },
    {
      id: 'results-summary',
      title: 'Test Run Summary',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'collections',
      blurb: 'Count results with arrays and objects.',
      instructions: `# Test Run Summary

Implement \`summarize(results)\` for a list like \`['pass', 'fail', 'pass', 'skip']\`:

\`\`\`js
summarize(['pass', 'fail', 'pass', 'skip']);
// { pass: 2, fail: 1, skip: 1, passRate: 66.7 }
\`\`\`

- \`passRate\` = passed / (passed + failed) × 100, rounded to **1 decimal** (skips ignored).
- If nothing passed or failed, \`passRate\` is \`0\`.
- Unknown values throw an \`Error\`.

Tip: \`Math.round(x * 10) / 10\` rounds to one decimal.`,
      hints: ['Start with `const counts = { pass: 0, fail: 0, skip: 0 };`', 'Use `if (!(result in counts)) throw new Error(...)`.'],
      starter: {
        javascript: `function summarize(results) {
  // TODO
  return {};
}

module.exports = { summarize };
`,
      },
      tests: {
        javascript: `const { summarize } = require('./solution');

test('mixed results', () => {
  expect(summarize(['pass', 'fail', 'pass', 'skip'])).toEqual({ pass: 2, fail: 1, skip: 1, passRate: 66.7 });
});

test('all passed', () => {
  expect(summarize(['pass', 'pass']).passRate).toBe(100);
});

test('skips are ignored in the pass rate', () => {
  expect(summarize(['pass', 'skip', 'skip']).passRate).toBe(100);
});

test('empty list', () => {
  expect(summarize([])).toEqual({ pass: 0, fail: 0, skip: 0, passRate: 0 });
});

test('unknown result throws', () => {
  expect(() => summarize(['pass', 'flaky'])).toThrow();
});
`,
      },
      solution: {
        javascript: `function summarize(results) {
  const counts = { pass: 0, fail: 0, skip: 0 };
  for (const result of results) {
    if (!(result in counts)) throw new Error(\`unknown result: \${result}\`);
    counts[result] += 1;
  }
  const executed = counts.pass + counts.fail;
  const passRate = executed ? Math.round((counts.pass / executed) * 1000) / 10 : 0;
  return { ...counts, passRate };
}

module.exports = { summarize };
`,
      },
    },
    {
      id: 'async-user',
      title: 'Async API & Fakes',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'async',
      blurb: 'async/await, error handling and fake objects.',
      instructions: `# Async API & Fakes

Real apps talk to servers, and server calls are **asynchronous** (they return a Promise).
Implement:

\`\`\`js
async function fetchUserName(api, id)
\`\`\`

- call \`api.getUser(id)\`, which returns a Promise of \`{ name: 'alice' }\`
- return the name in **UPPER CASE**
- if the call fails (the Promise rejects), return \`'UNKNOWN'\` instead of crashing

## Why this matters for QA
Look at the tests: they never call a real server. They pass a **fake** \`api\` object
(a *test double*) that returns canned data or fails on purpose. This lets you test error handling
that is hard to trigger with a real backend. One test even records the calls, which is called a **spy**.`,
      hints: ['Use `try { const user = await api.getUser(id); ... } catch (err) { ... }`.'],
      starter: {
        javascript: `async function fetchUserName(api, id) {
  // TODO: await api.getUser(id) and return the name in upper case.
  // Return 'UNKNOWN' if the call fails.
}

module.exports = { fetchUserName };
`,
      },
      tests: {
        javascript: `const { fetchUserName } = require('./solution');

// A fake API: no network, fully predictable.
const fakeApi = {
  async getUser(id) {
    if (id === 1) return { name: 'alice' };
    throw new Error('404 Not Found');
  },
};

test('returns the upper-cased name', async () => {
  await expect(fetchUserName(fakeApi, 1)).resolves.toBe('ALICE');
});

test('returns UNKNOWN when the API fails', async () => {
  expect(await fetchUserName(fakeApi, 99)).toBe('UNKNOWN');
});

test('calls the API with the given id (spy)', async () => {
  const calls = [];
  const spyApi = { async getUser(id) { calls.push(id); return { name: 'x' }; } };
  await fetchUserName(spyApi, 42);
  expect(calls).toEqual([42]);
});
`,
      },
      solution: {
        javascript: `async function fetchUserName(api, id) {
  try {
    const user = await api.getUser(id);
    return user.name.toUpperCase();
  } catch (err) {
    return 'UNKNOWN';
  }
}

module.exports = { fetchUserName };
`,
      },
    },
    {
      id: 'first-assertions',
      title: 'Password Rules',
      kind: 'write-tests',
      difficulty: 'easy',
      concept: 'jest',
      blurb: 'Switch sides: write the tests for a password validator.',
      instructions: `# Password Rules: now YOU write the tests

\`isValidPassword(password)\` (see **Code under test**) accepts passwords that have:
- 8 to 64 characters (both ends included)
- at least one digit
- at least one uppercase letter

Write tests in \`app.test.js\`. Grading:
1. All your tests must **pass** on the correct code.
2. They must **fail** on 5 hidden buggy versions (mutants).

Tip: \`'a'.repeat(62)\` builds a 62-character string.`,
      hints: ['Test 7 and 8 characters, 64 and 65 characters, no digit, no uppercase.'],
      minTests: 3,
      app: { javascript: password.app.javascript },
      mutants: password.mutants,
      starter: { javascript: password.starter.javascript },
      solution: { javascript: password.solution.javascript },
    },
    {
      id: 'boundary-hunter',
      title: 'Boundary Hunter',
      kind: 'write-tests',
      difficulty: 'medium',
      concept: 'test-design',
      blurb: 'Equivalence partitions and boundary values for a shipping fee.',
      instructions: `# Boundary Hunter

\`shippingFee(orderTotal)\`:

| Order total | Fee |
|---|---|
| negative | throws \`RangeError\` |
| 0 – 49.99 | 5.00 |
| 50.00 – 99.99 | 2.50 |
| 100.00 and more | 0.00 |

Test one value from every **partition** and both sides of every **boundary**.
A loop over a table of cases keeps the tests short:

\`\`\`js
for (const [total, fee] of [[10, 5], [75, 2.5]]) {
  test(\`order of \${total} pays \${fee}\`, () => expect(shippingFee(total)).toBe(fee));
}
\`\`\``,
      hints: ['Boundary values: 49.99, 50, 99.99, 100. Error: `expect(() => shippingFee(-1)).toThrow(RangeError)`.'],
      minTests: 4,
      app: { javascript: shipping.app.javascript },
      mutants: shipping.mutants,
      starter: { javascript: shipping.starter.javascript },
      solution: { javascript: shipping.solution.javascript },
    },
    {
      id: 'decision-table',
      title: 'Discount Decision Table',
      kind: 'write-tests',
      difficulty: 'hard',
      concept: 'test-design',
      blurb: 'Combine rules with a decision table and toBeCloseTo.',
      instructions: `# Discount Decision Table

\`finalPrice(total, isMember, coupon)\`:
- coupon \`'SAVE10'\` takes **10 off** orders of **50 or more**
- any other non-empty coupon throws \`Error('unknown coupon')\`
- members get **5% off**, applied **after** the coupon
- rounded to 2 decimals

Fill in the decision table in the starter and turn every row into a test.
For money use \`expect(value).toBeCloseTo(85.5, 2)\` to avoid floating point surprises.`,
      hints: ['100 + member + SAVE10 = 85.50; 50 + SAVE10 = 40.00; 49 + SAVE10 = 49.00.'],
      minTests: 5,
      app: { javascript: discount.app.javascript },
      mutants: discount.mutants,
      starter: { javascript: discount.starter.javascript },
      solution: { javascript: discount.solution.javascript },
    },
  ],
};
