'use strict';

const SCHEMA = `**Tables you can query** (also browsable in *Playground → SQL*):

| Table | Columns |
|---|---|
| \`users\` | id, name, email, role, joined_on |
| \`products\` | id, name, category, price, stock |
| \`orders\` | id, user_id, created_on, status, total |
| \`order_items\` | order_id, product_id, quantity, unit_price |
| \`test_cases\` | id, title, module, priority, automated |
| \`test_runs\` | id, test_case_id, run_date, result, duration_ms |
| \`bugs\` | id, title, severity, status, module, reported_by, created_on, resolved_on, priority_score |`;

const STARTER = '-- Write your SQL below, then press Run (Ctrl+Enter)\n';

const ex = (o) => ({ kind: 'sql', starter: { sql: STARTER }, ...o, instructions: `${o.instructions}\n\n${SCHEMA}` });

module.exports = {
  id: 'sql',
  title: 'SQL with PostgreSQL',
  logo: 'postgresql',
  color: '#336791',
  langs: ['sql'],
  blurb: 'Query a real PostgreSQL database and validate data like a backend tester.',
  about: `Testers query databases every day: to prepare test data, to check that the UI saved the right values,
and to hunt for data-quality bugs. QA Forge runs a **real PostgreSQL server** on your machine with a QA-themed
dataset (users, products, orders, test cases, test runs and bugs).

Every exercise runs your query in a throw-away transaction, so you can't break anything.
Your result is compared with the expected result (column names don't matter, values do).`,
  concepts: [
    { id: 'select', title: 'SELECT & WHERE', blurb: 'Pick columns, filter rows.' },
    { id: 'sorting', title: 'ORDER BY & LIMIT', blurb: 'Sort results, take the top N.' },
    { id: 'aggregate', title: 'GROUP BY & aggregates', blurb: 'COUNT, SUM, ROUND, HAVING.' },
    { id: 'joins', title: 'JOINs', blurb: 'INNER JOIN, LEFT JOIN, finding missing rows.' },
    { id: 'validation', title: 'Data validation', blurb: 'Find inconsistent and duplicate data.' },
    { id: 'dml', title: 'Changing data', blurb: 'UPDATE with a WHERE clause.' },
  ],
  exercises: [
    ex({
      id: 'select-basics', title: 'First SELECT', difficulty: 'easy', concept: 'select',
      blurb: 'Read columns from the bugs table.',
      instructions: `# First SELECT

Show the **title** and **severity** of every bug.

\`\`\`sql
SELECT column1, column2 FROM some_table;
\`\`\``,
      hints: ['`SELECT title, severity FROM bugs;`'],
      solution: 'SELECT title, severity FROM bugs;',
    }),
    ex({
      id: 'where-filter', title: 'Open Critical Bugs', difficulty: 'easy', concept: 'select',
      blurb: 'Filter rows with WHERE and AND.',
      instructions: `# Open Critical Bugs

The release manager asks: *"Which critical bugs are still open?"*

Return the **id** and **title** of bugs with severity \`'critical'\` **and** status \`'open'\`.
Text values go in single quotes.`,
      hints: ["`WHERE severity = 'critical' AND status = 'open'`"],
      solution: "SELECT id, title FROM bugs WHERE severity = 'critical' AND status = 'open';",
    }),
    ex({
      id: 'order-limit', title: 'Latest Bug Reports', difficulty: 'easy', concept: 'sorting',
      blurb: 'Sort with ORDER BY and take the top 5.',
      instructions: `# Latest Bug Reports

Return the **id**, **title** and **created_on** of the **5 most recently reported** bugs.
Newest first; when two bugs have the same date, the higher id comes first.

Order matters in this exercise!`,
      hints: ['`ORDER BY created_on DESC, id DESC LIMIT 5`'],
      ordered: true,
      solution: 'SELECT id, title, created_on FROM bugs ORDER BY created_on DESC, id DESC LIMIT 5;',
    }),
    ex({
      id: 'group-count', title: 'Bugs per Severity', difficulty: 'medium', concept: 'aggregate',
      blurb: 'Count rows per group.',
      instructions: `# Bugs per Severity

For the weekly quality report, count the bugs **per severity**.
Return two columns: the severity and the number of bugs.`,
      hints: ['`SELECT severity, COUNT(*) FROM bugs GROUP BY severity;`'],
      solution: 'SELECT severity, COUNT(*) AS bugs FROM bugs GROUP BY severity;',
    }),
    ex({
      id: 'join-reporter', title: 'Who Reported It?', difficulty: 'medium', concept: 'joins',
      blurb: 'Combine two tables with JOIN.',
      instructions: `# Who Reported It?

\`bugs.reported_by\` stores the id of a user. Return every bug's **title** together with the
**name** of the user who reported it.

\`\`\`sql
SELECT b.title, u.name
FROM bugs b
JOIN users u ON u.id = b.reported_by;
\`\`\`
… is the shape of the answer. Try to write it without peeking!`,
      hints: ['Join condition: `u.id = b.reported_by`.'],
      solution: 'SELECT b.title, u.name FROM bugs b JOIN users u ON u.id = b.reported_by;',
    }),
    ex({
      id: 'pass-rate', title: 'Pass Rate per Test Case', difficulty: 'medium', concept: 'aggregate',
      blurb: 'Aggregate test runs with a conditional count.',
      instructions: `# Pass Rate per Test Case

For every test case **that has at least one run**, return its **title** and its **pass rate**:
runs with result \`'pass'\` divided by all of its runs, × 100, **rounded to 1 decimal**.

Hints for PostgreSQL:
- \`COUNT(*) FILTER (WHERE tr.result = 'pass')\` counts only passing runs
- use \`100.0\` (not \`100\`) so the division is not an integer division
- \`ROUND(value, 1)\``,
      hints: ["`ROUND(100.0 * COUNT(*) FILTER (WHERE tr.result = 'pass') / COUNT(*), 1)`", 'GROUP BY the test case id and title.'],
      solution: `SELECT tc.title,
       ROUND(100.0 * COUNT(*) FILTER (WHERE tr.result = 'pass') / COUNT(*), 1) AS pass_rate
FROM test_cases tc
JOIN test_runs tr ON tr.test_case_id = tc.id
GROUP BY tc.id, tc.title;`,
    }),
    ex({
      id: 'never-run', title: 'Never Executed', difficulty: 'medium', concept: 'joins',
      blurb: 'Find missing rows with LEFT JOIN.',
      instructions: `# Never Executed

Coverage gaps are risks. Which test cases have **never been run**?
Return their **id** and **title**.

A \`LEFT JOIN\` keeps every row from the left table even when nothing matches on the right;
the right side's columns are then \`NULL\`.`,
      hints: ['`LEFT JOIN test_runs tr ON tr.test_case_id = tc.id WHERE tr.id IS NULL`'],
      solution: 'SELECT tc.id, tc.title FROM test_cases tc LEFT JOIN test_runs tr ON tr.test_case_id = tc.id WHERE tr.id IS NULL;',
    }),
    ex({
      id: 'order-totals', title: 'Order Totals Check', difficulty: 'hard', concept: 'validation',
      blurb: 'Find orders whose stored total is wrong.',
      instructions: `# Order Totals Check

A customer complains they were over-charged. Validate the data:
find orders whose stored \`total\` is **not equal** to the sum of \`quantity × unit_price\` of their items.

Return the **order id**, the **stored total** and the **calculated total**.
This kind of query is a classic *database test*: it checks a business rule directly in the data.`,
      hints: ['Group order_items by order, then compare with HAVING.', '`HAVING o.total <> SUM(oi.quantity * oi.unit_price)`'],
      solution: `SELECT o.id, o.total, SUM(oi.quantity * oi.unit_price) AS calculated
FROM orders o
JOIN order_items oi ON oi.order_id = o.id
GROUP BY o.id, o.total
HAVING o.total <> SUM(oi.quantity * oi.unit_price);`,
    }),
    ex({
      id: 'duplicate-emails', title: 'Duplicate Accounts', difficulty: 'hard', concept: 'validation',
      blurb: 'Case-insensitive duplicate detection.',
      instructions: `# Duplicate Accounts

Sign-up should prevent two accounts with the same email, but someone registered twice using different
upper/lower case. Find email addresses used by **more than one user, ignoring case**.

Return the **lower-cased email** and **how many users** share it.`,
      hints: ['`GROUP BY LOWER(email) HAVING COUNT(*) > 1`'],
      solution: 'SELECT LOWER(email) AS email, COUNT(*) AS accounts FROM users GROUP BY LOWER(email) HAVING COUNT(*) > 1;',
    }),
    ex({
      id: 'close-resolved', title: 'Release Day Cleanup', difficulty: 'medium', concept: 'dml',
      blurb: 'Update rows safely with WHERE.',
      instructions: `# Release Day Cleanup

The release is out. Change the status of every bug whose status is \`'resolved'\` to \`'closed'\`.
Leave all other bugs untouched.

QA Forge checks the result by reading all bug statuses after your statement runs.
(Your change is rolled back afterwards, so you can try as often as you like.)

**Warning:** An \`UPDATE\` without \`WHERE\` changes **every** row. Always double-check the WHERE clause!`,
      hints: ["`UPDATE bugs SET status = 'closed' WHERE status = 'resolved';`"],
      ordered: true,
      check: 'SELECT id, status FROM bugs ORDER BY id;',
      solution: "UPDATE bugs SET status = 'closed' WHERE status = 'resolved';",
    }),
  ],
};
