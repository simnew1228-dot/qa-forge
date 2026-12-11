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
const starter = (sql) => ({ sql });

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

The track starts from zero: your very first query, then filtering, sorting and counting (Beginner);
then the data checks testers run daily: patterns, NULLs, grouping, duplicates and JOINs (Intermediate);
and finally real backend-testing queries: missing rows, cross-table consistency, window functions and
verifying what an UPDATE really changed (Advanced).

Every exercise runs your query in a throw-away transaction, so you can't break anything.
Your result is compared with the expected result (column names don't matter, values do).`,
  concepts: [
    { id: 'select', title: 'SELECT & WHERE', blurb: 'Pick columns, filter rows.' },
    { id: 'sorting', title: 'ORDER BY & LIMIT', blurb: 'Sort results, take the top N.' },
    { id: 'aggregate', title: 'GROUP BY & aggregates', blurb: 'COUNT, SUM, ROUND, HAVING.' },
    { id: 'patterns', title: 'LIKE & NULL', blurb: 'Search text with patterns, find missing values with IS NULL.' },
    { id: 'validation', title: 'Data validation', blurb: 'Find inconsistent and duplicate data.' },
    { id: 'joins', title: 'JOINs', blurb: 'INNER JOIN, LEFT JOIN, finding missing rows.' },
    { id: 'windows', title: 'CTEs & window functions', blurb: 'WITH queries, ROW_NUMBER() OVER (PARTITION BY ...).' },
    { id: 'dml', title: 'Changing data', blurb: 'UPDATE with a precise WHERE clause, then verify the side effects.' },
  ],
  exercises: [
    // ------------------------------------------------------------ Beginner
    ex({
      id: 'select-all', title: 'Your Very First Query', difficulty: 'easy', concept: 'select',
      blurb: 'Show a whole table with SELECT *.',
      instructions: `# Your Very First Query

A database stores data in **tables**. A table looks like a spreadsheet: it has **columns** (id, name, price...)
and **rows** (one row per product, per bug, per user...).

To read data you write a **query** in SQL. The simplest query of all shows *every column* of *every row*:

\`\`\`sql
SELECT * FROM table_name;
\`\`\`

- \`SELECT\` means "show me"
- \`*\` means "all columns"
- \`FROM table_name\` says which table to read
- the \`;\` ends the query

**Your task:** show everything in the \`products\` table.

The \`products\` table has these columns: **id, name, category, price, stock**.
Your result should start like this (8 rows in total):

| id | name | category | price | stock |
|---|---|---|---|---|
| 1 | Rubber Duck | debugging | 7.50 | 120 |
| 2 | Bug Spray | debugging | 4.99 | 0 |
| 3 | Works On My Machine Mug | office | 12.00 | 35 |
| ... | ... | ... | ... | ... |

In the editor, replace \`???\` with the table name and press **Run** (or Ctrl+Enter).`,
      starter: starter('-- Replace ??? with the name of the table, then press Run (Ctrl+Enter).\nSELECT *\nFROM ???;\n'),
      hints: [
        'The table you need is called `products`.',
        'Only the word after FROM has to change.',
        'The whole query is: `SELECT * FROM products;`',
      ],
      solution: 'SELECT * FROM products;',
    }),
    ex({
      id: 'select-basics', title: 'Pick Your Columns', difficulty: 'easy', concept: 'select',
      blurb: 'Show only the columns you need.',
      instructions: `# Pick Your Columns

\`SELECT *\` shows every column. Usually you only need a few. List the columns you want after \`SELECT\`,
separated by commas:

\`\`\`sql
SELECT column1, column2 FROM table_name;
\`\`\`

**Your task:** show the **title** and **severity** of every bug, in that order (title first).

The \`bugs\` table has these columns:
**id, title, severity, status, module, reported_by, created_on, resolved_on, priority_score**.

Your result should start like this (15 rows in total, one per bug):

| title | severity |
|---|---|
| Login button unresponsive on Safari | critical |
| Cart total ignores quantity | critical |
| Typo on checkout page | trivial |
| ... | ... |`,
      starter: starter('-- Replace ??? with the two column names, separated by a comma.\nSELECT ???\nFROM bugs;\n'),
      hints: [
        'The two columns are called `title` and `severity`.',
        'Put a comma between the column names: `title, severity`.',
        'The whole query is: `SELECT title, severity FROM bugs;`',
      ],
      solution: 'SELECT title, severity FROM bugs;',
    }),
    ex({
      id: 'where-filter', title: 'Open Critical Bugs', difficulty: 'easy', concept: 'select',
      blurb: 'Keep only matching rows with WHERE.',
      instructions: `# Open Critical Bugs

The release manager asks: *"Which critical bugs are still open?"*

To keep only some rows, add a \`WHERE\` line after \`FROM\`. For example, all critical bugs:

\`\`\`sql
SELECT id, title
FROM bugs
WHERE severity = 'critical';
\`\`\`

Text values go in **single quotes**: \`'critical'\`. To require **two** conditions at the same time, join them with \`AND\`:
\`WHERE condition1 AND condition2\`.

**Your task:** return the **id** and **title** of bugs whose \`severity\` is \`'critical'\` **and** whose
\`status\` is \`'open'\`.

Useful \`bugs\` columns: **id, title, severity** (critical, major, minor, trivial), **status** (open, in_progress, resolved, closed).

Your result should have 3 rows. The first one is:

| id | title |
|---|---|
| 1 | Login button unresponsive on Safari |`,
      starter: starter("-- Add a WHERE line under FROM with two conditions joined by AND.\nSELECT id, title\nFROM bugs\n"),
      hints: [
        "The first condition is `severity = 'critical'`.",
        "The second condition is `status = 'open'`. Join them with `AND`.",
        "Add this line under FROM: `WHERE severity = 'critical' AND status = 'open';`",
      ],
      solution: "SELECT id, title FROM bugs WHERE severity = 'critical' AND status = 'open';",
    }),
    ex({
      id: 'order-limit', title: 'Latest Bug Reports', difficulty: 'easy', concept: 'sorting',
      blurb: 'Sort with ORDER BY and take the top 5.',
      instructions: `# Latest Bug Reports

Rows come back in no guaranteed order. To sort them, add \`ORDER BY\`:

\`\`\`sql
ORDER BY created_on DESC   -- DESC = newest / biggest first, ASC = oldest / smallest first
\`\`\`

You can sort by a second column to break ties: \`ORDER BY created_on DESC, id DESC\`.
To keep only the first few rows, add \`LIMIT\` at the very end: \`LIMIT 5\`.

**Your task:** return the **id**, **title** and **created_on** of the **5 most recently reported** bugs.
Newest first; when two bugs have the same date, the higher id comes first.

Your result should look exactly like this, in this order:

| id | title | created_on |
|---|---|---|
| 14 | Checkout accepts empty form | 2024-09-07 |
| 13 | Keyboard shortcut conflicts with browser | 2024-09-07 |
| 11 | Session expires after 1 minute | 2024-09-06 |
| 9 | Dark mode text unreadable on settings | 2024-09-06 |
| 5 | Password reset email never arrives | 2024-09-05 |

**Order matters in this exercise!**`,
      starter: starter('-- Add an ORDER BY line and a LIMIT line under FROM.\nSELECT id, title, created_on\nFROM bugs\n'),
      hints: [
        'Sort by `created_on` with `DESC` so the newest bug comes first.',
        'Break ties with a second sort column: `, id DESC`. Then add `LIMIT 5`.',
        'Add these lines under FROM: `ORDER BY created_on DESC, id DESC LIMIT 5;`',
      ],
      ordered: true,
      solution: 'SELECT id, title, created_on FROM bugs ORDER BY created_on DESC, id DESC LIMIT 5;',
    }),
    ex({
      id: 'count-open', title: 'How Many Are Still Open?', difficulty: 'easy', concept: 'aggregate',
      blurb: 'Count rows with COUNT(*).',
      instructions: `# How Many Are Still Open?

Often you don't need the rows themselves, just **how many** there are. \`COUNT(*)\` counts rows:

\`\`\`sql
SELECT COUNT(*) FROM bugs;
\`\`\`

returns a single row with a single number, the number of bugs in the table:

| count |
|---|
| 15 |

\`COUNT(*)\` counts the rows that are left **after** \`WHERE\` has filtered them.

**Your task:** count how many bugs have the status \`'open'\`. The result is one row with one number.`,
      starter: starter('-- Count the bugs whose status is \'open\'.\n-- Start from: SELECT COUNT(*) FROM bugs\n'),
      hints: [
        'Start with `SELECT COUNT(*) FROM bugs` and add a WHERE clause.',
        "The condition is `status = 'open'`.",
        "The whole query is: `SELECT COUNT(*) FROM bugs WHERE status = 'open';`",
      ],
      solution: "SELECT COUNT(*) FROM bugs WHERE status = 'open';",
    }),

    // ------------------------------------------------------------ Intermediate
    ex({
      id: 'like-search', title: 'Everything About Passwords', difficulty: 'medium', concept: 'patterns',
      blurb: 'Search text with LIKE and ILIKE.',
      instructions: `# Everything About Passwords

The password flow is being rewritten and you have to re-run every related test. Find all **test cases**
whose **title mentions "password"**, wherever it appears and **whatever the upper/lower case**.

Return their **id** and **title**.

Pattern matching in SQL:
- \`title LIKE '%password%'\`: \`%\` means "any characters (or none)", so this matches *password* anywhere in the title
- \`LIKE\` is **case-sensitive**: \`'%password%'\` does **not** match "Password reset..."
- PostgreSQL's \`ILIKE\` works like \`LIKE\` but **ignores case**

Don't filter on the \`module\` column: not every password test lives in the same module, and not every
test in that module is about passwords.`,
      hints: [
        "Use `WHERE title ILIKE '%password%'`.",
        "`SELECT id, title FROM test_cases WHERE title ILIKE '%password%';`",
      ],
      solution: "SELECT id, title FROM test_cases WHERE title ILIKE '%password%';",
    }),
    ex({
      id: 'unresolved-bugs', title: 'Not Fixed Yet', difficulty: 'medium', concept: 'patterns',
      blurb: 'Find missing values with IS NULL.',
      instructions: `# Not Fixed Yet

When a bug is fixed, \`bugs.resolved_on\` gets a date. Until then it is **NULL**: "no value".

Return the **id**, **title** and **status** of every bug that has **no** \`resolved_on\` date.

A classic trap: \`WHERE resolved_on = NULL\` returns **nothing**, because NULL is not equal to anything,
not even to NULL. Use \`IS NULL\` (or \`IS NOT NULL\`) instead.

Filter on \`resolved_on\`, not on \`status\`: this check is exactly what you would run to verify that
the app never sets a date on an unfixed bug.`,
      hints: [
        '`WHERE resolved_on IS NULL`',
        '`SELECT id, title, status FROM bugs WHERE resolved_on IS NULL;`',
      ],
      solution: 'SELECT id, title, status FROM bugs WHERE resolved_on IS NULL;',
    }),
    ex({
      id: 'group-count', title: 'Bugs per Severity', difficulty: 'medium', concept: 'aggregate',
      blurb: 'Count rows per group with GROUP BY.',
      instructions: `# Bugs per Severity

For the weekly quality report, count the bugs **per severity**.
Return two columns: the severity and the number of bugs (one row per severity, e.g. \`critical | 5\`).

\`GROUP BY column\` splits the rows into one group per distinct value; \`COUNT(*)\` then counts
the rows **in each group**. Every column in the SELECT list must either be in \`GROUP BY\` or be
inside an aggregate like \`COUNT\`.`,
      hints: [
        'Group by the `severity` column.',
        '`SELECT severity, COUNT(*) FROM bugs GROUP BY severity;`',
      ],
      solution: 'SELECT severity, COUNT(*) AS bugs FROM bugs GROUP BY severity;',
    }),
    ex({
      id: 'duplicate-emails', title: 'Duplicate Accounts', difficulty: 'medium', concept: 'validation',
      blurb: 'Case-insensitive duplicate detection with HAVING.',
      instructions: `# Duplicate Accounts

Sign-up should prevent two accounts with the same email, but someone registered twice using different
upper/lower case. Find email addresses used by **more than one user, ignoring case**.

Return the **lower-cased email** and **how many users** share it.

New tools:
- \`LOWER(email)\` turns the text into lower case, so you can group by it
- \`WHERE\` filters rows **before** grouping; \`HAVING\` filters **groups after** grouping,
  so it can use aggregates: \`HAVING COUNT(*) > 1\`

"Group by the key, keep groups with more than one row" is the standard duplicate check.`,
      hints: [
        'Group by `LOWER(email)` and select the same expression.',
        '`GROUP BY LOWER(email) HAVING COUNT(*) > 1`',
        '`SELECT LOWER(email), COUNT(*) FROM users GROUP BY LOWER(email) HAVING COUNT(*) > 1;`',
      ],
      solution: 'SELECT LOWER(email) AS email, COUNT(*) AS accounts FROM users GROUP BY LOWER(email) HAVING COUNT(*) > 1;',
    }),
    ex({
      id: 'join-reporter', title: 'Who Reported It?', difficulty: 'medium', concept: 'joins',
      blurb: 'Combine two tables with JOIN.',
      instructions: `# Who Reported It?

\`bugs.reported_by\` stores the **id** of a user, not their name. Return every bug's **title** together with the
**name** of the user who reported it.

A \`JOIN\` puts rows of two tables side by side wherever the \`ON\` condition is true.
Give each table a short alias so you can say which table a column comes from:

\`\`\`sql
SELECT b.title, u.name
FROM bugs b
JOIN users u ON ...;
\`\`\`

Complete the \`ON\` condition: which column of \`users\` matches \`bugs.reported_by\`?`,
      hints: [
        'The user\'s id is `u.id`; the bug stores it in `b.reported_by`.',
        '`SELECT b.title, u.name FROM bugs b JOIN users u ON u.id = b.reported_by;`',
      ],
      solution: 'SELECT b.title, u.name FROM bugs b JOIN users u ON u.id = b.reported_by;',
    }),

    // ------------------------------------------------------------ Advanced
    ex({
      id: 'never-run', title: 'Never Executed', difficulty: 'hard', concept: 'joins',
      blurb: 'Find rows with no match using LEFT JOIN.',
      instructions: `# Never Executed

Coverage gaps are risks. Which test cases have **never been run**?
Return their **id** and **title**.

A plain \`JOIN\` drops test cases without runs, so it can never find them. A \`LEFT JOIN\` keeps every row
from the left table even when nothing matches on the right; the right side's columns are then \`NULL\`.
Combine it with the \`IS NULL\` check you already know.

The same "LEFT JOIN ... WHERE right.id IS NULL" pattern finds **orphans** in backend testing: orders without
items, users without a profile, payments without an order.`,
      hints: [
        '`FROM test_cases tc LEFT JOIN test_runs tr ON tr.test_case_id = tc.id`',
        'Keep only the rows where the run side is empty: `WHERE tr.id IS NULL`.',
      ],
      solution: 'SELECT tc.id, tc.title FROM test_cases tc LEFT JOIN test_runs tr ON tr.test_case_id = tc.id WHERE tr.id IS NULL;',
    }),
    ex({
      id: 'pass-rate', title: 'Pass Rate per Test Case', difficulty: 'hard', concept: 'aggregate',
      blurb: 'Aggregate test runs with a conditional count.',
      instructions: `# Pass Rate per Test Case

For every test case **that has at least one run**, return its **title** and its **pass rate**:
runs with result \`'pass'\` divided by all of its runs, × 100, **rounded to 1 decimal**.

Hints for PostgreSQL:
- \`COUNT(*) FILTER (WHERE tr.result = 'pass')\` counts only passing runs
- use \`100.0\` (not \`100\`) so the division is not an integer division
- \`ROUND(value, 1)\``,
      hints: [
        'Join test_cases to test_runs and GROUP BY the test case id and title.',
        "`ROUND(100.0 * COUNT(*) FILTER (WHERE tr.result = 'pass') / COUNT(*), 1)`",
      ],
      solution: `SELECT tc.title,
       ROUND(100.0 * COUNT(*) FILTER (WHERE tr.result = 'pass') / COUNT(*), 1) AS pass_rate
FROM test_cases tc
JOIN test_runs tr ON tr.test_case_id = tc.id
GROUP BY tc.id, tc.title;`,
    }),
    ex({
      id: 'order-totals', title: 'Order Totals Check', difficulty: 'hard', concept: 'validation',
      blurb: 'Find orders whose stored total is wrong.',
      instructions: `# Order Totals Check

A customer complains they were over-charged. Validate the data:
find orders whose stored \`total\` is **not equal** to the sum of \`quantity × unit_price\` of their items.

Return the **order id**, the **stored total** and the **calculated total**.
This kind of query is a classic *database test*: it checks a business rule directly in the data,
across two tables, instead of trusting what the UI shows.`,
      hints: [
        'Join orders to order_items and group by the order.',
        'Compare after grouping with HAVING.',
        '`HAVING o.total <> SUM(oi.quantity * oi.unit_price)`',
      ],
      solution: `SELECT o.id, o.total, SUM(oi.quantity * oi.unit_price) AS calculated
FROM orders o
JOIN order_items oi ON oi.order_id = o.id
GROUP BY o.id, o.total
HAVING o.total <> SUM(oi.quantity * oi.unit_price);`,
    }),
    ex({
      id: 'latest-run-status', title: 'Currently Failing Tests', difficulty: 'hard', concept: 'windows',
      blurb: 'Pick the latest run per test case with a CTE and ROW_NUMBER().',
      instructions: `# Currently Failing Tests

A test that failed last week but passes today is fine; what matters for the release is the **latest run**.
Find the test cases whose **most recent run** did **not** pass (\`'fail'\` or \`'blocked'\`).

Return the test case **id**, its **title** and the **result of its latest run**.
"Latest" = the newest \`run_date\`; if a test case ran twice on the same day, the run with the higher \`id\` is newer.

Two new tools:
- A **window function** numbers rows inside groups without collapsing them like GROUP BY does:
  \`ROW_NUMBER() OVER (PARTITION BY test_case_id ORDER BY run_date DESC, id DESC)\` gives 1 to the newest run of each test case.
- A **CTE** (\`WITH name AS (SELECT ...)\`) names a sub-query so the main query can use it like a table.
  You need it because a window function's result cannot be used in the WHERE of the same SELECT.`,
      hints: [
        'In a CTE, select test_case_id, result and the ROW_NUMBER() from test_runs.',
        'In the main query, join the CTE to test_cases and keep `rn = 1` rows whose result is not `\'pass\'`.',
        "`WITH ranked AS (SELECT test_case_id, result, ROW_NUMBER() OVER (PARTITION BY test_case_id ORDER BY run_date DESC, id DESC) AS rn FROM test_runs) SELECT tc.id, tc.title, r.result FROM ranked r JOIN test_cases tc ON tc.id = r.test_case_id WHERE r.rn = 1 AND r.result <> 'pass';`",
      ],
      solution: `WITH ranked AS (
  SELECT test_case_id, result,
         ROW_NUMBER() OVER (PARTITION BY test_case_id ORDER BY run_date DESC, id DESC) AS rn
  FROM test_runs
)
SELECT tc.id, tc.title, r.result
FROM ranked r
JOIN test_cases tc ON tc.id = r.test_case_id
WHERE r.rn = 1 AND r.result <> 'pass';`,
    }),
    ex({
      id: 'close-resolved', title: 'Release Day Cleanup', difficulty: 'hard', concept: 'dml',
      blurb: 'Update exactly the right rows, nothing else.',
      instructions: `# Release Day Cleanup

Release 2.4 shipped on **2024-09-01**. Fixes that were in that release are now verified in production:
every bug whose status is \`'resolved'\` **and** whose \`resolved_on\` is **on or before 2024-09-01**
must get the status \`'closed'\`.
Bugs resolved *after* the release stay \`'resolved'\`, and **no other column** of any bug may change.

QA Forge verifies the side effects by reading **every column of every bug** after your statement runs.
(Your change is rolled back afterwards, so you can try as often as you like.)

Professional habit for data changes:
1. Write the \`SELECT\` with your \`WHERE\` first and check exactly which rows it returns.
2. Turn it into \`UPDATE table SET column = value WHERE ...\` with the **same** WHERE.
3. Verify afterwards (or add \`RETURNING id, status\` to the UPDATE to see what changed).

**Warning:** An \`UPDATE\` without \`WHERE\` changes **every** row. Always double-check the WHERE clause!`,
      hints: [
        "Dates compare like numbers: `resolved_on <= '2024-09-01'`.",
        "You need two conditions: `status = 'resolved' AND resolved_on <= '2024-09-01'`.",
        "`UPDATE bugs SET status = 'closed' WHERE status = 'resolved' AND resolved_on <= '2024-09-01';`",
      ],
      ordered: true,
      check: 'SELECT * FROM bugs ORDER BY id;',
      solution: "UPDATE bugs SET status = 'closed' WHERE status = 'resolved' AND resolved_on <= '2024-09-01';",
    }),
  ],
};
