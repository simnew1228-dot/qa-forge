'use strict';
const { password, shipping, discount } = require('../shared');

module.exports = {
  id: 'python',
  title: 'Python for QA',
  logo: 'python',
  color: '#3776AB',
  langs: ['python'],
  blurb: 'Learn Python from zero and write pytest-style tests that actually catch bugs.',
  about: `Python is the most popular language for test automation, data checks and API testing.
In this track you first **implement** small functions against ready-made tests (so you learn the language),
then you switch sides and **write the tests yourself**. Your tests are graded by *mutation testing*:
QA Forge secretly injects bugs into the code and checks whether your tests notice.`,
  concepts: [
    { id: 'basics', title: 'Strings & functions', blurb: 'Variables, f-strings, return values.' },
    { id: 'conditions', title: 'Conditions & errors', blurb: 'if / elif, comparisons, raising exceptions.' },
    { id: 'collections', title: 'Lists & dicts', blurb: 'Loops, counting, dictionaries.' },
    { id: 'pytest', title: 'Assertions with pytest', blurb: 'assert, test functions, test naming.' },
    { id: 'test-design', title: 'Test design techniques', blurb: 'Boundaries, partitions, decision tables.' },
  ],
  exercises: [
    {
      id: 'hello-qa',
      title: 'Hello, Tester',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'basics',
      blurb: 'Your first function: build a greeting with an f-string.',
      instructions: `# Hello, Tester

Every QA journey starts with reading requirements carefully. Here is yours:

> Implement \`greet(name)\` so that it returns \`"Hello, <name>! Ready to break things?"\`.
> If the name is empty or only contains spaces, greet \`tester\` instead.

| Input | Output |
|---|---|
| \`"Alice"\` | \`"Hello, Alice! Ready to break things?"\` |
| \`""\` | \`"Hello, tester! Ready to break things?"\` |
| \`"   "\` | \`"Hello, tester! Ready to break things?"\` |

Open the **Tests** tab to see exactly what is checked, then press **Run tests**.

## What you practice
- defining a function with \`def\`
- f-strings: \`f"Hello, {name}"\`
- \`str.strip()\` removes surrounding spaces`,
      hints: [
        '`name.strip()` returns the name without leading/trailing spaces.',
        'An empty string is "falsy", so `name.strip() or "tester"` picks "tester" when the name is blank.',
      ],
      starter: {
        python: `def greet(name):
    # TODO: return "Hello, <name>! Ready to break things?"
    # If name is empty (or only spaces) use "tester" instead.
    pass
`,
      },
      tests: {
        python: `from solution import greet


def test_greets_by_name():
    assert greet("Alice") == "Hello, Alice! Ready to break things?"


def test_greets_another_name():
    assert greet("Bao") == "Hello, Bao! Ready to break things?"


def test_empty_name_greets_tester():
    assert greet("") == "Hello, tester! Ready to break things?"


def test_blank_name_greets_tester():
    assert greet("   ") == "Hello, tester! Ready to break things?"
`,
      },
      solution: {
        python: `def greet(name):
    who = name.strip() or "tester"
    return f"Hello, {who}! Ready to break things?"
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

Your team scores every bug from **0 to 10**. Implement \`classify(score)\`:

| Score | Severity |
|---|---|
| 9 – 10 | \`"critical"\` |
| 7 – below 9 | \`"major"\` |
| 4 – below 7 | \`"minor"\` |
| 0 – below 4 | \`"trivial"\` |
| below 0 or above 10 | raise \`ValueError\` |

Scores can be decimals, e.g. \`6.9\` is \`"minor"\` and \`7\` is \`"major"\`.

Notice how the tests check values **right at the edges** (3.9, 4, 6.9, 7 …).
That is *boundary value analysis*, and you will use it constantly as a tester.`,
      hints: [
        'Check the invalid range first: `if score < 0 or score > 10: raise ValueError("...")`.',
        'Then go from the highest band down: `if score >= 9: return "critical"` …',
      ],
      starter: {
        python: `def classify(score):
    # TODO: return "critical", "major", "minor" or "trivial"
    # and raise ValueError for scores outside 0..10
    pass
`,
      },
      tests: {
        python: `import pytest
from solution import classify


@pytest.mark.parametrize("score, expected", [
    (0, "trivial"), (3.9, "trivial"),
    (4, "minor"), (6.9, "minor"),
    (7, "major"), (8.9, "major"),
    (9, "critical"), (10, "critical"),
])
def test_severity_bands(score, expected):
    assert classify(score) == expected


def test_negative_score_is_invalid():
    with pytest.raises(ValueError):
        classify(-1)


def test_score_above_10_is_invalid():
    with pytest.raises(ValueError):
        classify(10.1)
`,
      },
      solution: {
        python: `def classify(score):
    if score < 0 or score > 10:
        raise ValueError("score must be between 0 and 10")
    if score >= 9:
        return "critical"
    if score >= 7:
        return "major"
    if score >= 4:
        return "minor"
    return "trivial"
`,
      },
    },
    {
      id: 'results-summary',
      title: 'Test Run Summary',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'collections',
      blurb: 'Count pass/fail/skip results and compute a pass rate.',
      instructions: `# Test Run Summary

A CI pipeline gives you a list of results such as \`["pass", "fail", "pass", "skip"]\`.
Implement \`summarize(results)\` returning a dictionary:

\`\`\`python
summarize(["pass", "fail", "pass", "skip"])
# {"pass": 2, "fail": 1, "skip": 1, "pass_rate": 66.7}
\`\`\`

Rules:
- \`pass_rate\` = passed / (passed + failed) × 100, **rounded to 1 decimal**. Skipped tests are ignored.
- If nothing passed or failed, \`pass_rate\` is \`0.0\`.
- Any value other than \`"pass"\`, \`"fail"\` or \`"skip"\` raises \`ValueError\`.`,
      hints: [
        'Start with `counts = {"pass": 0, "fail": 0, "skip": 0}` and loop over the results.',
        '`round(66.666, 1)` gives `66.7`.',
      ],
      starter: {
        python: `def summarize(results):
    # TODO: count "pass", "fail" and "skip" and compute pass_rate
    return {}
`,
      },
      tests: {
        python: `import pytest
from solution import summarize


def test_mixed_results():
    assert summarize(["pass", "fail", "pass", "skip"]) == {"pass": 2, "fail": 1, "skip": 1, "pass_rate": 66.7}


def test_all_passed():
    assert summarize(["pass", "pass"])["pass_rate"] == 100.0


def test_skips_are_ignored_in_pass_rate():
    assert summarize(["pass", "skip", "skip"])["pass_rate"] == 100.0


def test_empty_list():
    assert summarize([]) == {"pass": 0, "fail": 0, "skip": 0, "pass_rate": 0.0}


def test_only_skipped():
    assert summarize(["skip"])["pass_rate"] == 0.0


def test_unknown_result_is_rejected():
    with pytest.raises(ValueError):
        summarize(["pass", "flaky"])
`,
      },
      solution: {
        python: `def summarize(results):
    counts = {"pass": 0, "fail": 0, "skip": 0}
    for result in results:
        if result not in counts:
            raise ValueError(f"unknown result: {result}")
        counts[result] += 1
    executed = counts["pass"] + counts["fail"]
    rate = round(counts["pass"] / executed * 100, 1) if executed else 0.0
    return {**counts, "pass_rate": rate}
`,
      },
    },
    {
      id: 'first-assertions',
      title: 'Password Rules',
      kind: 'write-tests',
      difficulty: 'easy',
      concept: 'pytest',
      blurb: 'Switch sides: write the tests for a password validator.',
      instructions: `# Password Rules: now YOU write the tests

Until now the tests were given. From here on, **you are the tester**.

The function \`is_valid_password(password)\` in \`app.py\` (see the **Code under test** tab) follows these rules:

- 8 to 64 characters (both ends included)
- at least one digit
- at least one uppercase letter

Write pytest tests in \`test_app.py\`. QA Forge grades them in two steps:
1. All your tests must **pass** on the correct code.
2. Your tests must **fail** on 5 hidden buggy versions of the code (mutants).
   Each mutant you catch is a real bug your test suite would have prevented.

## Tips
- One behaviour per test, with a descriptive name: \`test_7_characters_is_too_short\`.
- Always test **both sides** of a boundary: 7 and 8, 64 and 65 characters.
- \`"a" * 62\` builds a string of 62 letters.`,
      hints: [
        'Valid at exactly 8 characters: `"Abcdefg1"`. Too short at 7: `"Abcdef1"`.',
        'Build long passwords with `"A1" + "a" * 62` (64 chars) and `"A1" + "a" * 63` (65 chars).',
      ],
      minTests: 3,
      app: { python: password.app.python },
      mutants: password.mutants,
      starter: { python: password.starter.python },
      solution: { python: password.solution.python },
    },
    {
      id: 'boundary-hunter',
      title: 'Boundary Hunter',
      kind: 'write-tests',
      difficulty: 'medium',
      concept: 'test-design',
      blurb: 'Equivalence partitions and boundary values for a shipping fee.',
      instructions: `# Boundary Hunter

\`shipping_fee(order_total)\` charges:

| Order total | Fee |
|---|---|
| negative | \`ValueError\` |
| 0 – 49.99 | 5.00 |
| 50.00 – 99.99 | 2.50 |
| 100.00 and more | 0.00 |

## Equivalence partitioning
Split the input into groups that should behave the same, and test **one value per group**.

## Boundary value analysis
Bugs love edges. Test the values **on and right next to** every boundary:
49.99 / 50 and 99.99 / 100.

## pytest.mark.parametrize
Run one test with many inputs:

\`\`\`python
@pytest.mark.parametrize("total, fee", [(10, 5.0), (75, 2.5)])
def test_fee(total, fee):
    assert shipping_fee(total) == fee
\`\`\``,
      hints: [
        'You need at least one value in every partition plus the boundary values 49.99, 50, 99.99 and 100.',
        'For the error case: `with pytest.raises(ValueError): shipping_fee(-1)`.',
      ],
      minTests: 4,
      app: { python: shipping.app.python },
      mutants: shipping.mutants,
      starter: { python: shipping.starter.python },
      solution: { python: shipping.solution.python },
    },
    {
      id: 'decision-table',
      title: 'Discount Decision Table',
      kind: 'write-tests',
      difficulty: 'hard',
      concept: 'test-design',
      blurb: 'Combine rules with a decision table and pytest.approx.',
      instructions: `# Discount Decision Table

When several conditions combine (member? coupon? order size?), testers use a **decision table**:
every row is one combination of conditions plus the expected result.

\`final_price(total, is_member, coupon=None)\` rules:
- coupon \`"SAVE10"\` takes **10 off** orders of **50 or more** (ignored below 50)
- any other non-empty coupon raises \`ValueError("unknown coupon")\`
- members get **5% off**, applied **after** the coupon
- the result is rounded to 2 decimals

Complete the decision table in the starter file, then turn each row into a test case.

## Comparing decimals
Money calculations produce floats like \`85.49999999\`. Use \`pytest.approx\`:

\`\`\`python
assert final_price(100, True, "SAVE10") == pytest.approx(85.5)
\`\`\``,
      hints: [
        '100 with member + SAVE10: (100 - 10) × 0.95 = 85.50.',
        'Exactly 50 with SAVE10 gives 40.00, but 49 with SAVE10 stays 49.00.',
      ],
      minTests: 5,
      app: { python: discount.app.python },
      mutants: discount.mutants,
      starter: { python: discount.starter.python },
      solution: { python: discount.solution.python },
    },
  ],
};
