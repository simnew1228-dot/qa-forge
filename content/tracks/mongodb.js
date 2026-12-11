'use strict';

const COLLECTIONS = `**Collections in \`qa_shop\`** (browse them in *Playground → MongoDB*):

| Collection | Example document |
|---|---|
| \`bugs\` | \`{ _id: 'BUG-1', title, severity, status, module, priority: 9, tags: ['ui'], reporter: { name, team }, createdOn: '2024-09-02', resolvedOn: null }\` |
| \`test_cases\` | \`{ _id: 'TC-1', title, module, priority: 'P1', automated: true }\` |
| \`test_runs\` | \`{ _id: 'RUN-1', testCaseId: 'TC-1', date, result: 'pass', durationMs, env: { browser, os } }\` |
| \`users\` | \`{ _id: 'U-1', name, email, role, team, joinedOn }\` |
| \`products\` | \`{ _id: 'P-1', name, category, price, stock }\` |
| \`orders\` | \`{ _id: 'O-101', userId: 'U-1', status, total, items: [{ productId, quantity, unitPrice }] }\` |`;

const STARTER = `// \`db\` is connected to a fresh copy of the qa_shop database.
// Return the result (await is allowed). A cursor is converted with .toArray() for you.
return db.collection('bugs').find({}).toArray();
`;

const ex = ({ starter, ...o }) => ({ kind: 'mongo', ...o, starter: { mongodb: starter || STARTER }, instructions: `${o.instructions}\n\n${COLLECTIONS}` });

module.exports = {
  id: 'mongodb',
  title: 'NoSQL with MongoDB',
  logo: 'mongodb',
  color: '#47A248',
  langs: ['mongodb'],
  blurb: 'Query documents, nested fields and arrays, and validate NoSQL data.',
  about: `Many modern apps store data as JSON-like **documents** in MongoDB instead of tables.
Testers need to read and verify that data too. QA Forge runs a **real MongoDB server** locally.

You write JavaScript using the official **MongoDB Node.js driver** (the same API you'd use in a
Playwright or Jest test). Each exercise gets a fresh copy of the dataset, so experiment freely.

The track starts from zero (your very first query) and ends with the checks a backend tester
runs for real: aggregation reports, broken references, wrong totals and verifying updates.`,
  concepts: [
    { id: 'find', title: 'find & projection', blurb: 'Read documents, filter them, choose fields.' },
    { id: 'sorting', title: 'Sort, limit & count', blurb: 'Order results, take the top N, count matches.' },
    { id: 'operators', title: 'Query operators', blurb: '$gte, $nin and distinct values.' },
    { id: 'arrays', title: 'Nested fields & arrays', blurb: 'Dot notation, $in on arrays, $elemMatch.' },
    { id: 'aggregation', title: 'Aggregation pipeline', blurb: '$group, $sort, $unwind.' },
    { id: 'integrity', title: 'Data integrity', blurb: 'Recompute totals, find orphaned references.' },
    { id: 'writes', title: 'Updating documents', blurb: 'updateMany and checking its side effects.' },
  ],
  exercises: [
    // ------------------------------------------------------------ Beginner
    ex({
      id: 'find-all', title: 'Your First Query', difficulty: 'easy', concept: 'find',
      blurb: 'Read every document in a collection.',
      instructions: `# Your First Query

A MongoDB database stores data as **documents**: small JSON-like objects with named fields.
Documents of the same kind live together in a **collection** (like a folder of files).

One document in the \`products\` collection looks like this:

\`\`\`js
{ _id: 'P-1', name: 'Rubber Duck', category: 'debugging', price: 7.5, stock: 120 }
\`\`\`

**Your task:** return **every document** in the \`products\` collection.

The starter code already contains the whole query. It reads like a sentence:

\`\`\`js
return db.collection('products')   // in the products collection...
  .find({})                        // ...find documents; {} means "no filter, give me all"
  .toArray();                      // ...and collect them into an array
\`\`\`

The only thing you have to change is the collection name: replace \`COLLECTION_NAME\` with
\`products\` (keep the quotes), then press **Run**.

Expected result: an array of all 8 products, starting like this:

\`\`\`js
[
  { _id: 'P-1', name: 'Rubber Duck', category: 'debugging', price: 7.5, stock: 120 },
  { _id: 'P-2', name: 'Bug Spray', category: 'debugging', price: 4.99, stock: 0 },
  ...
]
\`\`\``,
      hints: [
        'Only the text between the quotes in `db.collection(...)` needs to change.',
        'Collection names are case sensitive: use `products`, all lowercase.',
        "`return db.collection('products').find({}).toArray();`",
      ],
      starter: `// Your first query! Replace COLLECTION_NAME below with: products
// (keep the quotes), then press Run.
return db.collection('COLLECTION_NAME').find({}).toArray();
`,
      solution: "return db.collection('products').find({}).toArray();",
    }),
    ex({
      id: 'find-critical', title: 'Critical Bugs', difficulty: 'easy', concept: 'find',
      blurb: 'Your first find() with a filter.',
      instructions: `# Critical Bugs

In the last exercise \`find({})\` returned **everything**. Now you'll pass a **filter**: an object
that says which documents you want. A filter \`{ field: 'value' }\` keeps only documents whose
\`field\` equals \`'value'\`.

A document in the \`bugs\` collection looks like this (some fields shortened):

\`\`\`js
{ _id: 'BUG-1', title: 'Login button unresponsive on Safari', severity: 'critical',
  status: 'open', module: 'auth', priority: 9, ... }
\`\`\`

**Your task:** return **all bug documents** whose \`severity\` is \`'critical'\`.

\`\`\`js
return db.collection('bugs').find({ field: 'value' }).toArray();
\`\`\`

Expected result: the full documents of the critical bugs only, for example:

\`\`\`js
[
  { _id: 'BUG-1', title: 'Login button unresponsive on Safari', severity: 'critical', ... },
  { _id: 'BUG-2', title: 'Cart total ignores quantity', severity: 'critical', ... },
  ...
]
\`\`\``,
      hints: [
        'Type the filter between the curly braces of `find({ })`. The field is `severity`.',
        "Text values need quotes: `'critical'`.",
        "`db.collection('bugs').find({ severity: 'critical' }).toArray()`",
      ],
      starter: `// Type your filter between the curly braces of find({ }).
return db.collection('bugs').find({ /* type your filter here */ }).toArray();
`,
      solution: "return db.collection('bugs').find({ severity: 'critical' }).toArray();",
    }),
    ex({
      id: 'projection', title: 'Just the Essentials', difficulty: 'easy', concept: 'find',
      blurb: 'Return only some fields with a projection.',
      instructions: `# Just the Essentials

Bug documents have many fields, but a dashboard often needs only a few. A **projection** is a
second argument to \`find\` that lists the fields to keep:

\`\`\`js
db.collection('x').find(filter, { projection: { _id: 0, fieldA: 1, fieldB: 1 } })
\`\`\`

\`1\` means "include this field". \`_id\` is always included unless you say \`_id: 0\`.

**Your task:** return only the **title** and **status** of every **open** bug
(status \`'open'\`), **without** \`_id\`.

Expected result: small documents with exactly two fields, for example:

\`\`\`js
[
  { title: 'Login button unresponsive on Safari', status: 'open' },
  { title: 'Typo on checkout page', status: 'open' },
  ...
]
\`\`\``,
      hints: [
        "The filter is the same idea as last time: `{ status: 'open' }`.",
        'The projection goes in the second object: `{ projection: { ... } }`. Remember `_id: 0`.',
        "`find({ status: 'open' }, { projection: { _id: 0, title: 1, status: 1 } })`",
      ],
      starter: `// find(filter, { projection: { ... } })
// Type the filter in the first { }, and the fields to keep in the projection.
return db.collection('bugs').find({ /* filter */ }, { projection: { /* fields */ } }).toArray();
`,
      solution: "return db.collection('bugs').find({ status: 'open' }, { projection: { _id: 0, title: 1, status: 1 } }).toArray();",
    }),
    ex({
      id: 'sort-limit', title: 'Most Expensive Products', difficulty: 'easy', concept: 'sorting',
      blurb: 'Order results with sort() and keep the top N with limit().',
      instructions: `# Most Expensive Products

A \`find\` result can be **sorted** and **cut short** before you collect it:

\`\`\`js
db.collection('x').find(filter, options)
  .sort({ field: -1 })   // -1 = highest first, 1 = lowest first
  .limit(2)              // keep only the first 2
  .toArray()
\`\`\`

**Your task:** return the **name** and **price** of the **3 most expensive products**,
most expensive first. The starter code already has the projection; add \`.sort(...)\` and
\`.limit(...)\` where the comment says.

Products look like \`{ _id: 'P-5', name: 'Mechanical Keyboard', category: 'hardware', price: 89.99, stock: 12 }\`.

Expected result: exactly 3 documents, **in this order** (order is checked):

\`\`\`js
[
  { name: 'Mechanical Keyboard', price: 89.99 },
  { name: '...', price: ... },   // second most expensive
  { name: '...', price: ... },   // third most expensive
]
\`\`\``,
      hints: [
        'Sort by the `price` field, highest first: that is `-1`.',
        'Put `.sort({ ... })` and then `.limit(3)` between `.find(...)` and `.toArray()`.',
        "`.find({}, { projection: { _id: 0, name: 1, price: 1 } }).sort({ price: -1 }).limit(3).toArray()`",
      ],
      starter: `return db.collection('products')
  .find({}, { projection: { _id: 0, name: 1, price: 1 } })
  // type .sort(...) and .limit(...) on this line
  .toArray();
`,
      ordered: true,
      solution: "return db.collection('products').find({}, { projection: { _id: 0, name: 1, price: 1 } }).sort({ price: -1 }).limit(3).toArray();",
    }),
    ex({
      id: 'count-open', title: 'How Many Open?', difficulty: 'easy', concept: 'sorting',
      blurb: 'Count documents instead of returning them.',
      instructions: `# How Many Open?

Testers often need just a **number**: "how many open bugs are there before the release?"
Instead of \`find\`, use \`countDocuments(filter)\`. It takes the same filters you already know
and returns a single number.

\`\`\`js
return db.collection('x').countDocuments({ field: 'value' });
\`\`\`

**Your task:** return **how many bugs** have status \`'open'\`.

Expected result: a single number such as \`3\` (not an array, not documents).`,
      hints: [
        'The filter is the one you used in *Just the Essentials*.',
        'No `.toArray()` this time: `countDocuments` already returns a number.',
        "`return db.collection('bugs').countDocuments({ status: 'open' });`",
      ],
      starter: `// countDocuments(filter) returns a number. Type the filter between the braces.
return db.collection('bugs').countDocuments({ /* type your filter here */ });
`,
      solution: "return db.collection('bugs').countDocuments({ status: 'open' });",
    }),

    // ------------------------------------------------------------ Intermediate
    ex({
      id: 'operators', title: 'High Priority, Not Done', difficulty: 'medium', concept: 'operators',
      blurb: 'Comparison operators $gte and $nin.',
      instructions: `# High Priority, Not Done

So far every filter checked "equals". **Query operators** start with \`$\` and express other
conditions. Putting two fields in one filter means **both** must match (AND).

\`\`\`js
{ priority: { $gte: 5 } }                 // priority >= 5   ($gt, $lt, $lte also exist)
{ status: { $nin: ['a', 'b'] } }          // status is NOT 'a' and NOT 'b'
\`\`\`

**Your task:** return the full documents of bugs with **priority 8 or higher** whose status is
**neither** \`'resolved'\` **nor** \`'closed'\`. These are the bugs that block a release.`,
      hints: [
        'Two conditions, one filter object: `{ priority: ..., status: ... }`.',
        "`{ priority: { $gte: 8 }, status: { $nin: ['resolved', 'closed'] } }`",
      ],
      solution: "return db.collection('bugs').find({ priority: { $gte: 8 }, status: { $nin: ['resolved', 'closed'] } }).toArray();",
    }),
    ex({
      id: 'nested', title: 'Mobile Team Reports', difficulty: 'medium', concept: 'arrays',
      blurb: 'Dot notation for nested documents.',
      instructions: `# Mobile Team Reports

Documents can contain other documents. Each bug embeds its reporter:

\`\`\`js
{ _id: 'BUG-2', ..., reporter: { name: 'Chloe Martin', team: 'mobile' } }
\`\`\`

**Your task:** return all bugs reported by someone from the **mobile** team.

Use *dot notation* to reach inside: \`{ 'reporter.team': '...' }\`. The quotes around the field
name are required because of the dot.`,
      hints: [
        "Filtering on `{ reporter: { team: 'mobile' } }` does NOT work: it would need the whole embedded document to match exactly.",
        "`find({ 'reporter.team': 'mobile' })`",
      ],
      solution: "return db.collection('bugs').find({ 'reporter.team': 'mobile' }).toArray();",
    }),
    ex({
      id: 'array-tags', title: 'Tagged Bugs', difficulty: 'medium', concept: 'arrays',
      blurb: 'Query array fields with $in.',
      instructions: `# Tagged Bugs

Bugs have a \`tags\` array, e.g. \`tags: ['ui', 'accessibility']\`.
Return all bugs tagged \`'accessibility'\` **or** \`'security'\`.

When you query an array field, MongoDB matches documents where **any element** matches.
So \`{ tags: 'ui' }\` already finds every bug that has \`'ui'\` among its tags.
\`$in\` takes a list of values and matches if the field (or any array element) equals one of them.`,
      hints: [
        'This is a single condition on the `tags` field with a list of two values.',
        "`{ tags: { $in: ['accessibility', 'security'] } }`",
      ],
      solution: "return db.collection('bugs').find({ tags: { $in: ['accessibility', 'security'] } }).toArray();",
    }),
    ex({
      id: 'elem-match', title: 'Bulk Buys of Pricey Items', difficulty: 'medium', concept: 'arrays',
      blurb: '$elemMatch: several conditions on the same array element.',
      instructions: `# Bulk Buys of Pricey Items

Orders store their line items in an array:

\`\`\`js
{ _id: 'O-103', userId: 'U-3', status: 'shipped', total: 31.9,
  items: [ { productId: 'P-3', quantity: 1, unitPrice: 12 },
           { productId: 'P-6', quantity: 2, unitPrice: 9.95 } ] }
\`\`\`

The finance team wants orders where **one single line item** has **quantity 2 or more AND
unitPrice 10 or more**. Return those full order documents.

**The trap:** \`{ 'items.quantity': { $gte: 2 }, 'items.unitPrice': { $gte: 10 } }\` checks each
condition against *any* element, so it also matches \`O-103\` above (quantity 2 comes from one
item, price 12 from another). That is a classic false positive in a test query.

\`$elemMatch\` requires **one element** to satisfy all conditions:

\`\`\`js
{ arrayField: { $elemMatch: { a: ..., b: ... } } }
\`\`\``,
      hints: [
        'Inside `$elemMatch`, use the element field names directly (`quantity`, not `items.quantity`).',
        "`{ items: { $elemMatch: { quantity: { $gte: 2 }, unitPrice: { $gte: 10 } } } }`",
      ],
      solution: "return db.collection('orders').find({ items: { $elemMatch: { quantity: { $gte: 2 }, unitPrice: { $gte: 10 } } } }).toArray();",
    }),
    ex({
      id: 'distinct-modules', title: 'Modules Needing Attention', difficulty: 'medium', concept: 'operators',
      blurb: 'distinct() returns each value only once.',
      instructions: `# Modules Needing Attention

The test lead wants a list of the **modules that have at least one open bug**, each module
listed **once**. Several open bugs are in \`auth\`, but \`'auth'\` must appear only one time.

\`distinct(field, filter)\` returns the unique values of a field among the documents that match
the filter:

\`\`\`js
return db.collection('x').distinct('someField', { other: 'value' });
\`\`\`

**Your task:** return an **array of module names** (strings) of bugs with status \`'open'\`,
e.g. \`['auth', ...]\`.`,
      hints: [
        "The field is `'module'` and the filter is `{ status: 'open' }`.",
        "`return db.collection('bugs').distinct('module', { status: 'open' });`",
      ],
      solution: "return db.collection('bugs').distinct('module', { status: 'open' });",
    }),

    // ------------------------------------------------------------ Advanced
    ex({
      id: 'group-module', title: 'Bugs per Module', difficulty: 'hard', concept: 'aggregation',
      blurb: '$group and $sort in an aggregation pipeline.',
      instructions: `# Bugs per Module

\`find\` returns documents as they are. An **aggregation pipeline** transforms them in stages,
like an assembly line: each stage receives the output of the previous one.

Count bugs **per module**. Return documents like \`{ _id: 'checkout', count: 4 }\`,
sorted by **count (highest first)**, then by **_id A → Z**. Order matters.

\`\`\`js
db.collection('bugs').aggregate([
  { $group: { _id: '$someField', count: { $sum: 1 } } },
  { $sort: { ... } },
]).toArray()
\`\`\`

In \`$group\`, \`_id\` is the grouping key, and \`'$module'\` (with a \`$\`) means "the value of
the module field". \`{ $sum: 1 }\` adds 1 per document.`,
      hints: [
        "`{ $group: { _id: '$module', count: { $sum: 1 } } }`",
        '`{ $sort: { count: -1, _id: 1 } }`',
      ],
      ordered: true,
      solution: "return db.collection('bugs').aggregate([{ $group: { _id: '$module', count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }]).toArray();",
    }),
    ex({
      id: 'unwind-sales', title: 'Units Sold per Product', difficulty: 'hard', concept: 'aggregation',
      blurb: '$match, $unwind and $group over an array of line items.',
      instructions: `# Units Sold per Product

The inventory report must show how many units of each product were sold. Quantities live
inside each order's \`items\` array, so you first need **one document per line item**.

\`$unwind\` does exactly that: an order with 2 items becomes 2 documents, each with a single
\`items\` object instead of an array.

\`\`\`js
{ _id: 'O-101', status: 'delivered', items: { productId: 'P-1', quantity: 2, unitPrice: 7.5 } }
{ _id: 'O-101', status: 'delivered', items: { productId: 'P-4', quantity: 3, unitPrice: 3.25 } }
\`\`\`

**Your task:** ignoring **cancelled** orders, return the total units sold per product as
\`{ _id: 'P-4', unitsSold: 13 }\`, sorted by **unitsSold (highest first)**, then **_id A → Z**.
Order matters. A product that was only in cancelled orders does not appear.

Pipeline plan: \`$match\` → \`$unwind\` → \`$group\` → \`$sort\`.`,
      hints: [
        "Start with `{ $match: { status: { $ne: 'cancelled' } } }`, then `{ $unwind: '$items' }`.",
        "Group on the nested field: `{ $group: { _id: '$items.productId', unitsSold: { $sum: '$items.quantity' } } }`.",
        'Finish with `{ $sort: { unitsSold: -1, _id: 1 } }`.',
      ],
      starter: `// Build the pipeline stage by stage. Run it after each stage to see what it produces.
return db.collection('orders').aggregate([
  // { $match: ... },
]).toArray();
`,
      ordered: true,
      solution: `return db.collection('orders').aggregate([
  { $match: { status: { $ne: 'cancelled' } } },
  { $unwind: '$items' },
  { $group: { _id: '$items.productId', unitsSold: { $sum: '$items.quantity' } } },
  { $sort: { unitsSold: -1, _id: 1 } },
]).toArray();`,
    }),
    ex({
      id: 'order-totals', title: 'Totals That Do Not Add Up', difficulty: 'hard', concept: 'integrity',
      blurb: 'Recompute order totals from line items and find mismatches.',
      instructions: `# Totals That Do Not Add Up

Each order stores a \`total\`, and also its line items. MongoDB does not keep the two in sync:
if the app has a bug, the stored total can be wrong. A backend tester checks this.

**Your task:** find every order whose stored \`total\` is **not equal** to the sum of
\`quantity × unitPrice\` over its \`items\`. Return an **array of their \`_id\` strings**,
e.g. \`['O-999']\`.

Money in floating point is tricky (\`0.1 + 0.2\` gives \`0.30000000000000004\`), so **round
the computed sum to 2 decimals** before comparing.

Useful tools:
- \`$unwind\` and \`$group\` (as in *Units Sold per Product*), with \`{ $first: '$total' }\` to keep the stored total
- \`{ $multiply: [a, b] }\` and \`{ $round: [value, 2] }\`
- \`{ $match: { $expr: { $ne: [a, b] } } }\` to compare two fields of the same document

(Computing it in JavaScript after \`find()\` is also a valid approach, as long as you round.)`,
      hints: [
        "`{ $unwind: '$items' }`, then group by `'$_id'` with `total: { $first: '$total' }` and `computed: { $sum: { $multiply: ['$items.quantity', '$items.unitPrice'] } }`.",
        "`{ $match: { $expr: { $ne: [{ $round: ['$computed', 2] }, '$total'] } } }`",
        'Finish with `.map((o) => o._id)` on the array returned by `.toArray()`.',
      ],
      solution: `const rows = await db.collection('orders').aggregate([
  { $unwind: '$items' },
  { $group: {
    _id: '$_id',
    total: { $first: '$total' },
    computed: { $sum: { $multiply: ['$items.quantity', '$items.unitPrice'] } },
  } },
  { $match: { $expr: { $ne: [{ $round: ['$computed', 2] }, '$total'] } } },
]).toArray();
return rows.map((o) => o._id);`,
    }),
    ex({
      id: 'orphan-runs', title: 'Orphaned Test Runs', difficulty: 'hard', concept: 'integrity',
      blurb: '$lookup to find broken references.',
      instructions: `# Orphaned Test Runs

MongoDB does not enforce foreign keys, so broken references can sneak in.
Find all **test runs whose \`testCaseId\` does not match any test case**.

Return an **array of their \`_id\` strings**, e.g. \`['RUN-99']\`.

\`$lookup\` joins another collection into an array field; an empty array means "no match".

\`\`\`js
{ $lookup: { from: 'otherCollection', localField: 'myField', foreignField: '_id', as: 'joined' } }
\`\`\``,
      hints: [
        "`{ $lookup: { from: 'test_cases', localField: 'testCaseId', foreignField: '_id', as: 'tc' } }`",
        "`{ $match: { tc: { $size: 0 } } }`, then `.map((r) => r._id)`",
      ],
      solution: `const runs = await db.collection('test_runs').aggregate([
  { $lookup: { from: 'test_cases', localField: 'testCaseId', foreignField: '_id', as: 'tc' } },
  { $match: { tc: { $size: 0 } } },
]).toArray();
return runs.map((r) => r._id);`,
    }),
    ex({
      id: 'close-resolved', title: 'Release Day Cleanup', difficulty: 'hard', concept: 'writes',
      blurb: 'updateMany with $set, without side effects on other documents.',
      instructions: `# Release Day Cleanup

The release has shipped. For every bug whose status is \`'resolved'\`:
- set \`status\` to \`'closed'\`
- add a new field \`closedOn: '2024-09-10'\`

**No other bug may change.** Bugs that were already \`'closed'\` before today keep no
\`closedOn\` field, and open bugs stay exactly as they were.

QA Forge verifies by reading \`status\` and \`closedOn\` of **every** bug afterwards, the way a
good test checks both the intended change and the absence of side effects.
(You work on a copy: experiment freely.)

\`\`\`js
await db.collection('bugs').updateMany(filter, { $set: { fieldA: valueA, fieldB: valueB } });
\`\`\`

Tip: before writing, run your filter with \`countDocuments\` to see how many bugs it would touch.
After writing, \`updateMany\` returns \`{ matchedCount, modifiedCount }\`, which you can check too.`,
      hints: [
        "The filter selects only resolved bugs: `{ status: 'resolved' }`. An empty filter `{}` would update every bug.",
        "Both changes go in one `$set`: `{ $set: { status: 'closed', closedOn: '2024-09-10' } }`.",
        "`await db.collection('bugs').updateMany({ status: 'resolved' }, { $set: { status: 'closed', closedOn: '2024-09-10' } });`",
      ],
      starter: `// Change the data. The checker reads every bug's status and closedOn afterwards.
await db.collection('bugs').updateMany({ /* filter */ }, { $set: { /* changes */ } });
`,
      ordered: true,
      check: "return db.collection('bugs').find({}, { projection: { status: 1, closedOn: 1 } }).sort({ _id: 1 }).toArray();",
      solution: "await db.collection('bugs').updateMany({ status: 'resolved' }, { $set: { status: 'closed', closedOn: '2024-09-10' } });",
    }),
  ],
};
