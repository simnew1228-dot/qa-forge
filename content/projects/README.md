# Guided projects

A project is a realistic product that the learner tests end to end, following the real QA
workflow: **Plan → Design → Execute → Report**. The project page in the app draws it visually:
a pipeline of the four stages, the product brief, a *living test plan* that fills in as planning
steps are completed, a *test-case board*, a *bug list* and a *summary dashboard* with charts.

Projects reuse the exercise kinds of the tracks (`quiz`, `sql`, `mongo`, `implement`,
`playwright`), so grading, progress, unlocking (one step at a time) and the self-test all work the same.

## File shape (`content/projects/<id>.js`)

```js
module.exports = {
  id, type: 'project',
  kindLabel: 'Web UI' | 'Mobile UI' | 'API service' | 'Web + API' | 'Data & backend',
  level: 'Beginner' | 'Intermediate' | 'Advanced',
  title, logo: 'icon:<lucide name>', color, langs: [...],   // langs: what the steps use, e.g. ['quiz','sql','mongodb','javascript','python']
  blurb, about,                                            // about: markdown, what the learner will do
  product: {
    name, tagline, platform,                               // platform e.g. 'Web (desktop and mobile browsers)'
    description,                                           // markdown: what the product does, who uses it
    features: ['...'],                                     // bullet list shown on the brief
    userStories: [{ as, want, so, acceptance: ['...'] }],  // shown as story cards
  },
  data: { tables: ['...'], collections: ['...'] },         // names shown on the "Data you will test" panel
  concepts: [ { id: 'plan', ... }, { id: 'design', ... }, { id: 'execute', ... }, { id: 'report', ... } ],
  exercises: [ /* steps, in stage order plan → design → execute → report */ ],
};
```

Every step has `stage` (and `concept` equal to `stage`) and may have an `artifact`, shown on
the project page once the step is completed:

| stage | artifact | where it appears |
|---|---|---|
| plan | `{ section: 'Scope', md: '...' }` | a section of the living test plan |
| design | `{ testCases: [{ id: 'TC-01', title, priority: 'High', type: 'Functional' }] }` | rows on the test-case board (status "Not run") |
| execute | `{ results: [{ id: 'TC-01', status: 'pass' }], bugs: [{ id: 'BUG-1', title, severity: 'Critical', priority: 'High', steps, expected, actual }] }` | statuses on the board, bug cards |
| report | `{ section: 'Summary', md: '...' }` | a section of the final report |

Database steps must use the project's own dataset: `seedSql` (a PostgreSQL script with
`CREATE TABLE` + `INSERT`, run in a fresh schema for every attempt) on `sql` steps and
`seedMongo` (`{ collection: [docs] }`) on `mongo` steps. Every project practises both databases.
Plant realistic defects in the data (duplicates, orphans, wrong totals, invalid states) so the
execution steps find real bugs.

## Source documents (`docs`)

Real QA work starts from documents, so every project ships at least 4 realistic source documents
for its product, shown on the project's **Documents** tab next to a plain-language translation:

```js
docs: [{
  id: 'brd-transfers', type: 'BRD',             // BRD, FSD, User story, Wireframe, API contract, Data dictionary,
                                                //   Sequence diagram, Compliance, Security, Fee matrix, Batch schedule,
                                                //   Incident report, Test data guideline, ...
  title: 'Domestic transfers (BRD section 4.2)',
  md: '...',                                    // the document excerpt as it would really look (numbered rules, tables, YAML...)
  plain: ['When ..., the app must ...', ...],   // one plain sentence per rule: what it really means
  tests: ['Transfer exactly the daily limit: accepted', ...],  // test ideas the document leads to
  unlockedBy: 'step-id',                        // the step that practises reading it; plain + tests stay hidden until it is done
}]
```

At least one **plan** step must teach the reading method on these documents: quiz questions
can show an excerpt with `doc` (markdown) and `docTitle`, and ask which plain sentence is correct,
what is ambiguous or missing (the question to ask the analyst), and which test case it implies.
