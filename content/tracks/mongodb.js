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
Playwright or Jest test). Each exercise gets a fresh copy of the dataset, so experiment freely.`,
  concepts: [
    { id: 'find', title: 'find & projection', blurb: 'Filter documents, choose fields.' },
    { id: 'operators', title: 'Query operators', blurb: '$gte, $in, $nin, arrays, dot notation.' },
    { id: 'aggregation', title: 'Aggregation pipeline', blurb: '$group, $sort, $lookup.' },
    { id: 'writes', title: 'Updating documents', blurb: 'updateMany with operators.' },
    { id: 'integrity', title: 'Data integrity', blurb: 'Find orphaned references.' },
  ],
  exercises: [
    ex({
      id: 'find-critical', title: 'Critical Bugs', difficulty: 'easy', concept: 'find',
      blurb: 'Your first find() with a filter.',
      instructions: `# Critical Bugs

Return **all bug documents** whose \`severity\` is \`'critical'\`.

\`\`\`js
return db.collection('bugs').find({ field: 'value' }).toArray();
\`\`\``,
      hints: ["`db.collection('bugs').find({ severity: 'critical' }).toArray()`"],
      solution: "return db.collection('bugs').find({ severity: 'critical' }).toArray();",
    }),
    ex({
      id: 'projection', title: 'Just the Essentials', difficulty: 'easy', concept: 'find',
      blurb: 'Return only some fields with a projection.',
      instructions: `# Just the Essentials

For a dashboard, return only the **title** and **status** of every **open** bug, without \`_id\`.

\`\`\`js
db.collection('x').find(filter, { projection: { _id: 0, fieldA: 1 } })
\`\`\``,
      hints: ["`{ projection: { _id: 0, title: 1, status: 1 } }`"],
      solution: "return db.collection('bugs').find({ status: 'open' }, { projection: { _id: 0, title: 1, status: 1 } }).toArray();",
    }),
    ex({
      id: 'operators', title: 'High Priority, Not Done', difficulty: 'medium', concept: 'operators',
      blurb: 'Comparison operators $gte and $nin.',
      instructions: `# High Priority, Not Done

Return the full documents of bugs with **priority 8 or higher** whose status is **neither**
\`'resolved'\` **nor** \`'closed'\`.

Useful operators: \`$gte\` (greater than or equal) and \`$nin\` (not in a list).`,
      hints: ["`{ priority: { $gte: 8 }, status: { $nin: ['resolved', 'closed'] } }`"],
      solution: "return db.collection('bugs').find({ priority: { $gte: 8 }, status: { $nin: ['resolved', 'closed'] } }).toArray();",
    }),
    ex({
      id: 'array-tags', title: 'Tagged Bugs', difficulty: 'medium', concept: 'operators',
      blurb: 'Query array fields with $in.',
      instructions: `# Tagged Bugs

Bugs have a \`tags\` array. Return all bugs tagged \`'accessibility'\` **or** \`'security'\`.

When you query an array field, MongoDB matches documents where **any element** matches.`,
      hints: ["`{ tags: { $in: ['accessibility', 'security'] } }`"],
      solution: "return db.collection('bugs').find({ tags: { $in: ['accessibility', 'security'] } }).toArray();",
    }),
    ex({
      id: 'nested', title: 'Mobile Team Reports', difficulty: 'medium', concept: 'operators',
      blurb: 'Dot notation for nested documents.',
      instructions: `# Mobile Team Reports

Each bug embeds its reporter: \`reporter: { name: 'Chloe Martin', team: 'mobile' }\`.
Return all bugs reported by someone from the **mobile** team.

Use *dot notation* (in quotes): \`{ 'reporter.team': '...' }\`.`,
      hints: ["`find({ 'reporter.team': 'mobile' })`"],
      solution: "return db.collection('bugs').find({ 'reporter.team': 'mobile' }).toArray();",
    }),
    ex({
      id: 'count-open', title: 'How Many Open?', difficulty: 'easy', concept: 'find',
      blurb: 'Count documents instead of returning them.',
      instructions: `# How Many Open?

Return a **number**: how many bugs have status \`'open'\`?

Use \`countDocuments(filter)\`. It returns a Promise of a number.`,
      hints: ["`return db.collection('bugs').countDocuments({ status: 'open' });`"],
      solution: "return db.collection('bugs').countDocuments({ status: 'open' });",
    }),
    ex({
      id: 'group-module', title: 'Bugs per Module', difficulty: 'hard', concept: 'aggregation',
      blurb: '$group and $sort in an aggregation pipeline.',
      instructions: `# Bugs per Module

Count bugs **per module**. Return documents like \`{ _id: 'checkout', count: 4 }\`,
sorted by **count (highest first)**, then by **_id A → Z**. Order matters.

\`\`\`js
db.collection('bugs').aggregate([
  { $group: { _id: '$someField', count: { $sum: 1 } } },
  { $sort: { ... } },
]).toArray()
\`\`\``,
      hints: ["`{ $group: { _id: '$module', count: { $sum: 1 } } }`", '`{ $sort: { count: -1, _id: 1 } }`'],
      ordered: true,
      solution: "return db.collection('bugs').aggregate([{ $group: { _id: '$module', count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }]).toArray();",
    }),
    ex({
      id: 'close-resolved', title: 'Release Day Cleanup', difficulty: 'medium', concept: 'writes',
      blurb: 'updateMany with $set.',
      instructions: `# Release Day Cleanup

Set \`status\` to \`'closed'\` for every bug whose status is \`'resolved'\`.

QA Forge verifies by reading all statuses afterwards. (You work on a copy: experiment freely.)

\`\`\`js
await db.collection('bugs').updateMany(filter, { $set: { field: value } });
\`\`\``,
      hints: ["`updateMany({ status: 'resolved' }, { $set: { status: 'closed' } })`"],
      starter: `// Change the data. The checker reads every bug's status afterwards.
await db.collection('bugs').updateMany({ /* filter */ }, { $set: { /* changes */ } });
`,
      ordered: true,
      check: "return db.collection('bugs').find({}, { projection: { status: 1 } }).sort({ _id: 1 }).toArray();",
      solution: "await db.collection('bugs').updateMany({ status: 'resolved' }, { $set: { status: 'closed' } });",
    }),
    ex({
      id: 'orphan-runs', title: 'Orphaned Test Runs', difficulty: 'hard', concept: 'integrity',
      blurb: '$lookup to find broken references.',
      instructions: `# Orphaned Test Runs

MongoDB does not enforce foreign keys, so broken references can sneak in.
Find all **test runs whose \`testCaseId\` does not match any test case**.

Return an **array of their \`_id\` strings**, e.g. \`['RUN-99']\`.

\`$lookup\` joins another collection into an array field; an empty array means "no match".`,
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
  ],
};
