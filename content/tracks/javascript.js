'use strict';
const { password, shipping, discount } = require('../shared');

// ------------------------------------------------------------------ API payload validator (write-tests)
const orderPayload = {
  app: {
    javascript: `/**
 * Validates the JSON body of a "POST /orders" request.
 * Returns a list of error messages; an empty list means the payload is valid.
 *
 * - the body must be a plain object (not null, not an array)
 *     otherwise the ONLY error is 'body: must be an object'
 * - id: a string like 'ord_123' ('ord_' followed by digits, nothing else)   -> 'id: invalid'
 * - currency: 'EUR', 'USD' or 'GBP'                                          -> 'currency: unsupported'
 * - items: a non-empty array                                                 -> 'items: required'
 *     (when items is missing or empty, no further checks are made)
 * - every item: sku is a non-empty string                                    -> 'items[<i>].sku: invalid'
 *               qty is a whole number from 1 to 99                           -> 'items[<i>].qty: invalid'
 * - total: a number equal to the sum of qty * price (within 0.01)            -> 'total: mismatch'
 *     (only checked when every item is valid)
 */
function validateOrder(payload) {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    return ['body: must be an object'];
  }
  const errors = [];
  if (typeof payload.id !== 'string' || !/^ord_[0-9]+$/.test(payload.id)) {
    errors.push('id: invalid');
  }
  if (!['EUR', 'USD', 'GBP'].includes(payload.currency)) {
    errors.push('currency: unsupported');
  }
  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    errors.push('items: required');
    return errors;
  }
  let itemsValid = true;
  let sum = 0;
  payload.items.forEach((item, i) => {
    if (typeof item.sku !== 'string' || item.sku === '') {
      errors.push(\`items[\${i}].sku: invalid\`);
      itemsValid = false;
    }
    if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > 99) {
      errors.push(\`items[\${i}].qty: invalid\`);
      itemsValid = false;
    }
    sum += item.qty * item.price;
  });
  if (itemsValid && (typeof payload.total !== 'number' || Math.abs(payload.total - sum) > 0.01)) {
    errors.push('total: mismatch');
  }
  return errors;
}

module.exports = { validateOrder };
`,
  },
  mutants: [
    { title: 'Arrays are accepted as the body', hint: 'Send an array (e.g. []) as the body: only "body: must be an object" may come back.',
      replace: [[' || Array.isArray(payload)', '']] },
    { title: 'Order id pattern is not anchored', hint: 'Is an id like "ord_12abc" or "xord_12" rejected?',
      replace: [['/^ord_[0-9]+$/', '/ord_[0-9]+/']] },
    { title: 'GBP is missing from the supported currencies', hint: 'Check that every supported currency (EUR, USD and GBP) is accepted.',
      replace: [["['EUR', 'USD', 'GBP']", "['EUR', 'USD']"]] },
    { title: 'An empty items list is accepted', hint: 'What should an order with items: [] return?',
      replace: [['payload.items.length === 0', 'payload.items.length < 0']] },
    { title: 'Quantity 0 is accepted', hint: 'Test the lower boundary of qty: 0 is invalid, 1 is valid.',
      replace: [['item.qty < 1', 'item.qty < 0']] },
    { title: 'Quantity limit is off by one', hint: 'Test the upper boundary of qty: 99 is valid, 100 is invalid.',
      replace: [['item.qty > 99', 'item.qty > 100']] },
    { title: 'Fractional quantities are accepted', hint: 'Is qty 1.5 rejected?',
      replace: [['!Number.isInteger(item.qty)', "typeof item.qty !== 'number'"]] },
    { title: 'Total tolerance is far too loose', hint: 'A total that is 0.50 off must be reported as a mismatch.',
      replace: [['> 0.01', '> 1']] },
    { title: 'A missing total is not detected', hint: 'Delete the total field: the payload must be rejected.',
      replace: [["typeof payload.total !== 'number' || ", '']] },
  ],
  starter: {
    javascript: `const { validateOrder } = require('./app');

// A valid payload. Make a fresh copy in every test and change ONE thing.
// (2 x 4.50 + 1 x 15.00 = 24.00)
const validOrder = () => ({
  id: 'ord_1001',
  currency: 'EUR',
  items: [
    { sku: 'MUG-01', qty: 2, price: 4.5 },
    { sku: 'TEE-02', qty: 1, price: 15 },
  ],
  total: 24,
});

test('a valid order has no errors', () => {
  expect(validateOrder(validOrder())).toEqual([]);
});

// TODO: one test per rule. Change ONE field and assert the EXACT error list, e.g.
//   const order = validOrder();
//   order.currency = 'JPY';
//   expect(validateOrder(order)).toEqual(['currency: unsupported']);
//
// Think about: the body type, the id pattern, every supported currency,
// empty items, qty boundaries (0 / 1 / 99 / 100 / 1.5), and the total.
`,
  },
  solution: {
    javascript: `const { validateOrder } = require('./app');

const validOrder = () => ({
  id: 'ord_1001',
  currency: 'EUR',
  items: [
    { sku: 'MUG-01', qty: 2, price: 4.5 },
    { sku: 'TEE-02', qty: 1, price: 15 },
  ],
  total: 24,
});

const withChange = (change) => {
  const order = validOrder();
  change(order);
  return validateOrder(order);
};

describe('valid payloads', () => {
  test('the reference order is valid', () => {
    expect(validateOrder(validOrder())).toEqual([]);
  });
  for (const currency of ['EUR', 'USD', 'GBP']) {
    test(\`currency \${currency} is supported\`, () => {
      expect(withChange((o) => { o.currency = currency; })).toEqual([]);
    });
  }
  test('qty 99 is the largest valid quantity', () => {
    expect(withChange((o) => { o.items[1].qty = 99; o.total = 9 + 99 * 15; })).toEqual([]);
  });
  test('a total within 0.01 is accepted', () => {
    expect(withChange((o) => { o.total = 24.005; })).toEqual([]);
  });
});

describe('body', () => {
  for (const body of [null, [], 'order', 42]) {
    test(\`\${JSON.stringify(body)} is not an object\`, () => {
      expect(validateOrder(body)).toEqual(['body: must be an object']);
    });
  }
});

describe('fields', () => {
  for (const id of ['ord_12abc', 'xord_12', 'ord_', 1001]) {
    test(\`id \${JSON.stringify(id)} is invalid\`, () => {
      expect(withChange((o) => { o.id = id; })).toEqual(['id: invalid']);
    });
  }
  test('an unsupported currency is reported', () => {
    expect(withChange((o) => { o.currency = 'JPY'; })).toEqual(['currency: unsupported']);
  });
  test('empty items are reported', () => {
    expect(withChange((o) => { o.items = []; })).toEqual(['items: required']);
  });
  test('missing items are reported', () => {
    expect(withChange((o) => { delete o.items; })).toEqual(['items: required']);
  });
});

describe('items', () => {
  for (const qty of [0, 100, 1.5]) {
    test(\`qty \${qty} is invalid\`, () => {
      expect(withChange((o) => { o.items[0].qty = qty; })).toEqual(['items[0].qty: invalid']);
    });
  }
  test('an empty sku in the second item is reported with its index', () => {
    expect(withChange((o) => { o.items[1].sku = ''; })).toEqual(['items[1].sku: invalid']);
  });
});

describe('total', () => {
  test('a total that is 0.50 off is a mismatch', () => {
    expect(withChange((o) => { o.total = 24.5; })).toEqual(['total: mismatch']);
  });
  test('a missing total is a mismatch', () => {
    expect(withChange((o) => { delete o.total; })).toEqual(['total: mismatch']);
  });
});
`,
  },
};

// ------------------------------------------------------------------ release gate with test doubles (write-tests)
const releaseGate = {
  app: {
    javascript: `/**
 * Decides whether a test run is good enough to release, and tells the team when it is not.
 *
 * deps.api.fetchResults(runId)  -> Promise of [{ name, status: 'pass' | 'fail' | 'skip' }]
 * deps.notifier.send(message)   -> Promise (may reject when the chat service is down)
 *
 * Rules:
 * - a run without results can never be released: reject with Error('run <runId> has no results')
 * - release only when nothing failed AND at most 20% of the tests were skipped
 * - a green run sends NO message
 * - a blocked run sends exactly one message:
 *     'Release blocked for <runId>: <failed> failed, <skipped> skipped'
 * - a notifier failure must not crash the gate: the decision is still returned
 *
 * Resolves to { release, failed: [names of failed tests], notified: true | false }.
 */
async function releaseGate(runId, { api, notifier }) {
  const results = await api.fetchResults(runId);
  if (results.length === 0) {
    throw new Error(\`run \${runId} has no results\`);
  }
  const failed = results.filter((r) => r.status === 'fail').map((r) => r.name);
  const skipped = results.filter((r) => r.status === 'skip').length;
  const release = failed.length === 0 && skipped / results.length <= 0.2;
  if (release) {
    return { release, failed, notified: false };
  }
  try {
    await notifier.send(\`Release blocked for \${runId}: \${failed.length} failed, \${skipped} skipped\`);
    return { release, failed, notified: true };
  } catch (err) {
    return { release, failed, notified: false };
  }
}

module.exports = { releaseGate };
`,
  },
  mutants: [
    { title: 'Asks the API for the wrong run', hint: 'Use a spy API that records which run id it was asked for.',
      replace: [['await api.fetchResults(runId)', 'await api.fetchResults()']] },
    { title: 'An empty run counts as releasable', hint: 'What must happen when the API returns no results at all?',
      replace: [['throw new Error(`run ${runId} has no results`);', 'return { release: true, failed: [], notified: false };']] },
    { title: 'Failures do not block the release', hint: 'Test a run with one failed test.',
      replace: [['failed.length === 0 && ', '']] },
    { title: 'Skip limit boundary moved', hint: 'Exactly 20% skipped (1 of 5) is still releasable.',
      replace: [['<= 0.2', '< 0.2']] },
    { title: 'Skipped tests count as failures', hint: 'Check the exact list of failed names in a run that also has skips.',
      replace: [["r.status === 'fail'", "r.status !== 'pass'"]] },
    { title: 'A green run also sends a message', hint: 'Assert that the spy notifier received no messages for a green run.',
      replace: [['  if (release) {\n    return { release, failed, notified: false };\n  }\n', '']] },
    { title: 'The message reports the wrong skip count', hint: 'Assert the exact message for a run whose failed and skipped counts differ.',
      replace: [['${skipped} skipped', '${failed.length} skipped']] },
    { title: 'The notification is not awaited', hint: 'Use a notifier that rejects: the gate must report notified: false.',
      replace: [['await notifier.send(', 'notifier.send(']] },
    { title: 'A notifier failure crashes the gate', hint: 'Use a notifier that rejects and check that releaseGate still resolves.',
      replace: [['  } catch (err) {\n    return { release, failed, notified: false };', '  } catch (err) {\n    throw err;']] },
  ],
  starter: {
    javascript: `const { releaseGate } = require('./app');

// ---- Test doubles: no real server or chat app needed ----

// A fake API that returns canned results and records which run ids it was asked for (a spy).
function fakeApi(results) {
  const calls = [];
  return {
    calls,
    async fetchResults(runId) {
      calls.push(runId);
      return results;
    },
  };
}

// A spy notifier that remembers every message instead of sending it.
function spyNotifier() {
  const messages = [];
  return {
    messages,
    async send(message) {
      messages.push(message);
    },
  };
}

const pass = (name) => ({ name, status: 'pass' });
const fail = (name) => ({ name, status: 'fail' });
const skip = (name) => ({ name, status: 'skip' });

test('a green run may be released', async () => {
  const api = fakeApi([pass('login'), pass('checkout')]);
  const notifier = spyNotifier();
  const result = await releaseGate('run-1', { api, notifier });
  expect(result).toEqual({ release: true, failed: [], notified: false });
});

// TODO: write the rest of the suite. Ideas:
//  - which run id did the API receive?
//  - an empty run, a failed test, exactly 20% skipped vs. more than 20%
//  - the exact message (and that a green run sends none)
//  - a notifier whose send() rejects: write a third test double for it
`,
  },
  solution: {
    javascript: `const { releaseGate } = require('./app');

function fakeApi(results) {
  const calls = [];
  return {
    calls,
    async fetchResults(runId) {
      calls.push(runId);
      return results;
    },
  };
}

function spyNotifier() {
  const messages = [];
  return {
    messages,
    async send(message) {
      messages.push(message);
    },
  };
}

// A stub that always fails, like a chat service that is down.
const brokenNotifier = {
  async send() {
    throw new Error('503 Service Unavailable');
  },
};

const pass = (name) => ({ name, status: 'pass' });
const fail = (name) => ({ name, status: 'fail' });
const skip = (name) => ({ name, status: 'skip' });

describe('decision', () => {
  test('a green run may be released and sends no message', async () => {
    const api = fakeApi([pass('login'), pass('checkout')]);
    const notifier = spyNotifier();
    expect(await releaseGate('run-1', { api, notifier })).toEqual({ release: true, failed: [], notified: false });
    expect(notifier.messages).toEqual([]);
  });

  test('asks the API for the given run id', async () => {
    const api = fakeApi([pass('login')]);
    await releaseGate('run-42', { api, notifier: spyNotifier() });
    expect(api.calls).toEqual(['run-42']);
  });

  test('an empty run is rejected', async () => {
    const api = fakeApi([]);
    await expect(releaseGate('run-0', { api, notifier: spyNotifier() })).rejects.toThrow('run run-0 has no results');
  });

  test('a failed test blocks the release', async () => {
    const api = fakeApi([pass('login'), fail('checkout')]);
    const result = await releaseGate('run-2', { api, notifier: spyNotifier() });
    expect(result.release).toBe(false);
    expect(result.failed).toEqual(['checkout']);
  });

  test('exactly 20% skipped is still releasable', async () => {
    const api = fakeApi([pass('a'), pass('b'), pass('c'), pass('d'), skip('e')]);
    const result = await releaseGate('run-3', { api, notifier: spyNotifier() });
    expect(result.release).toBe(true);
  });

  test('more than 20% skipped blocks the release', async () => {
    const api = fakeApi([pass('a'), pass('b'), pass('c'), skip('d')]);
    const result = await releaseGate('run-4', { api, notifier: spyNotifier() });
    expect(result).toEqual({ release: false, failed: [], notified: true });
  });
});

describe('notification', () => {
  test('a blocked run sends exactly one message with the counts', async () => {
    const api = fakeApi([fail('login'), fail('cart'), skip('export'), pass('a'), pass('b')]);
    const notifier = spyNotifier();
    const result = await releaseGate('run-5', { api, notifier });
    expect(notifier.messages).toEqual(['Release blocked for run-5: 2 failed, 1 skipped']);
    expect(result).toEqual({ release: false, failed: ['login', 'cart'], notified: true });
  });

  test('a notifier failure does not crash the gate', async () => {
    const api = fakeApi([fail('login')]);
    const result = await releaseGate('run-6', { api, notifier: brokenNotifier });
    expect(result).toEqual({ release: false, failed: ['login'], notified: false });
  });
});
`,
  },
};

module.exports = {
  id: 'javascript',
  title: 'JavaScript for QA',
  logo: 'javascript',
  color: '#F7DF1E',
  langs: ['javascript'],
  blurb: 'The language of the web. Start from zero, then write Jest-style tests, async code and test doubles.',
  about: `JavaScript runs in every browser and powers most modern test tools (Playwright, Cypress, Jest).
No programming experience is needed: the **Beginner** exercises start with a single line of code and add one small idea at a time.
In **Intermediate** you use JavaScript the way testers do every day: objects, array methods, parsing reports, validation,
\`async\`/\`await\` and your first own tests. **Advanced** is real QA engineering: boundary values, decision tables, retries,
API payload checks and test doubles, graded by mutation testing.

QA Forge runs your tests with a built-in runner that understands the popular **Jest** syntax:
\`test()\`, \`describe()\`, \`expect(x).toBe(y)\`, \`toEqual\`, \`toThrow\`, \`resolves\`/\`rejects\` and more.`,
  concepts: [
    { id: 'basics', title: 'First steps', blurb: 'Functions, return, strings, variables and template literals.' },
    { id: 'numbers', title: 'Numbers & math', blurb: 'Arithmetic operators and Math.round.' },
    { id: 'conditions', title: 'Conditions', blurb: 'if / else if / else and comparisons.' },
    { id: 'loops', title: 'Arrays & loops', blurb: 'Lists of values and for...of loops.' },
    { id: 'collections', title: 'Objects & array methods', blurb: 'Object literals, split, map and filter.' },
    { id: 'validation', title: 'Validation & errors', blurb: 'Checking input and throwing errors.' },
    { id: 'jest', title: 'Assertions with expect', blurb: 'test(), expect(), matchers.' },
    { id: 'async', title: 'Async & test doubles', blurb: 'Promises, async/await, fakes and spies.' },
    { id: 'test-design', title: 'Test design techniques', blurb: 'Boundaries, partitions, decision tables.' },
    { id: 'contracts', title: 'API payload checks', blurb: 'Validating JSON bodies like an API contract test.' },
    { id: 'mocks', title: 'Mocks & mutation testing', blurb: 'Stubs, spies and suites that catch every bug.' },
  ],
  exercises: [
    // ============================================================ Beginner
    {
      id: 'first-return',
      title: 'Your First Line of Code',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'basics',
      blurb: 'Make a function hand back a value with return.',
      instructions: `# Your First Line of Code

Welcome! You are about to write your very first line of JavaScript. No experience needed.

A **function** is a small named machine. When someone *calls* it, it runs the code between
its curly braces \`{ }\` and can hand a value back with the keyword \`return\`.

Testers use tiny functions like this all the time, for example to report the result of a check.

## Your task
Make the function \`getStatus()\` return the text \`'PASS'\`.

| You call | It must return |
|---|---|
| \`getStatus()\` | \`'PASS'\` |

## Step by step
1. In the editor on the right, find the line with \`// TODO\`.
2. Click on the empty line just below it.
3. Type exactly: \`return 'PASS';\`
4. Press **Run tests** (or Ctrl+Enter).

## Good to know
- Lines that start with \`//\` are **comments**. The computer ignores them; they are notes for humans.
- Text in quotes, like \`'PASS'\`, is called a **string**.
- Capital letters matter: \`'pass'\` is not the same as \`'PASS'\`.
- The last line, \`module.exports\`, lets the tests use your function. Leave it as it is.`,
      hints: [
        'The keyword `return` hands a value back to whoever called the function.',
        "Text must be wrapped in quotes, and capitals matter: `'PASS'`.",
        "Type this single line between the curly braces: `return 'PASS';`",
      ],
      starter: {
        javascript: `// This is a function called getStatus.
function getStatus() {
  // TODO: on the empty line below, type:  return 'PASS';

}

// This line lets the tests use your function. Leave it as it is.
module.exports = { getStatus };
`,
      },
      tests: {
        javascript: `const { getStatus } = require('./solution');

test('getStatus returns something (did you write return?)', () => {
  expect(getStatus()).toBeDefined();
});

test('getStatus returns a string (text in quotes)', () => {
  expect(typeof getStatus()).toBe('string');
});

test('getStatus returns exactly PASS in capital letters', () => {
  expect(getStatus()).toBe('PASS');
});
`,
      },
      solution: {
        javascript: `// This is a function called getStatus.
function getStatus() {
  return 'PASS';
}

// This line lets the tests use your function. Leave it as it is.
module.exports = { getStatus };
`,
      },
    },
    {
      id: 'hello-qa',
      title: 'Hello, Tester',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'basics',
      blurb: 'Store text in a variable and build it with a template string.',
      instructions: `# Hello, Tester

In the last exercise the function always returned the same text. Now it gets an **input**.

\`greet(name)\` receives a name, for example \`'Alice'\`. Inside the function, \`name\` is a
**parameter**: a box that holds whatever text the caller passed in.

## Your task
Return a greeting that contains the name:

| You call | It must return |
|---|---|
| \`greet('Alice')\` | \`'Hello, Alice! Ready to break things?'\` |
| \`greet('Bao')\` | \`'Hello, Bao! Ready to break things?'\` |
| \`greet('QA Team')\` | \`'Hello, QA Team! Ready to break things?'\` |

## Two new ideas
**Variables.** \`const message = ...;\` stores a value under the name \`message\` so you can use it later.

**Template strings.** Text written between backticks (the key left of \`1\` on most keyboards)
can contain placeholders. \`\${name}\` is replaced by the value of \`name\`:

\`\`\`js
const city = 'Paris';
const text = \`I live in \${city}.\`;   // 'I live in Paris.'
\`\`\`

## Step by step
1. Find the line that starts with \`const message =\`. It ends with two empty backticks.
2. Between those two backticks, type the greeting and put \`\${name}\` where the name goes.
3. Watch the spaces and punctuation: the tests compare every character.`,
      hints: [
        'A template string uses backticks, not quotes. Inside it, `${name}` is replaced by the name.',
        'Copy the expected output and replace `Alice` with `${name}`.',
        'The finished line is: const message = `Hello, ${name}! Ready to break things?`;',
      ],
      starter: {
        javascript: `function greet(name) {
  // name holds the text the tests pass in, for example 'Alice'.

  // TODO: between the backticks, write: Hello, \${name}! Ready to break things?
  const message = \`\`;

  return message;
}

module.exports = { greet };
`,
      },
      tests: {
        javascript: `const { greet } = require('./solution');

test('starts with "Hello, "', () => {
  expect(greet('Alice').startsWith('Hello, ')).toBe(true);
});

test('greets Alice', () => {
  expect(greet('Alice')).toBe('Hello, Alice! Ready to break things?');
});

test('greets Bao (the name is not hard-coded)', () => {
  expect(greet('Bao')).toBe('Hello, Bao! Ready to break things?');
});

test('greets a name with a space in it', () => {
  expect(greet('QA Team')).toBe('Hello, QA Team! Ready to break things?');
});
`,
      },
      solution: {
        javascript: `function greet(name) {
  const message = \`Hello, \${name}! Ready to break things?\`;
  return message;
}

module.exports = { greet };
`,
      },
    },
    {
      id: 'pass-percentage',
      title: 'Pass Percentage',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'numbers',
      blurb: 'Do math with numbers: turn passed/total into a percentage.',
      instructions: `# Pass Percentage

Every test report shows a pass percentage. Let's calculate it.

## Your task
\`passPercentage(passed, total)\` gets two **numbers** and returns the percentage of passed
tests, rounded to a whole number.

| passed | total | Returns |
|---|---|---|
| 3 | 4 | \`75\` |
| 10 | 10 | \`100\` |
| 0 | 5 | \`0\` |
| 1 | 3 | \`33\` |
| 2 | 3 | \`67\` |

## Numbers in JavaScript
Numbers are written without quotes: \`75\`, not \`'75'\`. You can calculate with them:

| Operator | Meaning | Example | Result |
|---|---|---|---|
| \`+\` | add | \`2 + 3\` | \`5\` |
| \`-\` | subtract | \`5 - 3\` | \`2\` |
| \`*\` | multiply | \`0.75 * 100\` | \`75\` |
| \`/\` | divide | \`3 / 4\` | \`0.75\` |

\`Math.round(x)\` rounds to the nearest whole number: \`Math.round(33.33)\` is \`33\`, \`Math.round(66.67)\` is \`67\`.

## Step by step
The starter splits the work into three variables. Replace each \`0\` with the right calculation.`,
      hints: [
        'Step 1 is `passed / total`. For 3 and 4 that gives 0.75.',
        'Step 2 multiplies by 100, step 3 wraps the result in `Math.round( ... )`.',
        'const share = passed / total;  const percent = share * 100;  return Math.round(percent);',
      ],
      starter: {
        javascript: `function passPercentage(passed, total) {
  // Step 1 - TODO: replace 0 with passed divided by total
  const share = 0;

  // Step 2 - TODO: replace 0 with share multiplied by 100
  const percent = 0;

  // Step 3 - TODO: return percent rounded with Math.round(...)
  return percent;
}

module.exports = { passPercentage };
`,
      },
      tests: {
        javascript: `const { passPercentage } = require('./solution');

const cases = [
  [3, 4, 75],
  [10, 10, 100],
  [0, 5, 0],
  [1, 2, 50],
  [1, 3, 33],
  [2, 3, 67],
];

for (const [passed, total, expected] of cases) {
  test(\`\${passed} of \${total} passed is \${expected}%\`, () => {
    expect(passPercentage(passed, total)).toBe(expected);
  });
}
`,
      },
      solution: {
        javascript: `function passPercentage(passed, total) {
  const share = passed / total;
  const percent = share * 100;
  return Math.round(percent);
}

module.exports = { passPercentage };
`,
      },
    },
    {
      id: 'bug-severity',
      title: 'Bug Severity',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'conditions',
      blurb: 'Use if / else if to turn a 0-10 impact score into a label.',
      instructions: `# Bug Severity

When you report a bug, you rate how bad it is. Let the code decide using **conditions**.

## Your task
\`classify(score)\` gets a number and returns a label:

| Score | Returns |
|---|---|
| 9 to 10 | \`'critical'\` |
| 7 up to (not including) 9 | \`'major'\` |
| 4 up to (not including) 7 | \`'minor'\` |
| 0 up to (not including) 4 | \`'trivial'\` |
| below 0 or above 10 | \`'invalid'\` (already done for you) |

Examples: \`classify(9.5)\` is \`'critical'\`, \`classify(7)\` is \`'major'\`, \`classify(6.9)\` is \`'minor'\`, \`classify(0)\` is \`'trivial'\`.

## if / else
\`\`\`js
if (temperature >= 30) {
  return 'hot';
} else if (temperature >= 15) {
  return 'mild';
} else {
  return 'cold';
}
\`\`\`
JavaScript checks the conditions from top to bottom and runs the **first** block that is true.

Comparisons: \`>=\` greater or equal, \`>\` greater, \`<=\` less or equal, \`<\` less, \`===\` equal.
\`||\` means "or".

## Why the tests look at 3.9, 4, 6.9, 7 ...
Bugs love edges. Checking values right at the edges of each range is called
**boundary value analysis**, a core QA technique you will use again later.`,
      hints: [
        "Start with the highest band: `if (score >= 9) { return 'critical'; }`.",
        'Continue with `else if (score >= 7)` and `else if (score >= 4)`. Because the checks run top to bottom, you never need an upper limit.',
        "The last part is `else { return 'trivial'; }`.",
      ],
      starter: {
        javascript: `function classify(score) {
  // Example: this check is already written for you.
  if (score < 0 || score > 10) {
    return 'invalid';
  }

  // TODO: if score is 9 or more, return 'critical'

  // TODO: else if score is 7 or more, return 'major'

  // TODO: else if score is 4 or more, return 'minor'

  // TODO: otherwise return 'trivial'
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

test('negative score is invalid', () => {
  expect(classify(-1)).toBe('invalid');
});

test('score above 10 is invalid', () => {
  expect(classify(10.1)).toBe('invalid');
});
`,
      },
      solution: {
        javascript: `function classify(score) {
  if (score < 0 || score > 10) {
    return 'invalid';
  }
  if (score >= 9) {
    return 'critical';
  } else if (score >= 7) {
    return 'major';
  } else if (score >= 4) {
    return 'minor';
  } else {
    return 'trivial';
  }
}

module.exports = { classify };
`,
      },
    },
    {
      id: 'count-failures',
      title: 'Count the Failures',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'loops',
      blurb: 'Walk through an array with a loop and count matching items.',
      instructions: `# Count the Failures

A test run produces a **list** of results. In JavaScript a list is called an **array**:

\`\`\`js
const results = ['pass', 'fail', 'pass'];
results.length   // 3 (how many items)
results[0]       // 'pass' (the first item; counting starts at 0)
\`\`\`

## Your task
\`countFailures(results)\` returns how many items are exactly \`'fail'\`.

| results | Returns |
|---|---|
| \`['pass', 'fail', 'pass']\` | \`1\` |
| \`['fail', 'fail', 'pass', 'fail']\` | \`3\` |
| \`['pass', 'skip']\` | \`0\` |
| \`[]\` (empty) | \`0\` |

## Loops
A \`for...of\` loop runs the code inside it once for **every** item. Each time, \`result\` holds the current item:

\`\`\`js
for (const result of results) {
  // first time: result is 'pass', then 'fail', then 'pass'
}
\`\`\`

To count, keep a number in a variable declared with \`let\` (it can change, unlike \`const\`)
and add 1 to it: \`failures = failures + 1;\`

Combine it with what you learned about \`if\` and \`===\` (is equal to).`,
      hints: [
        "Inside the loop, check the item: `if (result === 'fail') { ... }`.",
        'Inside that if, increase the counter: `failures = failures + 1;`',
        'After the loop (below its closing `}`), write `return failures;`.',
      ],
      starter: {
        javascript: `function countFailures(results) {
  let failures = 0;

  for (const result of results) {
    // TODO: if result is equal to 'fail', add 1 to failures

  }

  // TODO: return failures
}

module.exports = { countFailures };
`,
      },
      tests: {
        javascript: `const { countFailures } = require('./solution');

test('one failure', () => {
  expect(countFailures(['pass', 'fail', 'pass'])).toBe(1);
});

test('three failures', () => {
  expect(countFailures(['fail', 'fail', 'pass', 'fail'])).toBe(3);
});

test('no failures', () => {
  expect(countFailures(['pass', 'skip'])).toBe(0);
});

test('an empty list has no failures', () => {
  expect(countFailures([])).toBe(0);
});

test('only the exact text "fail" counts', () => {
  expect(countFailures(['FAIL', 'failed', 'fail'])).toBe(1);
});
`,
      },
      solution: {
        javascript: `function countFailures(results) {
  let failures = 0;

  for (const result of results) {
    if (result === 'fail') {
      failures = failures + 1;
    }
  }

  return failures;
}

module.exports = { countFailures };
`,
      },
    },

    // ============================================================ Intermediate
    {
      id: 'results-summary',
      title: 'Test Run Summary',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'collections',
      blurb: 'Count every result type in an object and compute a pass rate.',
      instructions: `# Test Run Summary

You counted failures with a loop. Now count **every** result type at once, using an **object**
to keep several named counters together.

\`\`\`js
const counts = { pass: 0, fail: 0, skip: 0 };
counts.pass        // 0
counts['fail'] += 1;   // a key held in a variable works too: counts[result] += 1
\`\`\`

## Your task
Implement \`summarize(results)\`:

| results | Returns |
|---|---|
| \`['pass', 'fail', 'pass', 'skip']\` | \`{ pass: 2, fail: 1, skip: 1, passRate: 66.7 }\` |
| \`['pass', 'pass']\` | \`{ pass: 2, fail: 0, skip: 0, passRate: 100 }\` |
| \`[]\` | \`{ pass: 0, fail: 0, skip: 0, passRate: 0 }\` |
| \`['pass', 'flaky']\` | throws an \`Error\` |

- \`passRate\` = passed / (passed + failed) x 100, rounded to **1 decimal** (skips are ignored).
- If nothing passed or failed, \`passRate\` is \`0\` (never divide by zero).
- An unknown value means the report is broken: \`throw new Error('unknown result: flaky')\`.

Tip: \`Math.round(x * 10) / 10\` rounds to one decimal.`,
      hints: [
        '`result in counts` is true for "pass", "fail" and "skip" and false for anything else.',
        "Inside the loop: `if (!(result in counts)) throw new Error('unknown result: ' + result);` then `counts[result] += 1;`",
        'const executed = counts.pass + counts.fail; const passRate = executed ? Math.round((counts.pass / executed) * 1000) / 10 : 0;',
      ],
      starter: {
        javascript: `function summarize(results) {
  // One counter per result type.
  const counts = { pass: 0, fail: 0, skip: 0 };

  // TODO 1: loop over results. Throw an Error for anything that is not
  //         'pass', 'fail' or 'skip'; otherwise add 1 to counts[result].

  // TODO 2: compute passRate (skips ignored, 1 decimal, 0 when nothing ran)
  const passRate = 0;

  return { pass: counts.pass, fail: counts.fail, skip: counts.skip, passRate };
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

test('all failed', () => {
  expect(summarize(['fail', 'fail', 'fail'])).toEqual({ pass: 0, fail: 3, skip: 0, passRate: 0 });
});

test('empty list', () => {
  expect(summarize([])).toEqual({ pass: 0, fail: 0, skip: 0, passRate: 0 });
});

test('unknown result throws', () => {
  expect(() => summarize(['pass', 'flaky'])).toThrow('flaky');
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
  return { pass: counts.pass, fail: counts.fail, skip: counts.skip, passRate };
}

module.exports = { summarize };
`,
      },
    },
    {
      id: 'parse-report',
      title: 'Parse a Test Report',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'collections',
      blurb: 'Turn raw report text into objects with split, map and filter.',
      instructions: `# Parse a Test Report

CI servers often hand you plain text. Turning it into data is everyday QA scripting.

\`\`\`text
PASS | login page loads | 120
FAIL | checkout total is correct | 340

SKIP | export to PDF | 0
\`\`\`

## Your task
**1.** \`parseReport(text)\` returns one object per non-empty line:

\`\`\`js
[
  { status: 'pass', name: 'login page loads', ms: 120 },
  { status: 'fail', name: 'checkout total is correct', ms: 340 },
  { status: 'skip', name: 'export to PDF', ms: 0 },
]
\`\`\`

Rules:
- each line has 3 parts separated by a pipe character: status, name, time in ms
- spaces around the parts are removed (\`'  login  '\` becomes \`'login'\`)
- \`status\` is lower case (\`'FAIL'\` becomes \`'fail'\`)
- \`ms\` is a **number**, not a string (\`'120'\` becomes \`120\`)
- blank lines are ignored
- a line without exactly 3 parts, or with a time that is not a number, is broken:
  throw an \`Error\` whose message contains \`malformed\`

**2.** \`failedTests(text)\` returns just the names of the failed tests, e.g. \`['checkout total is correct']\`.

## Array methods you will need
\`\`\`js
'a|b|c'.split('|')                 // ['a', 'b', 'c']
'  hi '.trim()                     // 'hi'
[1, 2, 3].map((n) => n * 2)        // [2, 4, 6]       transform every item
[1, 2, 3].filter((n) => n > 1)     // [2, 3]          keep matching items
Number('120')                      // 120
Number.isNaN(Number('abc'))        // true
\`\`\``,
      hints: [
        "Split the text into lines with `text.split('\\n')`, trim them, and `filter` out the empty ones.",
        "For each line: `const parts = line.split('|').map((p) => p.trim());` then check `parts.length !== 3` and `Number.isNaN(Number(parts[2]))`.",
        "failedTests is one line: `return parseReport(text).filter((t) => t.status === 'fail').map((t) => t.name);`",
      ],
      starter: {
        javascript: `function parseReport(text) {
  // TODO: split text into lines, ignore blank lines,
  //       and turn every line into { status, name, ms }.
  //       Throw an Error containing 'malformed' for broken lines.
  return [];
}

function failedTests(text) {
  // TODO: use parseReport, then filter and map.
  return [];
}

module.exports = { parseReport, failedTests };
`,
      },
      tests: {
        javascript: `const { parseReport, failedTests } = require('./solution');

const report = \`PASS | login page loads | 120
FAIL | checkout total is correct | 340

SKIP | export to PDF | 0\`;

test('parses every line into an object', () => {
  expect(parseReport(report)).toEqual([
    { status: 'pass', name: 'login page loads', ms: 120 },
    { status: 'fail', name: 'checkout total is correct', ms: 340 },
    { status: 'skip', name: 'export to PDF', ms: 0 },
  ]);
});

test('ms is a number', () => {
  expect(parseReport('PASS | a | 15')[0].ms).toBe(15);
});

test('extra spaces around the parts are removed', () => {
  expect(parseReport('   FAIL   |   search works   |  7  ')).toEqual([{ status: 'fail', name: 'search works', ms: 7 }]);
});

test('Windows line endings work too', () => {
  expect(parseReport('PASS | a | 1\\r\\nFAIL | b | 2\\r\\n')).toHaveLength(2);
});

test('empty text gives an empty list', () => {
  expect(parseReport('')).toEqual([]);
});

test('a line with too few parts throws', () => {
  expect(() => parseReport('PASS | oops')).toThrow('malformed');
});

test('a non-numeric time throws', () => {
  expect(() => parseReport('PASS | login | fast')).toThrow('malformed');
});

test('failedTests returns the names of failed tests', () => {
  expect(failedTests(report)).toEqual(['checkout total is correct']);
});

test('failedTests keeps the report order', () => {
  expect(failedTests('FAIL | b | 1\\nPASS | x | 1\\nFAIL | a | 1')).toEqual(['b', 'a']);
});

test('failedTests returns an empty list for a green run', () => {
  expect(failedTests('PASS | a | 1')).toEqual([]);
});
`,
      },
      solution: {
        javascript: `function parseReport(text) {
  return text
    .split('\\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line) => {
      const parts = line.split('|').map((part) => part.trim());
      const ms = Number(parts[2]);
      if (parts.length !== 3 || Number.isNaN(ms)) {
        throw new Error(\`malformed line: \${line}\`);
      }
      return { status: parts[0].toLowerCase(), name: parts[1], ms };
    });
}

function failedTests(text) {
  return parseReport(text)
    .filter((test) => test.status === 'fail')
    .map((test) => test.name);
}

module.exports = { parseReport, failedTests };
`,
      },
    },
    {
      id: 'validate-signup',
      title: 'Validate a Sign-up Form',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'validation',
      blurb: 'Check user input field by field and throw on garbage.',
      instructions: `# Validate a Sign-up Form

Most bugs hide in input handling. Write the validator a sign-up page would use.

## Your task
\`validateSignup(form)\` returns the list of **invalid field names**, in the order
\`username\`, \`email\`, \`age\`. An empty list means the form is valid.

| Field | Valid when |
|---|---|
| \`username\` | a string of 3 to 20 characters after trimming spaces |
| \`email\` | a string matching \`/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/\` (something@something.something) |
| \`age\` | a whole number (\`Number.isInteger\`) from 18 to 120 |

If \`form\` is not an object at all (\`null\`, a string, an array ...), the caller has a bug:
**throw** a \`TypeError\`.

| form | Returns |
|---|---|
| \`{ username: 'alice', email: 'a@b.io', age: 30 }\` | \`[]\` |
| \`{ username: 'al', email: 'a@b.io', age: 30 }\` | \`['username']\` |
| \`{ username: 'alice', email: 'nope', age: 17 }\` | \`['email', 'age']\` |
| \`{}\` | \`['username', 'email', 'age']\` |
| \`null\` | throws \`TypeError\` |

## Good to know
- \`typeof x === 'string'\` checks the type. \`typeof null\` is \`'object'\` (a famous JavaScript quirk) and so is an array, so also use \`Array.isArray(x)\`.
- \`'30'\` (a string) is **not** a valid age: users and APIs send strings by mistake all the time.
- \`array.push(value)\` adds an item to the end of an array.`,
      hints: [
        "Begin with: `if (form === null || typeof form !== 'object' || Array.isArray(form)) throw new TypeError('form must be an object');`",
        "For the username: `const username = typeof form.username === 'string' ? form.username.trim() : '';` then check its length.",
        "For the age: `if (!Number.isInteger(form.age) || form.age < 18 || form.age > 120) errors.push('age');`",
      ],
      starter: {
        javascript: `const EMAIL = /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/;

function validateSignup(form) {
  // TODO 1: throw a TypeError when form is not an object (null, string, array ...)

  const errors = [];

  // TODO 2: username must be a string of 3 to 20 characters after trim()

  // TODO 3: email must be a string that matches EMAIL (EMAIL.test(text))

  // TODO 4: age must be a whole number from 18 to 120

  return errors;
}

module.exports = { validateSignup };
`,
      },
      tests: {
        javascript: `const { validateSignup } = require('./solution');

const valid = () => ({ username: 'alice', email: 'alice@example.com', age: 30 });
const check = (change) => { const form = valid(); change(form); return validateSignup(form); };

test('a valid form has no errors', () => {
  expect(validateSignup(valid())).toEqual([]);
});

describe('username', () => {
  test('2 characters is too short', () => expect(check((f) => { f.username = 'al'; })).toEqual(['username']));
  test('3 characters is fine', () => expect(check((f) => { f.username = 'ali'; })).toEqual([]));
  test('20 characters is fine', () => expect(check((f) => { f.username = 'a'.repeat(20); })).toEqual([]));
  test('21 characters is too long', () => expect(check((f) => { f.username = 'a'.repeat(21); })).toEqual(['username']));
  test('spaces do not count', () => expect(check((f) => { f.username = '  al  '; })).toEqual(['username']));
  test('a number is not a username', () => expect(check((f) => { f.username = 12345; })).toEqual(['username']));
});

describe('email', () => {
  test('missing @ is invalid', () => expect(check((f) => { f.email = 'alice.example.com'; })).toEqual(['email']));
  test('missing domain dot is invalid', () => expect(check((f) => { f.email = 'alice@example'; })).toEqual(['email']));
  test('spaces are invalid', () => expect(check((f) => { f.email = 'ali ce@example.com'; })).toEqual(['email']));
});

describe('age', () => {
  test('17 is too young', () => expect(check((f) => { f.age = 17; })).toEqual(['age']));
  test('18 is fine', () => expect(check((f) => { f.age = 18; })).toEqual([]));
  test('120 is fine', () => expect(check((f) => { f.age = 120; })).toEqual([]));
  test('121 is invalid', () => expect(check((f) => { f.age = 121; })).toEqual(['age']));
  test('18.5 is not a whole number', () => expect(check((f) => { f.age = 18.5; })).toEqual(['age']));
  test('the string "30" is not a number', () => expect(check((f) => { f.age = '30'; })).toEqual(['age']));
});

test('several errors come back in field order', () => {
  expect(validateSignup({ username: 'alice', email: 'nope', age: 17 })).toEqual(['email', 'age']);
});

test('an empty object fails every field', () => {
  expect(validateSignup({})).toEqual(['username', 'email', 'age']);
});

describe('not an object', () => {
  for (const bad of [null, undefined, 'alice', []]) {
    test(\`\${JSON.stringify(bad)} throws a TypeError\`, () => {
      expect(() => validateSignup(bad)).toThrow(TypeError);
    });
  }
});
`,
      },
      solution: {
        javascript: `const EMAIL = /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/;

function validateSignup(form) {
  if (form === null || typeof form !== 'object' || Array.isArray(form)) {
    throw new TypeError('form must be an object');
  }

  const errors = [];

  const username = typeof form.username === 'string' ? form.username.trim() : '';
  if (username.length < 3 || username.length > 20) {
    errors.push('username');
  }

  if (typeof form.email !== 'string' || !EMAIL.test(form.email)) {
    errors.push('email');
  }

  if (!Number.isInteger(form.age) || form.age < 18 || form.age > 120) {
    errors.push('age');
  }

  return errors;
}

module.exports = { validateSignup };
`,
      },
    },
    {
      id: 'first-assertions',
      title: 'Password Rules',
      kind: 'write-tests',
      difficulty: 'medium',
      concept: 'jest',
      blurb: 'Switch sides: write your first tests for a password validator.',
      instructions: `# Password Rules: now YOU write the tests

So far the tests were given and you wrote the code. Now it is the other way around:
the code is given (see **Code under test**) and you write the tests. This is the core job of a QA engineer.

\`isValidPassword(password)\` accepts passwords that have:
- 8 to 64 characters (both ends included)
- at least one digit
- at least one uppercase letter

## Anatomy of a test
\`\`\`js
test('a strong password is valid', () => {     // a name that says what is checked
  expect(isValidPassword('Secret123')).toBe(true);   // actual value, then the expected one
});
\`\`\`
Useful matchers: \`toBe(value)\`, \`not.toBe(value)\`, \`toEqual(object)\`, \`toThrow()\`.

## How you are graded
1. All your tests must **pass** on the correct code.
2. They must **fail** on 5 hidden buggy versions (**mutants**). A test suite that cannot tell
   correct code from broken code is not worth much.

Tip: \`'a'.repeat(62)\` builds a 62-character string, and \`'A1' + 'a'.repeat(62)\` is exactly 64 characters.`,
      hints: [
        'Remember the boundary values from Bug Severity: test 7 and 8 characters, 64 and 65 characters.',
        'A rule is only tested when a password breaks that ONE rule: try one with no digit and one with no uppercase letter.',
        "expect(isValidPassword('Abcdef1')).toBe(false); expect(isValidPassword('A1' + 'a'.repeat(63))).toBe(false); expect(isValidPassword('lowercase123')).toBe(false);",
      ],
      minTests: 3,
      app: { javascript: password.app.javascript },
      mutants: password.mutants,
      starter: { javascript: password.starter.javascript },
      solution: { javascript: password.solution.javascript },
    },
    {
      id: 'async-user',
      title: 'Async API & Fakes',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'async',
      blurb: 'async/await, error handling and fake objects.',
      instructions: `# Async API & Fakes

Real apps talk to servers, and server calls are **asynchronous**: they return a **Promise**,
a value that arrives later. Inside an \`async\` function, \`await\` pauses until the Promise is ready.

\`\`\`js
async function loadTitle(api) {
  const page = await api.getPage();   // waits for the server
  return page.title;
}
\`\`\`

## Your task
Implement:

\`\`\`js
async function fetchUserName(api, id)
\`\`\`

- call \`api.getUser(id)\`, which returns a Promise of \`{ name: 'alice' }\`
- return the name in **UPPER CASE** (\`'alice'\` becomes \`'ALICE'\`)
- if the call fails (the Promise rejects), return \`'UNKNOWN'\` instead of crashing

| api.getUser(id) | Returns |
|---|---|
| resolves \`{ name: 'alice' }\` | \`'ALICE'\` |
| rejects with \`Error('404 Not Found')\` | \`'UNKNOWN'\` |

A failed \`await\` throws, so catch it with \`try { ... } catch (err) { ... }\`.

## Why this matters for QA
Look at the tests: they never call a real server. They pass a **fake** \`api\` object
(a *test double*) that returns canned data or fails on purpose. This lets you test error handling
that is hard to trigger with a real backend. One test even records the calls, which is called a **spy**.
You will write your own test doubles in the Advanced exercises.`,
      hints: [
        'Mark the function `async` (already done) so that you can use `await` inside it.',
        'Wrap the call: `try { const user = await api.getUser(id); ... } catch (err) { ... }`.',
        "Inside try: `return user.name.toUpperCase();` and inside catch: `return 'UNKNOWN';`",
      ],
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

    // ============================================================ Advanced
    {
      id: 'boundary-hunter',
      title: 'Boundary Hunter',
      kind: 'write-tests',
      difficulty: 'hard',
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

## Two techniques
- **Equivalence partitioning**: values inside one row behave the same, so one value per row is enough to cover it.
- **Boundary value analysis**: off-by-one bugs (\`<\` vs \`<=\`) live at the edges, so test both sides of every edge.

Test one value from every **partition** and both sides of every **boundary**.
A loop over a table of cases keeps the tests short:

\`\`\`js
for (const [total, fee] of [[10, 5], [75, 2.5]]) {
  test(\`order of \${total} pays \${fee}\`, () => expect(shippingFee(total)).toBe(fee));
}
\`\`\``,
      hints: [
        'There are 4 partitions (negative, small, medium, large) and 3 boundaries (0, 50, 100).',
        'Boundary values: 49.99 and 50, 99.99 and 100. Assert the exact fee, not just "is a number".',
        'Error case: `expect(() => shippingFee(-1)).toThrow(RangeError)`.',
      ],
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

When several conditions combine, testing each rule alone is not enough: the bugs are in
the **combinations**. A **decision table** lists every relevant combination and its expected result.

Fill in the decision table in the starter and turn every row into a test.
For money use \`expect(value).toBeCloseTo(85.5, 2)\` to avoid floating point surprises.`,
      hints: [
        'Compute the expected column by hand first: coupon, then member discount, then rounding.',
        'Include the coupon boundary (49 vs. 50) and a member WITH and WITHOUT the coupon.',
        '100 + member + SAVE10 = 85.50; 50 + SAVE10 = 40.00; 49 + SAVE10 = 49.00; FREE100 throws "unknown coupon".',
      ],
      minTests: 5,
      app: { javascript: discount.app.javascript },
      mutants: discount.mutants,
      starter: { javascript: discount.starter.javascript },
      solution: { javascript: discount.solution.javascript },
    },
    {
      id: 'flaky-retry',
      title: 'Retry a Flaky Call',
      kind: 'implement',
      difficulty: 'hard',
      concept: 'async',
      blurb: 'Async retries with backoff, tested with a fake clock.',
      instructions: `# Retry a Flaky Call

UI and API tests often wait for something that is not ready yet. A **retry helper** calls an
action again after a short pause. Getting it right is harder than it looks.

## Your task
\`\`\`js
async function retry(action, { attempts = 3, delayMs = 100, sleep = realSleep } = {})
\`\`\`

| Rule | Example |
|---|---|
| call \`await action(attempt)\` with the attempt number 1, 2, 3 ... | first call is \`action(1)\` |
| return the value of the first attempt that succeeds | fails, fails, \`'ok'\` gives \`'ok'\` |
| after a failure, if attempts remain, \`await sleep(delayMs * attempt)\` | waits 100, then 200 (linear backoff) |
| never sleep after the last attempt | 3 failures means 2 sleeps |
| when every attempt fails, throw the **last** error (not a new one) | rejects with \`'boom 3'\` |
| \`attempts\` must be a whole number of at least 1, else throw a \`RangeError\` **before** calling the action | \`attempts: 0\` |
| actions may also throw synchronously; treat that as a failure too | |

## Test doubles for time
Real waiting makes tests slow and flaky. That is why \`sleep\` is a parameter (**dependency injection**):
the tests pass a **fake sleep** that just records the requested delays and returns at once.
Read the test file: it is a good model for the suites you will write next.`,
      hints: [
        'Loop with `for (let attempt = 1; attempt <= attempts; attempt++)` and put `return await action(attempt);` inside a try.',
        'In the catch block remember the error (`lastError = err;`) and only sleep when `attempt < attempts`.',
        'Validate first: `if (!Number.isInteger(attempts) || attempts < 1) throw new RangeError(...)`. After the loop: `throw lastError;`. Do not forget `await` before `sleep(...)`.',
      ],
      starter: {
        javascript: `const realSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function retry(action, { attempts = 3, delayMs = 100, sleep = realSleep } = {}) {
  // TODO 1: throw a RangeError unless attempts is a whole number >= 1

  // TODO 2: for attempt = 1 .. attempts
  //           try:   return await action(attempt)
  //           catch: remember the error; if attempts remain,
  //                  await sleep(delayMs * attempt)

  // TODO 3: every attempt failed: throw the last error
}

module.exports = { retry };
`,
      },
      tests: {
        javascript: `const { retry } = require('./solution');

// A fake sleep: records how long retry wanted to wait, but returns at once.
function fakeSleep() {
  const waits = [];
  return { waits, sleep: async (ms) => { waits.push(ms); } };
}

// A fake action that fails a given number of times, then succeeds.
function flaky(failures, value = 'ok') {
  const calls = [];
  const action = async (attempt) => {
    calls.push(attempt);
    if (calls.length <= failures) throw new Error(\`boom \${calls.length}\`);
    return value;
  };
  return { calls, action };
}

test('returns the value when the first attempt works', async () => {
  const { sleep, waits } = fakeSleep();
  const { action, calls } = flaky(0, 'green');
  await expect(retry(action, { sleep })).resolves.toBe('green');
  expect(calls).toEqual([1]);
  expect(waits).toEqual([]);
});

test('retries until the action succeeds', async () => {
  const { sleep } = fakeSleep();
  const { action, calls } = flaky(2, 'green');
  expect(await retry(action, { attempts: 3, sleep })).toBe('green');
  expect(calls).toEqual([1, 2, 3]);
});

test('waits longer after every failure (linear backoff)', async () => {
  const { sleep, waits } = fakeSleep();
  await retry(flaky(3).action, { attempts: 4, delayMs: 50, sleep });
  expect(waits).toEqual([50, 100, 150]);
});

test('uses 3 attempts and 100 ms by default', async () => {
  const { sleep, waits } = fakeSleep();
  const { action, calls } = flaky(2);
  await retry(action, { sleep });
  expect(calls).toHaveLength(3);
  expect(waits).toEqual([100, 200]);
});

test('rethrows the LAST error when every attempt fails', async () => {
  const { sleep } = fakeSleep();
  await expect(retry(flaky(10).action, { attempts: 3, sleep })).rejects.toThrow('boom 3');
});

test('does not wait after the last attempt', async () => {
  const { sleep, waits } = fakeSleep();
  await retry(flaky(10).action, { attempts: 3, delayMs: 10, sleep }).catch(() => {});
  expect(waits).toEqual([10, 20]);
});

test('a single attempt means no retry', async () => {
  const { sleep, waits } = fakeSleep();
  const { action, calls } = flaky(1);
  await expect(retry(action, { attempts: 1, sleep })).rejects.toThrow('boom 1');
  expect(calls).toEqual([1]);
  expect(waits).toEqual([]);
});

test('also retries an action that throws synchronously', async () => {
  const { sleep } = fakeSleep();
  let n = 0;
  const action = () => { n += 1; if (n === 1) throw new Error('sync boom'); return 'recovered'; };
  await expect(retry(action, { sleep })).resolves.toBe('recovered');
});

test('waits for sleep to finish before the next attempt', async () => {
  const log = [];
  const slowSleep = async (ms) => {
    log.push(\`sleep \${ms} start\`);
    await new Promise((resolve) => setTimeout(resolve, 5));
    log.push(\`sleep \${ms} end\`);
  };
  let n = 0;
  const action = async (attempt) => { log.push(\`attempt \${attempt}\`); n += 1; if (n === 1) throw new Error('x'); return 'ok'; };
  await retry(action, { delayMs: 1, sleep: slowSleep });
  expect(log).toEqual(['attempt 1', 'sleep 1 start', 'sleep 1 end', 'attempt 2']);
});

describe('invalid attempts are rejected before calling the action', () => {
  for (const attempts of [0, -1, 2.5]) {
    test(\`attempts = \${attempts}\`, async () => {
      const { action, calls } = flaky(0);
      await expect(retry(action, { attempts })).rejects.toThrow(RangeError);
      expect(calls).toEqual([]);
    });
  }
});
`,
      },
      solution: {
        javascript: `const realSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function retry(action, { attempts = 3, delayMs = 100, sleep = realSleep } = {}) {
  if (!Number.isInteger(attempts) || attempts < 1) {
    throw new RangeError('attempts must be a whole number of at least 1');
  }

  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await action(attempt);
    } catch (err) {
      lastError = err;
      if (attempt < attempts) {
        await sleep(delayMs * attempt);
      }
    }
  }

  throw lastError;
}

module.exports = { retry };
`,
      },
    },
    {
      id: 'api-payload',
      title: 'Validate an API Payload',
      kind: 'write-tests',
      difficulty: 'hard',
      concept: 'contracts',
      blurb: 'Write a contract-style suite for a JSON order validator.',
      instructions: `# Validate an API Payload

APIs receive JSON from clients you do not control. The server-side validator is the last line of
defence, so testers check it rule by rule, like a **contract test**.

\`validateOrder(payload)\` (see **Code under test**) returns a list of error messages for the body of
\`POST /orders\`. An empty list means the payload is valid.

| Rule | Error |
|---|---|
| the body is a plain object (not \`null\`, not an array) | \`'body: must be an object'\` (the only error) |
| \`id\` is \`'ord_'\` followed by digits and nothing else | \`'id: invalid'\` |
| \`currency\` is \`'EUR'\`, \`'USD'\` or \`'GBP'\` | \`'currency: unsupported'\` |
| \`items\` is a non-empty array | \`'items: required'\` |
| each item: \`sku\` is a non-empty string | \`'items[0].sku: invalid'\` |
| each item: \`qty\` is a whole number from 1 to 99 | \`'items[1].qty: invalid'\` |
| \`total\` is a number equal to the sum of qty x price (within 0.01) | \`'total: mismatch'\` |

## The technique: one valid payload, one change per test
Start from a known-good payload and break exactly **one** thing per test. Then assert the
**exact** error list with \`toEqual\`, so a test fails if the validator reports too much, too little,
or the wrong index. This combines everything so far: partitions, boundaries and validation rules.

9 hidden mutants are waiting. Each is a bug that really ships in API validators.`,
      hints: [
        'Valid cases matter too: a bug that rejects GBP or qty 99 is only caught by a test that expects [] for them.',
        'Boundaries: qty 0 / 1 / 99 / 100 and 1.5; total exactly right, 0.005 off (fine) and 0.50 off (mismatch).',
        "Edge cases: `validateOrder([])`, an id like 'ord_12abc', `items: []`, and an order with the `total` field deleted.",
      ],
      minTests: 6,
      app: orderPayload.app,
      mutants: orderPayload.mutants,
      starter: orderPayload.starter,
      solution: orderPayload.solution,
    },
    {
      id: 'release-gate',
      title: 'Capstone: Release Gate',
      kind: 'write-tests',
      difficulty: 'hard',
      concept: 'mocks',
      blurb: 'Test async code with stubs and spies until no mutant survives.',
      instructions: `# Capstone: Release Gate

\`releaseGate(runId, { api, notifier })\` (see **Code under test**) decides whether a test run is good
enough to ship and pings the team when it is not. It depends on two services you must **not** call
for real in a unit test, so you replace them with **test doubles**:

| Double | What it does | Example in the starter |
|---|---|---|
| **stub / fake** | returns canned answers | \`fakeApi(results)\` |
| **spy** | records how it was called | \`api.calls\`, \`notifier.messages\` |
| **failing stub** | simulates an outage | write it yourself: \`send()\` rejects |

## Rules
- a run without results is never releasable: reject with \`Error('run <runId> has no results')\`
- release only when nothing failed **and** at most **20%** of the tests were skipped
- a green run sends **no** message
- a blocked run sends exactly one message: \`'Release blocked for <runId>: <failed> failed, <skipped> skipped'\`
- if the notifier fails, the gate still resolves with its decision and \`notified: false\`

It resolves to \`{ release, failed: [names], notified }\`.

## How you are graded
9 hidden mutants: wrong arguments, a moved boundary, a missing \`await\`, a swallowed or crashing
error ... Use everything from this track: boundaries, exact assertions, \`resolves\`/\`rejects\` and spies.`,
      hints: [
        'Assert interactions, not only results: `expect(api.calls).toEqual([\'run-42\'])` and `expect(notifier.messages).toEqual([])` for a green run.',
        'Boundary: 1 skip out of 5 (exactly 20%) is releasable, 1 out of 4 (25%) is not. Use different failed and skipped counts when you assert the message.',
        "A failing stub: `const brokenNotifier = { async send() { throw new Error('down'); } };` then expect `{ release: false, failed: [...], notified: false }`. For an empty run use `await expect(releaseGate(...)).rejects.toThrow('has no results')`.",
      ],
      minTests: 6,
      app: releaseGate.app,
      mutants: releaseGate.mutants,
      starter: releaseGate.starter,
      solution: releaseGate.solution,
    },
  ],
};
