'use strict';
const { password, shipping, discount } = require('../shared');

// ------------------------------------------------------------------ status normalizer (write-tests, python only)
const statusApp = `PASS_WORDS = ("pass", "passed", "ok")
FAIL_WORDS = ("fail", "failed", "error")
SKIP_WORDS = ("skip", "skipped")


def normalize_status(raw):
    """Turn a raw status from any test runner into "pass", "fail" or "skip".

    - spaces around the word are ignored and upper/lower case does not matter
    - "pass", "passed", "ok"     -> "pass"
    - "fail", "failed", "error"  -> "fail"
    - "skip", "skipped"          -> "skip"
    - any other word raises ValueError
    """
    word = raw.strip().lower()
    if word in PASS_WORDS:
        return "pass"
    if word in FAIL_WORDS:
        return "fail"
    if word in SKIP_WORDS:
        return "skip"
    raise ValueError(f"unknown status: {raw!r}")
`;

const statusMutants = [
  { title: 'Spaces around the word are not trimmed', hint: 'Runners often pad their output. Try a status like "  fail  ".',
    replace: [['raw.strip().lower()', 'raw.lower()']] },
  { title: 'Upper case is not recognised', hint: 'Many runners print "PASSED" or "FAIL" in capitals. Try one.',
    replace: [['raw.strip().lower()', 'raw.strip()']] },
  { title: '"ok" is not treated as a pass', hint: 'Every word in the docstring deserves a test. What does "ok" become?',
    replace: [['("pass", "passed", "ok")', '("pass", "passed")']] },
  { title: '"error" is counted as a skip', hint: 'An erroring test is a failure, not a skip. Check what "error" becomes.',
    replace: [['("fail", "failed", "error")', '("fail", "failed")'], ['("skip", "skipped")', '("skip", "skipped", "error")']] },
  { title: '"skipped" is not recognised', hint: 'Test the long form "skipped", not only "skip".',
    replace: [['("skip", "skipped")', '("skip",)']] },
  { title: 'Failures are reported as passes', hint: 'Check the exact result for "fail" or "failed".',
    replace: [['return "fail"', 'return "pass"']] },
  { title: 'Unknown statuses are silently skipped', hint: 'What must happen for an unknown word like "flaky"? Use pytest.raises.',
    replace: [['raise ValueError(f"unknown status: {raw!r}")', 'return "skip"']] },
];

// ------------------------------------------------------------------ shopping cart (write-tests, python only)
const cartApp = `class Cart:
    """A shopping cart.

    - add(sku, price, qty=1): qty must be 1 or more and price must be 0 or more,
      otherwise ValueError. Adding a sku that is already in the cart increases
      its quantity (the first price is kept).
    - remove(sku): removes the sku completely; KeyError if it is not in the cart.
    - count(): number of units in the cart (2 books + 1 pen = 3).
    - total(): sum of price * qty, rounded to 2 decimals.
    Every new Cart starts empty and never shares items with another cart.
    """

    def __init__(self):
        self.items = {}

    def add(self, sku, price, qty=1):
        if qty < 1:
            raise ValueError("qty must be at least 1")
        if price < 0:
            raise ValueError("price cannot be negative")
        if sku in self.items:
            self.items[sku]["qty"] += qty
        else:
            self.items[sku] = {"price": price, "qty": qty}

    def remove(self, sku):
        if sku not in self.items:
            raise KeyError(sku)
        del self.items[sku]

    def count(self):
        return sum(item["qty"] for item in self.items.values())

    def total(self):
        return round(sum(item["price"] * item["qty"] for item in self.items.values()), 2)
`;

const cartMutants = [
  { title: 'All carts share the same items', hint: 'Create two carts in one test: does adding to the first one change the second?',
    replace: [['class Cart:', '_SHARED_ITEMS = {}\n\n\nclass Cart:'], ['self.items = {}', 'self.items = _SHARED_ITEMS']] },
  { title: 'Total ignores the quantity', hint: 'Add an item with qty=2 and check the exact total.',
    replace: [['item["price"] * item["qty"]', 'item["price"]']] },
  { title: 'Adding the same sku again replaces the quantity', hint: 'Add the same sku twice and check count() afterwards.',
    replace: [['self.items[sku]["qty"] += qty', 'self.items[sku]["qty"] = qty']] },
  { title: 'Quantity 0 is accepted', hint: 'qty=0 must raise ValueError. Test the boundary just below the minimum.',
    replace: [['qty < 1', 'qty < 0']] },
  { title: 'Free items (price 0) are rejected', hint: 'A price of exactly 0 is allowed. Test the boundary itself.',
    replace: [['price < 0', 'price <= 0']] },
  { title: 'Negative prices are accepted', hint: 'What must happen when you add an item with price -0.01?',
    replace: [['        if price < 0:\n            raise ValueError("price cannot be negative")\n', '']] },
  { title: 'count() returns the number of different products', hint: 'Put 2 units of one product in the cart: count() must be 2, not 1.',
    replace: [['sum(item["qty"] for item in self.items.values())', 'len(self.items)']] },
  { title: 'Removing an unknown sku is silently ignored', hint: 'Removing something that is not in the cart must raise KeyError.',
    replace: [['raise KeyError(sku)', 'return']] },
];

// ------------------------------------------------------------------ pagination (write-tests, python only)
const pageApp = `def paginate(items, page=1, per_page=10):
    """Return one page of results, like a REST API does.

    - page starts at 1; per_page must be between 1 and 100 (both included);
      anything else raises ValueError
    - a page after the last one returns an empty "items" list (not an error)
    - the result is a dict:
        "items":       the items on this page
        "page":        the page number that was asked for
        "per_page":    the page size
        "total":       the number of items in the whole list
        "total_pages": how many pages are needed (0 when there are no items)
        "has_next":    True if a later page exists
    """
    if page < 1:
        raise ValueError("page must be 1 or more")
    if per_page < 1 or per_page > 100:
        raise ValueError("per_page must be between 1 and 100")
    total = len(items)
    total_pages = (total + per_page - 1) // per_page
    start = (page - 1) * per_page
    return {
        "items": items[start:start + per_page],
        "page": page,
        "per_page": per_page,
        "total": total,
        "total_pages": total_pages,
        "has_next": page < total_pages,
    }
`;

const pageMutants = [
  { title: 'Page 1 skips the first items', hint: 'Check exactly which items come back on page 1.',
    replace: [['start = (page - 1) * per_page', 'start = page * per_page']] },
  { title: 'Every page is one item short', hint: 'Compare the whole "items" list of a full page, not just its first element.',
    replace: [['items[start:start + per_page]', 'items[start:start + per_page - 1]']] },
  { title: 'The last, partly filled page is not counted', hint: '25 items with 10 per page need 3 pages. Check total_pages.',
    replace: [['(total + per_page - 1) // per_page', 'total // per_page']] },
  { title: 'An exact multiple gets an extra empty page', hint: 'How many pages do 20 items need with 10 per page? And 0 items?',
    replace: [['(total + per_page - 1) // per_page', 'total // per_page + 1']] },
  { title: 'has_next is True on the last page', hint: 'Ask for the very last page and check has_next.',
    replace: [['"has_next": page < total_pages', '"has_next": page <= total_pages']] },
  { title: 'Page 0 is accepted', hint: 'Pages start at 1. What must happen for page=0?',
    replace: [['if page < 1:', 'if page < 0:']] },
  { title: 'per_page 0 crashes instead of being rejected', hint: 'per_page=0 must raise ValueError (not some other error).',
    replace: [['per_page < 1 or', 'per_page < 0 or']] },
  { title: 'per_page 100 is rejected', hint: '100 is the largest allowed page size. Test the boundary itself.',
    replace: [['per_page > 100', 'per_page >= 100']] },
  { title: 'per_page above 100 is accepted', hint: 'Test just above the maximum: per_page=101.',
    replace: [['per_page > 100', 'per_page > 1000']] },
  { title: 'Default page size is 20 instead of 10', hint: 'Call paginate(items) without page or per_page and check the result.',
    replace: [['page=1, per_page=10)', 'page=1, per_page=20)']] },
];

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
QA Forge secretly injects bugs into the code and checks whether your tests notice.

**Beginner** exercises assume you have never programmed. **Intermediate** ones are everyday QA scripting:
parsing results, validating data and your first pytest tests. **Advanced** ones are real test engineering:
boundary values, decision tables, fixtures, API payload validation and mutation-proof test suites.`,
  concepts: [
    { id: 'first-steps', title: 'Functions & return', blurb: 'def, return, your very first function.' },
    { id: 'basics', title: 'Strings & variables', blurb: 'Parameters, variables, f-strings.' },
    { id: 'numbers', title: 'Numbers & arithmetic', blurb: 'int, float, + - * / and percentages.' },
    { id: 'conditions', title: 'Conditions', blurb: 'if / elif / else, comparisons, boundaries.' },
    { id: 'collections', title: 'Lists & dicts', blurb: 'Loops, counting, dictionaries, raising errors.' },
    { id: 'parsing', title: 'Parsing text', blurb: 'split, strip, lines and type conversion.' },
    { id: 'validation', title: 'Data validation', blurb: 'dict.get, try / except, checking API payloads.' },
    { id: 'pytest', title: 'Assertions with pytest', blurb: 'assert, test functions, pytest.raises.' },
    { id: 'test-design', title: 'Test design techniques', blurb: 'Boundaries, partitions, decision tables.' },
    { id: 'fixtures', title: 'Fixtures & isolation', blurb: 'pytest fixtures, fresh state for every test.' },
    { id: 'mutation', title: 'Mutation-proof suites', blurb: 'Test suites strong enough to catch every injected bug.' },
  ],
  exercises: [
    // =============================================================== BEGINNER
    {
      id: 'first-return',
      title: 'Your First Function',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'first-steps',
      blurb: 'The gentlest start: make a function give back one word.',
      instructions: `# Your First Function

Welcome! You do **not** need any programming experience for this exercise. You will change one word.

## What is a function?
A **function** is a small named machine: you call it, it does its work, and it gives back an answer.
In Python a function looks like this:

\`\`\`python
def app_status():
    return "OK"
\`\`\`

- \`def\` means "define a function". \`app_status\` is its name, and the \`()\` and \`:\` are always needed.
- The line below is **indented** by 4 spaces. Indented lines belong to the function.
- \`return\` gives the answer back to whoever called the function.
- \`"OK"\` is a **string**: a piece of text written between quotes.

## Your task
Right now \`app_status()\` returns \`None\`, which is Python's word for "nothing".
Change it so that it returns the text \`"OK"\`.

| You call | You get back |
|---|---|
| \`app_status()\` | \`"OK"\` |

## Step by step
1. In the editor, find the line \`return None\`.
2. Replace \`None\` with \`"OK"\` (with the quotes, capital O, capital K).
3. Press **Run tests**.

## How is it checked?
Open the **Tests** tab. You will see \`assert app_status() == "OK"\`.
\`assert\` means "this must be true, otherwise the test fails", and \`==\` means "is equal to".
Later in this track you will write lines like that yourself.`,
      hints: [
        'Text in Python always goes between quotes: `"OK"`. Without quotes Python thinks OK is the name of something.',
        'Upper and lower case matter: `"ok"` is not the same as `"OK"`.',
        'The finished line is `    return "OK"` (4 spaces, the word return, one space, then "OK" with its quotes).',
      ],
      starter: {
        python: `def app_status():
    # TODO: replace None below with the text "OK" (keep the quotes).
    return None
`,
      },
      tests: {
        python: `from solution import app_status


def test_returns_ok():
    assert app_status() == "OK"


def test_returns_text():
    assert isinstance(app_status(), str)
`,
      },
      solution: {
        python: `def app_status():
    return "OK"
`,
      },
    },
    {
      id: 'hello-qa',
      title: 'Hello, Tester',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'basics',
      blurb: 'Give your function an input and build a greeting with an f-string.',
      instructions: `# Hello, Tester

Your last function always returned the same text. This one receives an **input**.

## Parameters
\`\`\`python
def greet(name):
\`\`\`
\`name\` is a **parameter**: a box that holds whatever value the caller passes in.
When someone calls \`greet("Alice")\`, the box \`name\` holds \`"Alice"\`.

## Variables
A **variable** is a name for a value. You create one with \`=\`:
\`\`\`python
message = "Hi there"
return message
\`\`\`

## f-strings: putting a value inside text
Write the letter \`f\` right before the opening quote, and put the variable in curly braces:
\`\`\`python
city = "Paris"
text = f"I live in {city}."   # text is now "I live in Paris."
\`\`\`

## Your task
Make \`greet(name)\` return \`"Hello, <name>! Ready to break things?"\`.

| You call | You get back |
|---|---|
| \`greet("Alice")\` | \`"Hello, Alice! Ready to break things?"\` |
| \`greet("Bao")\` | \`"Hello, Bao! Ready to break things?"\` |
| \`greet("QA Team")\` | \`"Hello, QA Team! Ready to break things?"\` |

Watch the details: a comma after Hello, single spaces, an exclamation mark after the name and a question mark at the end.
Testers notice tiny differences, and so do the tests.`,
      hints: [
        'Start the text with the letter f: `f"Hello, ..."`.',
        'Put `{name}` exactly where the name should appear inside the text.',
        'Replace the empty text so the line reads: `message = f"Hello, {name}! Ready to break things?"`',
      ],
      starter: {
        python: `def greet(name):
    # name holds the text the caller passed in, for example "Alice".
    # TODO: replace "" with an f-string: "Hello, <name>! Ready to break things?"
    message = ""
    return message
`,
      },
      tests: {
        python: `from solution import greet


def test_greets_by_name():
    assert greet("Alice") == "Hello, Alice! Ready to break things?"


def test_greets_another_name():
    assert greet("Bao") == "Hello, Bao! Ready to break things?"


def test_name_with_a_space():
    assert greet("QA Team") == "Hello, QA Team! Ready to break things?"
`,
      },
      solution: {
        python: `def greet(name):
    message = f"Hello, {name}! Ready to break things?"
    return message
`,
      },
    },
    {
      id: 'pass-percentage',
      title: 'Test Run Math',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'numbers',
      blurb: 'Use arithmetic to turn passed and total tests into a percentage.',
      instructions: `# Test Run Math

Every test report shows a pass percentage. Time to calculate one.

## Numbers in Python
Numbers are written without quotes: \`5\`, \`10\`, \`0.42\`.
Whole numbers are called **int**, numbers with a decimal point are called **float**.

| Operator | Meaning | Example | Result |
|---|---|---|---|
| \`+\` | add | \`3 + 4\` | \`7\` |
| \`-\` | subtract | \`10 - 3\` | \`7\` |
| \`*\` | multiply | \`6 * 2\` | \`12\` |
| \`/\` | divide | \`3 / 4\` | \`0.75\` |

\`/\` always gives a float, even for \`10 / 5\` (which is \`2.0\`).

## Your task
\`pass_percentage(passed, total)\` receives how many tests **passed** and how many tests **ran in total**.
Return the percentage of passed tests: passed divided by total, times 100.

| You call | You get back |
|---|---|
| \`pass_percentage(5, 10)\` | \`50.0\` |
| \`pass_percentage(3, 4)\` | \`75.0\` |
| \`pass_percentage(1, 8)\` | \`12.5\` |
| \`pass_percentage(10, 10)\` | \`100.0\` |
| \`pass_percentage(0, 8)\` | \`0.0\` |

In this exercise \`total\` is never 0 (dividing by zero is an error, and you will handle that later).`,
      hints: [
        '`/` divides and `*` multiplies. You can use the parameters `passed` and `total` like numbers.',
        'Python calculates from left to right here: `passed / total * 100` first divides, then multiplies.',
        'Replace the 0 so the line reads: `result = passed / total * 100`',
      ],
      starter: {
        python: `def pass_percentage(passed, total):
    # passed = how many tests passed, total = how many tests ran.
    # TODO: replace 0 with the calculation: passed divided by total, times 100.
    result = 0
    return result
`,
      },
      tests: {
        python: `from solution import pass_percentage


def test_half_passed():
    assert pass_percentage(5, 10) == 50.0


def test_three_of_four_passed():
    assert pass_percentage(3, 4) == 75.0


def test_one_of_eight_passed():
    assert pass_percentage(1, 8) == 12.5


def test_all_passed():
    assert pass_percentage(10, 10) == 100.0


def test_none_passed():
    assert pass_percentage(0, 8) == 0.0
`,
      },
      solution: {
        python: `def pass_percentage(passed, total):
    result = passed / total * 100
    return result
`,
      },
    },
    {
      id: 'bug-severity',
      title: 'Bug Severity',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'conditions',
      blurb: 'Use if / elif / else to turn a 0-10 impact score into a severity label.',
      instructions: `# Bug Severity

Your team scores every bug from **0 to 10**. Implement \`classify(score)\` so that it returns a label.

| Score | Severity |
|---|---|
| 9 or more | \`"critical"\` |
| 7 up to (not including) 9 | \`"major"\` |
| 4 up to (not including) 7 | \`"minor"\` |
| below 4 | \`"trivial"\` |

Scores can be decimals: \`6.9\` is \`"minor"\` but \`7\` is \`"major"\`.

## Making decisions with if / elif / else
\`\`\`python
if temperature >= 30:
    return "hot"
elif temperature >= 15:
    return "mild"
else:
    return "cold"
\`\`\`
Python checks the conditions **from top to bottom** and runs the first one that is true.
That is why you start with the highest band: a score of 9.5 is also \`>= 7\`, but it should be \`"critical"\`.

| Comparison | Means |
|---|---|
| \`a >= b\` | a is greater than or equal to b |
| \`a > b\` | a is greater than b |
| \`a < b\` | a is less than b |

## Why the tests look like this
Open the **Tests** tab. The tests check values **right at the edges** (3.9 and 4, 6.9 and 7, 8.9 and 9).
That is called *boundary value analysis*, and you will use it constantly as a tester:
bugs love to hide where one rule ends and the next begins.
(Each row in the \`parametrize\` list runs as its own small test.)`,
      hints: [
        'The first rule is already written for you. Copy its shape for the next ones, but use `elif` instead of `if`.',
        'Use `>=` ("greater than or equal") so that exactly 7 counts as "major" and exactly 4 counts as "minor".',
        'The missing lines are: `elif score >= 7:` / `return "major"`, then `elif score >= 4:` / `return "minor"`, then `else:` / `return "trivial"` (each return indented under its line).',
      ],
      starter: {
        python: `def classify(score):
    # Rule 1 is done for you:
    if score >= 9:
        return "critical"
    # TODO: rule 2: elif score is 7 or more, return "major"
    # TODO: rule 3: elif score is 4 or more, return "minor"
    # TODO: rule 4: else (everything lower), return "trivial"
    return "TODO"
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
`,
      },
      solution: {
        python: `def classify(score):
    if score >= 9:
        return "critical"
    elif score >= 7:
        return "major"
    elif score >= 4:
        return "minor"
    else:
        return "trivial"
`,
      },
    },
    {
      id: 'count-failures',
      title: 'Counting Failures',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'collections',
      blurb: 'Loop over a list of test results and count the failures.',
      instructions: `# Counting Failures

A test run produces one result per test. Python stores them in a **list**:

\`\`\`python
results = ["pass", "fail", "pass", "skip"]
\`\`\`

A list is written with square brackets, and its items are separated by commas.
\`[]\` is an empty list.

## Looping over a list
A \`for\` loop runs the indented block **once for every item**, and puts the current item in a variable:

\`\`\`python
for result in results:
    print(result)     # prints pass, then fail, then pass, then skip
\`\`\`

## Counting
To count something, start a counter at 0 and add 1 every time you see what you are looking for:

\`\`\`python
count = 0
count = count + 1    # count is now 1  (short form: count += 1)
\`\`\`

## Your task
Implement \`count_failures(results)\`: return how many items in the list are exactly \`"fail"\`.

| You call | You get back |
|---|---|
| \`count_failures(["pass", "fail", "pass"])\` | \`1\` |
| \`count_failures(["fail", "fail", "skip"])\` | \`2\` |
| \`count_failures(["pass", "skip"])\` | \`0\` |
| \`count_failures([])\` | \`0\` |

The loop and the counter are already in the starter code. You only need to fill in the inside of the loop.
(\`pass\` on its own line is a placeholder that does nothing. Replace it.)`,
      hints: [
        'Inside the loop, use an if from the previous exercise: `if result == "fail":` (`==` compares, a single `=` stores).',
        'Under that if, indent once more and add 1 to the counter: `count = count + 1`.',
        'The inside of the loop should be exactly two lines: `if result == "fail":` and, indented below it, `count = count + 1`.',
      ],
      starter: {
        python: `def count_failures(results):
    count = 0
    for result in results:
        # This block runs once for every item in the list.
        # TODO: if result is "fail", add 1 to count. Replace the word pass below.
        pass
    return count
`,
      },
      tests: {
        python: `from solution import count_failures


def test_one_failure():
    assert count_failures(["pass", "fail", "pass"]) == 1


def test_two_failures():
    assert count_failures(["fail", "fail", "skip"]) == 2


def test_no_failures():
    assert count_failures(["pass", "skip"]) == 0


def test_empty_list():
    assert count_failures([]) == 0


def test_only_failures():
    assert count_failures(["fail"] * 5) == 5
`,
      },
      solution: {
        python: `def count_failures(results):
    count = 0
    for result in results:
        if result == "fail":
            count = count + 1
    return count
`,
      },
    },

    // =============================================================== INTERMEDIATE
    {
      id: 'parse-log-line',
      title: 'Parse a Test Log',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'parsing',
      blurb: 'Split raw test-runner output into dictionaries with name, status and seconds.',
      instructions: `# Parse a Test Log

Test runners print their results as plain text. Before you can analyse a run, you have to **parse** it:

\`\`\`
# nightly run
PASS test_login 0.42
FAIL test_checkout 1.3

SKIP test_export 0
\`\`\`

## Part 1: \`parse_line(line)\`
Turn one line into a **dictionary** with the keys \`"name"\`, \`"status"\` and \`"seconds"\`:

| Line | Result |
|---|---|
| \`"PASS test_login 0.42"\` | \`{"name": "test_login", "status": "pass", "seconds": 0.42}\` |
| \`"  skip   test_export   0  "\` | \`{"name": "test_export", "status": "skip", "seconds": 0.0}\` |
| \`""\` or \`"   "\` | \`None\` |
| \`"# nightly run"\` | \`None\` |

Rules:
- the status is always returned in **lower case**
- \`seconds\` is a **float**, not text (\`"0.42"\` and \`0.42\` are different things!)
- extra spaces around and between the parts are ignored
- blank lines and comment lines (starting with \`#\`) return \`None\`

## Part 2: \`parse_log(text)\`
Parse a whole log (several lines in one string) and return a **list** of the dictionaries,
skipping every line for which \`parse_line\` returned \`None\`.

## Useful tools
| Code | Result |
|---|---|
| \`"  a b  ".strip()\` | \`"a b"\` |
| \`"PASS  test_a 1".split()\` | \`["PASS", "test_a", "1"]\` |
| \`"PASS".lower()\` | \`"pass"\` |
| \`float("0.42")\` | \`0.42\` |
| \`"a\\nb".splitlines()\` | \`["a", "b"]\` |
| \`"# x".startswith("#")\` | \`True\` |`,
      hints: [
        'Clean the line first: `line = line.strip()`. Then `if line == "" or line.startswith("#"): return None`.',
        '`status, name, seconds = line.split()` splits the line and puts the three parts into three variables at once.',
        'Return `{"name": name, "status": status.lower(), "seconds": float(seconds)}`. In parse_log: start with `rows = []`, loop over `text.splitlines()`, and `rows.append(row)` whenever `row is not None`.',
      ],
      starter: {
        python: `def parse_line(line):
    # TODO 1: return None for blank lines and lines starting with "#"
    # TODO 2: split the line into status, name and seconds
    # TODO 3: return {"name": ..., "status": ..., "seconds": ...}
    return None


def parse_log(text):
    # TODO: call parse_line for every line of text and keep the results that are not None
    return []
`,
      },
      tests: {
        python: `from solution import parse_line, parse_log


def test_parses_a_passing_test():
    assert parse_line("PASS test_login 0.42") == {"name": "test_login", "status": "pass", "seconds": 0.42}


def test_parses_a_failing_test():
    assert parse_line("FAIL test_checkout 1.3") == {"name": "test_checkout", "status": "fail", "seconds": 1.3}


def test_extra_spaces_are_ignored():
    assert parse_line("  skip   test_export   0  ") == {"name": "test_export", "status": "skip", "seconds": 0.0}


def test_seconds_is_a_float():
    assert isinstance(parse_line("PASS test_a 2")["seconds"], float)


def test_blank_lines_are_ignored():
    assert parse_line("") is None
    assert parse_line("   ") is None


def test_comment_lines_are_ignored():
    assert parse_line("# smoke suite") is None
    assert parse_line("   # indented comment") is None


def test_parse_log_reads_every_result_line():
    log = "# nightly run\\nPASS test_login 0.42\\n\\nFAIL test_cart 1.5\\n"
    assert parse_log(log) == [
        {"name": "test_login", "status": "pass", "seconds": 0.42},
        {"name": "test_cart", "status": "fail", "seconds": 1.5},
    ]


def test_parse_log_of_empty_text():
    assert parse_log("") == []
`,
      },
      solution: {
        python: `def parse_line(line):
    line = line.strip()
    if line == "" or line.startswith("#"):
        return None
    status, name, seconds = line.split()
    return {"name": name, "status": status.lower(), "seconds": float(seconds)}


def parse_log(text):
    rows = []
    for line in text.splitlines():
        row = parse_line(line)
        if row is not None:
            rows.append(row)
    return rows
`,
      },
    },
    {
      id: 'results-summary',
      title: 'Test Run Summary',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'collections',
      blurb: 'Count pass/fail/skip in a dictionary, compute a pass rate and reject bad data.',
      instructions: `# Test Run Summary

You can parse a log now; next, summarise it. A CI pipeline gives you a list of results such as
\`["pass", "fail", "pass", "skip"]\`. Implement \`summarize(results)\` returning a dictionary:

\`\`\`python
summarize(["pass", "fail", "pass", "skip"])
# {"pass": 2, "fail": 1, "skip": 1, "pass_rate": 66.7}
\`\`\`

Rules:
- \`pass_rate\` = passed / (passed + failed) × 100, **rounded to 1 decimal**. Skipped tests are ignored.
- If nothing passed or failed, \`pass_rate\` is \`0.0\` (never divide by zero!).
- Any value other than \`"pass"\`, \`"fail"\` or \`"skip"\` raises \`ValueError\`.

| Input | Output |
|---|---|
| \`["pass", "pass"]\` | \`{"pass": 2, "fail": 0, "skip": 0, "pass_rate": 100.0}\` |
| \`["pass", "skip", "skip"]\` | \`{"pass": 1, "fail": 0, "skip": 2, "pass_rate": 100.0}\` |
| \`[]\` | \`{"pass": 0, "fail": 0, "skip": 0, "pass_rate": 0.0}\` |
| \`["pass", "flaky"]\` | raises \`ValueError\` |

## Dictionaries as counters
\`\`\`python
counts = {"pass": 0, "fail": 0}
counts["pass"] += 1          # {"pass": 1, "fail": 0}
"skip" in counts             # False: checks the keys
\`\`\`

## Raising an error
When the input is wrong, a function should refuse **loudly** instead of returning a wrong answer:
\`\`\`python
raise ValueError(f"unknown result: {result}")
\`\`\`
In the **Tests** tab, \`with pytest.raises(ValueError):\` checks exactly that: the test passes only if the code inside raises a \`ValueError\`.`,
      hints: [
        'Start with `counts = {"pass": 0, "fail": 0, "skip": 0}` and loop over the results. `if result not in counts:` catches unknown values.',
        '`round(66.666, 1)` gives `66.7`. Compute `executed = counts["pass"] + counts["fail"]` and only divide when it is not 0.',
        'At the end: `rate = round(counts["pass"] / executed * 100, 1) if executed else 0.0`, then return `{"pass": counts["pass"], "fail": counts["fail"], "skip": counts["skip"], "pass_rate": rate}`.',
      ],
      starter: {
        python: `def summarize(results):
    counts = {"pass": 0, "fail": 0, "skip": 0}
    # TODO 1: loop over results; raise ValueError for unknown values, otherwise count them
    # TODO 2: compute pass_rate (passed / (passed + failed) * 100, rounded to 1 decimal, 0.0 if nothing ran)
    # TODO 3: return the counts plus "pass_rate"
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
      id: 'validate-user',
      title: 'Validate a Sign-up',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'validation',
      blurb: 'Check a sign-up record field by field and collect every error message.',
      instructions: `# Validate a Sign-up

A sign-up API receives data like this:

\`\`\`python
{"name": "Ana", "email": "ana@example.com", "age": "29"}
\`\`\`

Implement \`validate_user(user)\`. It returns a **list of error messages**; an empty list means the data is valid.
Check the fields **in this order** and add at most one message per field:

| Field | Problem | Message |
|---|---|---|
| name | missing, \`None\` or only spaces | \`"name is required"\` |
| email | missing, or not exactly one \`@\` with text on both sides | \`"email is invalid"\` |
| age | missing | \`"age is required"\` |
| age | not a whole number (\`29\` and \`"29"\` are fine, \`"abc"\` and \`None\` are not) | \`"age must be a number"\` |
| age | below 18 | \`"age must be at least 18"\` |

| Input | Output |
|---|---|
| \`{"name": "Ana", "email": "ana@example.com", "age": 29}\` | \`[]\` |
| \`{"name": "  ", "email": "ana@example.com", "age": 29}\` | \`["name is required"]\` |
| \`{"name": "Ana", "email": "ana@", "age": "17"}\` | \`["email is invalid", "age must be at least 18"]\` |
| \`{}\` | \`["name is required", "email is invalid", "age is required"]\` |

## Reading a key that may be missing
\`user["name"]\` crashes with \`KeyError\` when the key is missing. \`user.get("name")\` returns \`None\` instead.

## Catching an error with try / except
\`int("29")\` is \`29\`, but \`int("abc")\` raises \`ValueError\` and \`int(None)\` raises \`TypeError\`.
You can **catch** those errors instead of crashing:
\`\`\`python
try:
    age = int(value)
except (ValueError, TypeError):
    errors.append("age must be a number")
\`\`\``,
      hints: [
        'Name: `name = user.get("name") or ""` turns a missing or None name into "". Then `if name.strip() == "": errors.append("name is required")`.',
        'Email: `parts = (user.get("email") or "").split("@")` gives exactly 2 parts for one @. It is invalid when `len(parts) != 2 or parts[0] == "" or parts[1] == ""`.',
        'Age: `if "age" not in user:` add "age is required"; `else:` try `age = int(user["age"])`, `except (ValueError, TypeError):` add "age must be a number", and `else:` (runs only when no error happened) check `if age < 18:`.',
      ],
      starter: {
        python: `def validate_user(user):
    errors = []
    # TODO 1: name must be present and not blank -> "name is required"
    # TODO 2: email needs exactly one "@" with text on both sides -> "email is invalid"
    # TODO 3: age missing -> "age is required"
    #         age not a whole number -> "age must be a number"   (use try / except)
    #         age below 18 -> "age must be at least 18"
    return errors
`,
      },
      tests: {
        python: `from solution import validate_user

VALID = {"name": "Ana", "email": "ana@example.com", "age": 29}


def user_with(**changes):
    user = dict(VALID)
    user.update(changes)
    return user


def user_without(key):
    user = dict(VALID)
    del user[key]
    return user


def test_valid_user_has_no_errors():
    assert validate_user(VALID) == []


def test_age_as_text_is_accepted():
    assert validate_user(user_with(age="29")) == []


def test_missing_name():
    assert validate_user(user_without("name")) == ["name is required"]


def test_blank_name():
    assert validate_user(user_with(name="   ")) == ["name is required"]


def test_none_name():
    assert validate_user(user_with(name=None)) == ["name is required"]


def test_email_without_at():
    assert validate_user(user_with(email="ana.example.com")) == ["email is invalid"]


def test_email_without_local_part():
    assert validate_user(user_with(email="@example.com")) == ["email is invalid"]


def test_email_without_domain():
    assert validate_user(user_with(email="ana@")) == ["email is invalid"]


def test_email_with_two_ats():
    assert validate_user(user_with(email="ana@@example.com")) == ["email is invalid"]


def test_missing_email():
    assert validate_user(user_without("email")) == ["email is invalid"]


def test_age_17_is_too_young():
    assert validate_user(user_with(age=17)) == ["age must be at least 18"]


def test_age_18_is_allowed():
    assert validate_user(user_with(age=18)) == []


def test_age_that_is_not_a_number():
    assert validate_user(user_with(age="abc")) == ["age must be a number"]


def test_age_none():
    assert validate_user(user_with(age=None)) == ["age must be a number"]


def test_missing_age():
    assert validate_user(user_without("age")) == ["age is required"]


def test_all_errors_in_order():
    assert validate_user({}) == ["name is required", "email is invalid", "age is required"]


def test_two_errors_in_order():
    assert validate_user(user_with(email="ana@", age="17")) == ["email is invalid", "age must be at least 18"]
`,
      },
      solution: {
        python: `def validate_user(user):
    errors = []

    name = user.get("name") or ""
    if name.strip() == "":
        errors.append("name is required")

    parts = (user.get("email") or "").split("@")
    if len(parts) != 2 or parts[0] == "" or parts[1] == "":
        errors.append("email is invalid")

    if "age" not in user:
        errors.append("age is required")
    else:
        try:
            age = int(user["age"])
        except (ValueError, TypeError):
            errors.append("age must be a number")
        else:
            if age < 18:
                errors.append("age must be at least 18")

    return errors
`,
      },
    },
    {
      id: 'first-assertions',
      title: 'Password Rules',
      kind: 'write-tests',
      difficulty: 'medium',
      concept: 'pytest',
      blurb: 'Switch sides: write your first pytest tests for a password validator.',
      instructions: `# Password Rules: now YOU write the tests

Until now the tests were given. From here on, **you are the tester**.

The function \`is_valid_password(password)\` in \`app.py\` (see the **Code under test** tab) follows these rules:

- 8 to 64 characters (both ends included)
- at least one digit
- at least one uppercase letter

## What a pytest test looks like
\`\`\`python
from app import is_valid_password


def test_a_strong_password_is_valid():
    assert is_valid_password("Secret123") is True
\`\`\`
- the function name **must start with** \`test_\`, otherwise it is not run
- \`assert\` states what must be true; if it is not, the test fails
- for \`True\` / \`False\` results, compare with \`is True\` / \`is False\`

## How you are graded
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
        'Also add `assert is_valid_password("NoDigitsHere") is False` and `assert is_valid_password("lowercase123") is False`, each in its own test.',
      ],
      minTests: 3,
      app: { python: password.app.python },
      mutants: password.mutants,
      starter: { python: password.starter.python },
      solution: { python: password.solution.python },
    },
    {
      id: 'status-normalizer',
      title: 'Status Normalizer',
      kind: 'write-tests',
      difficulty: 'medium',
      concept: 'pytest',
      blurb: 'Test every alias of a status mapper and prove that bad input raises an error.',
      instructions: `# Status Normalizer

Different tools report results differently: \`PASSED\`, \`ok\`, \`  fail \`, \`error\`, \`skipped\`...
\`normalize_status(raw)\` in \`app.py\` maps all of them onto \`"pass"\`, \`"fail"\` or \`"skip"\`:

| Raw value (any case, spaces allowed) | Result |
|---|---|
| \`pass\`, \`passed\`, \`ok\` | \`"pass"\` |
| \`fail\`, \`failed\`, \`error\` | \`"fail"\` |
| \`skip\`, \`skipped\` | \`"skip"\` |
| anything else | raises \`ValueError\` |

Write tests in \`test_app.py\` that would catch **7 hidden bugs**.

## Testing that an error is raised
A requirement like "anything else raises ValueError" needs a test too. Use \`pytest.raises\`:
\`\`\`python
import pytest


def test_unknown_status_is_rejected():
    with pytest.raises(ValueError):
        normalize_status("flaky")
\`\`\`
The test **passes** only if the indented code raises \`ValueError\`, and **fails** if it returns normally.

## Think like a tester
- Every row of the requirement is a promise. Every promise needs at least one test.
- Real data is messy: test upper case (\`"PASSED"\`) and padding (\`"  fail  "\`) as well.`,
      hints: [
        'Write one small test per alias: "ok", "error", "skipped", "fail" ... each with the exact expected result.',
        'Add `assert normalize_status("PASSED") == "pass"` and `assert normalize_status("  fail  ") == "fail"` for case and spaces.',
        'Finish with the error case: `with pytest.raises(ValueError): normalize_status("flaky")` (the call indented under the with line).',
      ],
      minTests: 4,
      app: { python: statusApp },
      mutants: statusMutants,
      starter: {
        python: `import pytest
from app import normalize_status


def test_passed_means_pass():
    assert normalize_status("passed") == "pass"


# TODO: add tests for:
#  - every other word in the table ("ok", "fail", "failed", "error", "skip", "skipped")
#  - upper case ("PASSED") and spaces around the word ("  fail  ")
#  - an unknown word, which must raise ValueError:
#        with pytest.raises(ValueError):
#            normalize_status("flaky")
`,
      },
      solution: {
        python: `import pytest
from app import normalize_status


def test_passed_means_pass():
    assert normalize_status("passed") == "pass"


def test_ok_means_pass():
    assert normalize_status("ok") == "pass"


def test_fail_means_fail():
    assert normalize_status("fail") == "fail"


def test_error_means_fail():
    assert normalize_status("error") == "fail"


def test_skipped_means_skip():
    assert normalize_status("skipped") == "skip"


def test_upper_case_is_accepted():
    assert normalize_status("PASSED") == "pass"


def test_spaces_are_ignored():
    assert normalize_status("  fail  ") == "fail"


def test_unknown_status_is_rejected():
    with pytest.raises(ValueError):
        normalize_status("flaky")
`,
      },
    },

    // =============================================================== ADVANCED
    {
      id: 'boundary-hunter',
      title: 'Boundary Hunter',
      kind: 'write-tests',
      difficulty: 'hard',
      concept: 'test-design',
      blurb: 'Equivalence partitions, boundary values and pytest.mark.parametrize for a shipping fee.',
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
Writing one test per value gets repetitive. \`parametrize\` runs one test with many inputs,
and every row shows up as its own test case:

\`\`\`python
@pytest.mark.parametrize("total, fee", [(10, 5.0), (75, 2.5)])
def test_fee(total, fee):
    assert shipping_fee(total) == fee
\`\`\``,
      hints: [
        'You need at least one value in every partition plus the boundary values 49.99, 50, 99.99 and 100.',
        'For the error case: `with pytest.raises(ValueError): shipping_fee(-1)`.',
        'A parametrize list like `[(0, 5.0), (49.99, 5.0), (50, 2.5), (99.99, 2.5), (100, 0.0), (250, 0.0)]` plus the error test covers everything.',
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

Complete the decision table in the starter file, then turn each row into a test case
(a \`parametrize\` list maps one-to-one onto the table).

## Comparing decimals
Money calculations produce floats like \`85.49999999\`. Use \`pytest.approx\`:

\`\`\`python
assert final_price(100, True, "SAVE10") == pytest.approx(85.5)
\`\`\``,
      hints: [
        '100 with member + SAVE10: (100 - 10) × 0.95 = 85.50.',
        'Exactly 50 with SAVE10 gives 40.00, but 49 with SAVE10 stays 49.00.',
        'Rows: (100, False, None, 100.0), (100, True, None, 95.0), (100, False, "SAVE10", 90.0), (100, True, "SAVE10", 85.5), (50, False, "SAVE10", 40.0), (49, False, "SAVE10", 49.0), plus `pytest.raises(ValueError)` for "FREE100".',
      ],
      minTests: 5,
      app: { python: discount.app.python },
      mutants: discount.mutants,
      starter: { python: discount.starter.python },
      solution: { python: discount.solution.python },
    },
    {
      id: 'order-payload',
      title: 'Validate an API Payload',
      kind: 'implement',
      difficulty: 'hard',
      concept: 'validation',
      blurb: 'Validate a nested JSON order payload and report errors with exact field paths.',
      instructions: `# Validate an API Payload

An order API receives JSON that Python turns into nested dicts and lists:

\`\`\`python
{
    "customer_id": 42,
    "currency": "EUR",
    "items": [
        {"sku": "BOOK-1", "qty": 2, "price": 12.5},
        {"sku": "PEN-7", "qty": 1, "price": 0},
    ],
}
\`\`\`

Implement \`validate_order(payload)\`. It returns a list of errors in the form \`"<path>: <problem>"\`
(an empty list means valid). This is the kind of contract check an API test suite relies on.

## Rules, checked in this order
| Path | Rule | Message |
|---|---|---|
| (whole payload) | must be a dict, otherwise return **only** this error | \`payload: must be an object\` |
| \`customer_id\` | required, an integer, greater than 0 | \`customer_id: must be a positive integer\` |
| \`currency\` | required, one of \`EUR\`, \`GBP\`, \`USD\` (exact case) | \`currency: must be one of EUR, GBP, USD\` |
| \`items\` | required, a list with at least one item | \`items: must be a non-empty list\` |
| \`items[i]\` | each item must be a dict (then skip its fields) | \`items[1]: must be an object\` |
| \`items[i].sku\` | a non-empty string | \`items[0].sku: must be a non-empty string\` |
| \`items[i].qty\` | an integer from 1 to 99 | \`items[0].qty: must be an integer from 1 to 99\` |
| \`items[i].price\` | a number (int or float), 0 or more | \`items[0].price: must be a number >= 0\` |
| any other top-level key | not allowed, reported last, keys sorted | \`coupon: unknown field\` |

Item fields are checked in the order sku, qty, price; items in list order.

## The bool trap
In Python \`True == 1\` and \`isinstance(True, int)\` is \`True\`! A JSON \`true\` must **not** be accepted as an
integer or a number. The starter gives you \`is_int\` and \`is_number\` helpers that handle this.

## Read the tests
The **Tests** tab uses two advanced pytest tools you will write yourself soon:
a \`@pytest.fixture\` that builds a fresh valid order for every test, and \`parametrize\` lists of bad values.
Each test breaks **one** thing in a valid order and expects exactly one error: a classic API-testing pattern.`,
      hints: [
        'For each item use `for i, item in enumerate(items):` and build the path with an f-string: `f"items[{i}].qty"`. Use `continue` after reporting a non-dict item.',
        '`payload.get("customer_id")` returns None when missing, and `is_int(None)` is False, so one check covers "missing" and "wrong type".',
        'Unknown fields: `for key in sorted(payload): if key not in KNOWN_FIELDS: errors.append(f"{key}: unknown field")`. qty: `if not (is_int(qty) and 1 <= qty <= 99)`; price: `if not (is_number(price) and price >= 0)`.',
      ],
      starter: {
        python: `ALLOWED_CURRENCIES = ("EUR", "GBP", "USD")
KNOWN_FIELDS = ("customer_id", "currency", "items")


def is_int(value):
    """True for real integers. bool is excluded because in Python True == 1."""
    return isinstance(value, int) and not isinstance(value, bool)


def is_number(value):
    """True for ints and floats, but not for bool."""
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def validate_order(payload):
    if not isinstance(payload, dict):
        return ["payload: must be an object"]
    errors = []
    # TODO 1: customer_id -> "customer_id: must be a positive integer"
    # TODO 2: currency    -> "currency: must be one of EUR, GBP, USD"
    # TODO 3: items       -> "items: must be a non-empty list"
    # TODO 4: every item  -> "items[i]: must be an object", then sku, qty and price
    # TODO 5: unknown top-level fields (sorted) -> "<key>: unknown field"
    return errors
`,
      },
      tests: {
        python: `import pytest
from solution import validate_order


@pytest.fixture
def order():
    return {
        "customer_id": 42,
        "currency": "EUR",
        "items": [
            {"sku": "BOOK-1", "qty": 2, "price": 12.5},
            {"sku": "PEN-7", "qty": 1, "price": 0},
        ],
    }


def test_valid_order_has_no_errors(order):
    assert validate_order(order) == []


@pytest.mark.parametrize("payload", [None, [], "order", 42])
def test_payload_must_be_an_object(payload):
    assert validate_order(payload) == ["payload: must be an object"]


@pytest.mark.parametrize("value", [0, -1, "42", 4.2, True, None])
def test_bad_customer_id(order, value):
    order["customer_id"] = value
    assert validate_order(order) == ["customer_id: must be a positive integer"]


def test_missing_customer_id(order):
    del order["customer_id"]
    assert validate_order(order) == ["customer_id: must be a positive integer"]


@pytest.mark.parametrize("currency", ["EUR", "GBP", "USD"])
def test_every_allowed_currency(order, currency):
    order["currency"] = currency
    assert validate_order(order) == []


@pytest.mark.parametrize("currency", ["eur", "JPY", "", None])
def test_bad_currency(order, currency):
    order["currency"] = currency
    assert validate_order(order) == ["currency: must be one of EUR, GBP, USD"]


@pytest.mark.parametrize("items", [[], "BOOK-1", None, {"sku": "BOOK-1"}])
def test_items_must_be_a_non_empty_list(order, items):
    order["items"] = items
    assert validate_order(order) == ["items: must be a non-empty list"]


def test_missing_items(order):
    del order["items"]
    assert validate_order(order) == ["items: must be a non-empty list"]


def test_item_must_be_an_object(order):
    order["items"][1] = "PEN-7"
    assert validate_order(order) == ["items[1]: must be an object"]


@pytest.mark.parametrize("sku", ["", None, 7])
def test_bad_sku(order, sku):
    order["items"][0]["sku"] = sku
    assert validate_order(order) == ["items[0].sku: must be a non-empty string"]


def test_missing_sku(order):
    del order["items"][1]["sku"]
    assert validate_order(order) == ["items[1].sku: must be a non-empty string"]


@pytest.mark.parametrize("qty", [1, 99])
def test_qty_boundaries_are_valid(order, qty):
    order["items"][0]["qty"] = qty
    assert validate_order(order) == []


@pytest.mark.parametrize("qty", [0, 100, -1, 2.0, "2", True, None])
def test_bad_qty(order, qty):
    order["items"][0]["qty"] = qty
    assert validate_order(order) == ["items[0].qty: must be an integer from 1 to 99"]


@pytest.mark.parametrize("price", [-0.01, "12.5", None, True])
def test_bad_price(order, price):
    order["items"][1]["price"] = price
    assert validate_order(order) == ["items[1].price: must be a number >= 0"]


def test_unknown_fields_are_reported_sorted(order):
    order["debug"] = True
    order["coupon"] = "SAVE10"
    assert validate_order(order) == ["coupon: unknown field", "debug: unknown field"]


def test_every_error_in_order():
    payload = {
        "customer_id": 0,
        "currency": "JPY",
        "items": [{"sku": "", "qty": 0, "price": -1}, "oops"],
        "debug": True,
    }
    assert validate_order(payload) == [
        "customer_id: must be a positive integer",
        "currency: must be one of EUR, GBP, USD",
        "items[0].sku: must be a non-empty string",
        "items[0].qty: must be an integer from 1 to 99",
        "items[0].price: must be a number >= 0",
        "items[1]: must be an object",
        "debug: unknown field",
    ]
`,
      },
      solution: {
        python: `ALLOWED_CURRENCIES = ("EUR", "GBP", "USD")
KNOWN_FIELDS = ("customer_id", "currency", "items")


def is_int(value):
    """True for real integers. bool is excluded because in Python True == 1."""
    return isinstance(value, int) and not isinstance(value, bool)


def is_number(value):
    """True for ints and floats, but not for bool."""
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def validate_order(payload):
    if not isinstance(payload, dict):
        return ["payload: must be an object"]
    errors = []

    customer_id = payload.get("customer_id")
    if not (is_int(customer_id) and customer_id > 0):
        errors.append("customer_id: must be a positive integer")

    if payload.get("currency") not in ALLOWED_CURRENCIES:
        errors.append("currency: must be one of EUR, GBP, USD")

    items = payload.get("items")
    if not isinstance(items, list) or len(items) == 0:
        errors.append("items: must be a non-empty list")
    else:
        for i, item in enumerate(items):
            path = f"items[{i}]"
            if not isinstance(item, dict):
                errors.append(f"{path}: must be an object")
                continue
            sku = item.get("sku")
            if not (isinstance(sku, str) and sku != ""):
                errors.append(f"{path}.sku: must be a non-empty string")
            qty = item.get("qty")
            if not (is_int(qty) and 1 <= qty <= 99):
                errors.append(f"{path}.qty: must be an integer from 1 to 99")
            price = item.get("price")
            if not (is_number(price) and price >= 0):
                errors.append(f"{path}.price: must be a number >= 0")

    for key in sorted(payload):
        if key not in KNOWN_FIELDS:
            errors.append(f"{key}: unknown field")

    return errors
`,
      },
    },
    {
      id: 'cart-fixtures',
      title: 'Cart Fixtures',
      kind: 'write-tests',
      difficulty: 'hard',
      concept: 'fixtures',
      blurb: 'Use pytest fixtures to give every test a fresh shopping cart and catch 8 bugs.',
      instructions: `# Cart Fixtures

\`app.py\` contains a \`Cart\` class (read its docstring in the **Code under test** tab):

| Method | Behaviour |
|---|---|
| \`add(sku, price, qty=1)\` | qty must be >= 1 and price >= 0, else \`ValueError\`; adding a known sku increases its qty |
| \`remove(sku)\` | removes the sku completely; \`KeyError\` if it is not in the cart |
| \`count()\` | number of **units** (2 books + 1 pen = 3) |
| \`total()\` | sum of price × qty, rounded to 2 decimals |

## Fixtures: fresh test data for every test
Building the same cart at the top of every test is repetitive and error-prone.
A **fixture** is a function that prepares test data; pytest calls it for each test that names it as a parameter:

\`\`\`python
import pytest
from app import Cart


@pytest.fixture
def cart():
    return Cart()


@pytest.fixture
def full_cart(cart):          # fixtures can use other fixtures
    cart.add("BOOK", 12.5, qty=2)
    cart.add("PEN", 1.25)
    return cart


def test_total(full_cart):    # pytest passes the fixture's return value in
    assert full_cart.total() == 26.25
\`\`\`

Every test gets its **own** fresh cart, so tests cannot influence each other: this is *test isolation*.

## Watch out for shared state
One of the 8 hidden bugs makes every cart share the same storage. Fixtures alone will not reveal it:
you need a test that deliberately creates **two** carts and checks that they are independent.

Combine fixtures with what you already know: boundary values (qty 0 / 1, price 0 / -0.01),
\`pytest.raises\` for the error rules and \`parametrize\` where it helps.`,
      hints: [
        'Test both sides of each boundary: qty=1 works but qty=0 raises; price=0 works but price=-0.01 raises.',
        'Add "BOOK" again to `full_cart` and check that `count()` grows from 3 to 6 (when you add 3 more); also check `total()` changes.',
        'Isolation test: `first = Cart()`, `second = Cart()`, `first.add("BOOK", 12.5)`, then `assert second.count() == 0`. Also test `with pytest.raises(KeyError): cart.remove("GHOST")`.',
      ],
      minTests: 6,
      app: { python: cartApp },
      mutants: cartMutants,
      starter: {
        python: `import pytest
from app import Cart


@pytest.fixture
def cart():
    return Cart()


@pytest.fixture
def full_cart(cart):
    cart.add("BOOK", 12.5, qty=2)
    cart.add("PEN", 1.25)
    return cart


def test_new_cart_is_empty(cart):
    assert cart.count() == 0


# TODO: use the fixtures to test count(), total(), adding a sku twice and remove().
# TODO: test the boundaries of qty and price, and the errors (ValueError, KeyError).
# TODO: prove that two carts never share their items.
`,
      },
      solution: {
        python: `import pytest
from app import Cart


@pytest.fixture
def cart():
    return Cart()


@pytest.fixture
def full_cart(cart):
    cart.add("BOOK", 12.5, qty=2)
    cart.add("PEN", 1.25)
    return cart


def test_new_cart_is_empty(cart):
    assert cart.count() == 0
    assert cart.total() == 0


def test_count_is_number_of_units(full_cart):
    assert full_cart.count() == 3


def test_total_is_price_times_qty(full_cart):
    assert full_cart.total() == 26.25


def test_adding_same_sku_increases_qty(full_cart):
    full_cart.add("BOOK", 12.5, qty=3)
    assert full_cart.count() == 6
    assert full_cart.total() == 63.75


def test_remove_takes_the_product_out(full_cart):
    full_cart.remove("BOOK")
    assert full_cart.count() == 1
    assert full_cart.total() == 1.25


def test_remove_unknown_sku_raises(cart):
    with pytest.raises(KeyError):
        cart.remove("GHOST")


def test_qty_1_is_the_minimum(cart):
    cart.add("PEN", 1.25, qty=1)
    assert cart.count() == 1


@pytest.mark.parametrize("qty", [0, -1])
def test_qty_below_1_is_rejected(cart, qty):
    with pytest.raises(ValueError):
        cart.add("PEN", 1.25, qty=qty)


def test_free_item_is_allowed(cart):
    cart.add("STICKER", 0)
    assert cart.count() == 1
    assert cart.total() == 0


def test_negative_price_is_rejected(cart):
    with pytest.raises(ValueError):
        cart.add("PEN", -0.01)


def test_carts_do_not_share_items():
    first = Cart()
    second = Cart()
    first.add("BOOK", 12.5)
    assert second.count() == 0
`,
      },
    },
    {
      id: 'pagination-gauntlet',
      title: 'Pagination Gauntlet',
      kind: 'write-tests',
      difficulty: 'hard',
      concept: 'mutation',
      blurb: 'Final challenge: a test suite for an API paginator that kills 10 realistic mutants.',
      instructions: `# Pagination Gauntlet

Every API that returns lists pages its results. Pagination code is full of off-by-one traps,
which makes it the perfect final exam for everything in this track.

\`paginate(items, page=1, per_page=10)\` returns one page as a dict:

| Key | Meaning |
|---|---|
| \`items\` | the items on this page |
| \`page\`, \`per_page\` | the values that were used |
| \`total\` | number of items in the whole list |
| \`total_pages\` | pages needed (\`0\` when there are no items) |
| \`has_next\` | \`True\` if a later page exists |

Rules: \`page\` starts at 1, \`per_page\` must be 1–100 (both included), anything else raises \`ValueError\`.
A page after the last one returns an empty \`items\` list (not an error).

Example with 25 items (\`list(range(1, 26))\`) and 10 per page:

| page | items | has_next |
|---|---|---|
| 1 | 1 … 10 | \`True\` |
| 2 | 11 … 20 | \`True\` |
| 3 | 21 … 25 | \`False\` |
| 4 | \`[]\` | \`False\` |

## The gauntlet
**10 hidden mutants** are waiting, each a bug that has shipped in real APIs: wrong offsets, short pages,
miscounted pages, a wrong \`has_next\`, broken limits and a wrong default. To kill them all, use everything you learned:

- **equivalence partitions**: empty list, exact multiple of \`per_page\`, partly filled last page
- **boundary values**: page 0 / 1, the last page and the one after it, per_page 0 / 1 / 100 / 101
- **full comparisons**: compare the complete \`items\` list (or the whole result dict), not just one element
- **fixtures** for shared test data and **parametrize** for the invalid inputs
- the **defaults**: what happens when the caller passes no page or per_page at all?`,
      hints: [
        'Compare a whole result: `assert paginate(items, page=2, per_page=10) == {"items": list(range(11, 21)), "page": 2, "per_page": 10, "total": 25, "total_pages": 3, "has_next": True}`.',
        'Cover the partitions: 25 items (last page partly filled, has_next False on page 3), 20 items (exactly 2 pages), and `[]` (0 pages).',
        'Parametrize the errors: page in [0, -1] and per_page in [0, 101] must raise ValueError; per_page=1 and per_page=100 must work; `paginate(items)` must use page 1 with 10 per page.',
      ],
      minTests: 6,
      app: { python: pageApp },
      mutants: pageMutants,
      starter: {
        python: `import pytest
from app import paginate


@pytest.fixture
def items():
    return list(range(1, 26))  # 25 items: 1, 2, ..., 25


def test_first_page(items):
    result = paginate(items, page=1, per_page=10)
    assert result["items"] == list(range(1, 11))


# TODO: partitions: partly filled last page, exact multiple of per_page, empty list
# TODO: boundaries: page 0 / 1, last page / page after it, per_page 0 / 1 / 100 / 101
# TODO: metadata: total, total_pages and has_next
# TODO: defaults: paginate(items) with no page or per_page
`,
      },
      solution: {
        python: `import pytest
from app import paginate


@pytest.fixture
def items():
    return list(range(1, 26))  # 25 items: 1, 2, ..., 25


def test_first_page(items):
    result = paginate(items, page=1, per_page=10)
    assert result["items"] == list(range(1, 11))
    assert result["has_next"] is True


def test_middle_page_metadata(items):
    assert paginate(items, page=2, per_page=10) == {
        "items": list(range(11, 21)),
        "page": 2,
        "per_page": 10,
        "total": 25,
        "total_pages": 3,
        "has_next": True,
    }


def test_last_partly_filled_page(items):
    result = paginate(items, page=3, per_page=10)
    assert result["items"] == [21, 22, 23, 24, 25]
    assert result["total_pages"] == 3
    assert result["has_next"] is False


def test_page_after_the_last_is_empty(items):
    result = paginate(items, page=4, per_page=10)
    assert result["items"] == []
    assert result["has_next"] is False


def test_exact_multiple_has_no_extra_page():
    result = paginate(list(range(20)), page=2, per_page=10)
    assert result["items"] == list(range(10, 20))
    assert result["total_pages"] == 2
    assert result["has_next"] is False


def test_empty_list_has_zero_pages():
    result = paginate([], page=1, per_page=10)
    assert result["items"] == []
    assert result["total"] == 0
    assert result["total_pages"] == 0
    assert result["has_next"] is False


def test_defaults_are_page_1_with_10_per_page(items):
    result = paginate(items)
    assert result["page"] == 1
    assert result["per_page"] == 10
    assert result["items"] == list(range(1, 11))


def test_per_page_1_is_allowed(items):
    result = paginate(items, page=25, per_page=1)
    assert result["items"] == [25]
    assert result["has_next"] is False


def test_per_page_100_is_allowed(items):
    assert paginate(items, page=1, per_page=100)["items"] == items


@pytest.mark.parametrize("page", [0, -1])
def test_page_below_1_is_rejected(items, page):
    with pytest.raises(ValueError):
        paginate(items, page=page)


@pytest.mark.parametrize("per_page", [0, 101])
def test_per_page_out_of_range_is_rejected(items, per_page):
    with pytest.raises(ValueError):
        paginate(items, per_page=per_page)
`,
      },
    },
  ],
};
