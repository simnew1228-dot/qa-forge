'use strict';
/**
 * The QA Engineer roadmap. Each main node sits on the central path; its
 * subtopics branch to the left and right. `practice` links to exercises.
 * Resource types: official | article | video | course | tool.
 */

const R = (type, title, url) => ({ type, title, url });
const P = (track, exercise) => ({ track, exercise });

const node = (id, title, content, { resources = [], practice = [], left = [], right = [] } = {}) =>
  ({ id, title, content, resources, practice, left, right });
const sub = (id, title, content, resources = [], practice = []) => ({ id, title, content, resources, practice });

module.exports = {
  title: 'QA Engineer',
  subtitle: 'Step-by-step guide to becoming a job-ready QA / Test Automation Engineer',
  nodes: [
    node('intro', 'What is QA?', `**Quality Assurance** is everything a team does to make sure software does what users need, reliably.
A QA engineer finds problems *before* users do, and helps the team prevent them in the first place.

Day to day you will read requirements, design test cases, explore the product, report bugs clearly,
and automate repetitive checks so the team can release often with confidence.`, {
      resources: [
        R('article', 'roadmap.sh: QA Roadmap (the inspiration for this path)', 'https://roadmap.sh/qa'),
        R('official', 'ISTQB Glossary of testing terms', 'https://glossary.istqb.org/'),
        R('article', 'Ministry of Testing: community & articles', 'https://www.ministryoftesting.com/'),
      ],
      left: [
        sub('qa-qc-testing', 'QA vs QC vs Testing', `- **Quality Assurance (QA)**: *process*-oriented. Prevent defects (reviews, standards, good habits).
- **Quality Control (QC)**: *product*-oriented. Detect defects in what was built.
- **Testing**: the activity of evaluating the product to find defects and gather information about quality.

In job titles these words are often mixed. What matters is: you help the team ship quality.`),
        sub('defects', 'Error, Defect, Failure', `A human makes an **error** (mistake) → it creates a **defect** (bug) in the code or docs →
when that code runs, it may cause a **failure** that users see.

Not every defect causes a failure (the code may never run), and some failures come from the environment, not the code.`),
      ],
      right: [
        sub('why-testing', 'Why testing matters', `Bugs found late are expensive: a requirement mistake found in production can cost **100×** more to fix than one caught in review.
Testing reduces risk, builds confidence, and gives the team fast feedback. It never *proves* there are no bugs.`),
        sub('seven-principles', '7 Testing Principles', `1. Testing shows the presence of defects, not their absence
2. Exhaustive testing is impossible → prioritise by risk
3. Early testing saves time and money (*shift-left*)
4. Defects cluster together
5. The pesticide paradox: repeated tests stop finding new bugs
6. Testing is context dependent
7. Absence-of-errors is a fallacy: a bug-free product nobody needs is still a failure`,
        [R('official', 'ISTQB Foundation Level syllabus', 'https://www.istqb.org/certifications/certified-tester-foundation-level')]),
      ],
    }),

    node('sdlc', 'SDLC & STLC', `The **Software Development Life Cycle** describes how software goes from idea to production.
The **Software Testing Life Cycle** is the testing work inside it. Knowing both tells you *when* to test what.`, {
      resources: [R('article', 'Atlassian: Agile guide', 'https://www.atlassian.com/agile'), R('official', 'The Scrum Guide', 'https://scrumguides.org/')],
      left: [
        sub('waterfall', 'Waterfall & V-Model', `Waterfall runs phases in order: requirements → design → build → test → release.
The **V-Model** pairs every development phase with a test level (requirements ↔ acceptance tests, design ↔ integration tests, code ↔ unit tests).`),
        sub('agile', 'Agile & Scrum', `Agile teams deliver small increments every 1–4 weeks (*sprints*). Testers join from day one:
refining user stories, defining **acceptance criteria**, testing during the sprint, and automating regression checks.
Key ceremonies: planning, daily stand-up, review, retrospective.`),
      ],
      right: [
        sub('stlc', 'STLC phases', `1. Requirement analysis: what can be tested? what is unclear?
2. Test planning: scope, approach, risks, schedule
3. Test case design
4. Test environment setup
5. Test execution & bug reporting
6. Test closure: report, lessons learned`),
        sub('shift-left', 'Shift-left testing', `Move testing earlier: review requirements, pair with developers, write unit and API tests, run checks on every commit.
The earlier a bug is found, the cheaper it is.`),
      ],
    }),

    node('test-levels', 'Test Levels & Types', `Tests differ in **scope** (levels) and in **what they check** (types). A healthy strategy mixes them.`, {
      resources: [R('article', 'Martin Fowler: The Practical Test Pyramid', 'https://martinfowler.com/articles/practical-test-pyramid.html')],
      practice: [P('python', 'hello-qa'), P('javascript', 'hello-qa')],
      left: [
        sub('levels', 'Unit → Integration → System → Acceptance', `- **Unit**: one function/class in isolation. Fast, many.
- **Integration**: components together (service + database, two services).
- **System / end-to-end**: the whole app like a user would use it.
- **Acceptance**: does it meet the business need? Often with the customer or PO.`),
        sub('pyramid', 'The test pyramid', `Many fast unit tests at the bottom, fewer API/integration tests in the middle, a small number of slow UI tests on top.
An "ice-cream cone" (mostly UI tests) is slow and flaky.`,
        [R('article', 'Google Testing Blog: Just say no to more end-to-end tests', 'https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html')]),
      ],
      right: [
        sub('functional-nonfunctional', 'Functional vs non-functional', `**Functional**: *what* the system does (login works, totals are right).
**Non-functional**: *how well* it does it: performance, security, usability, accessibility, reliability.`),
        sub('regression-smoke', 'Smoke, sanity & regression', `- **Smoke**: a quick check that the build is testable at all (app starts, login works).
- **Sanity**: a narrow check that a specific fix works.
- **Regression**: re-checking that existing features still work after a change. The #1 candidate for automation.`),
      ],
    }),

    node('test-design', 'Test Design Techniques', `Good testers don't test randomly: they use techniques that find the most bugs with the fewest tests.`, {
      resources: [R('article', 'Ministry of Testing: test design techniques', 'https://www.ministryoftesting.com/')],
      practice: [P('python', 'boundary-hunter'), P('javascript', 'boundary-hunter'), P('python', 'decision-table')],
      left: [
        sub('equivalence', 'Equivalence partitioning', `Split inputs into groups the system should treat the same way, then test **one value per group**.
Age field (18–65 valid): partitions are <18, 18–65, >65 → test 10, 40, 70.`, [], [P('python', 'boundary-hunter')]),
        sub('bva', 'Boundary value analysis', `Bugs cluster at edges (\`<\` vs \`<=\`). Test **on** and **next to** every boundary: 17, 18 and 65, 66.`,
          [], [P('javascript', 'boundary-hunter'), P('typescript', 'boundary-hunter')]),
      ],
      right: [
        sub('decision-tables', 'Decision tables', `When several conditions combine, list every combination in a table with the expected outcome.
Each row becomes a test case. Great for discounts, permissions and pricing rules.`, [], [P('python', 'decision-table'), P('javascript', 'decision-table')]),
        sub('state-transition', 'State transition testing', `Model the system as states and transitions (order: *new → paid → shipped → delivered*, or *cancelled*).
Test valid transitions **and** invalid ones (can a delivered order be cancelled?).`),
        sub('exploratory', 'Exploratory testing', `Simultaneous learning, test design and execution, guided by a **charter**
(*"Explore checkout with unusual addresses to discover validation problems"*). Time-box sessions and take notes.`),
      ],
    }),

    node('test-docs', 'Test Documentation', `Clear documents make testing repeatable and bugs fixable.`, {
      left: [
        sub('test-plan', 'Test plan & strategy', `A test plan answers: what is in/out of scope, which levels and types of testing, environments, entry/exit criteria, risks and schedule.
Keep it short and useful: one page beats fifty nobody reads.`),
        sub('test-case', 'Writing test cases', `A good test case has: ID, title, preconditions, steps, test data, **expected result**.
One behaviour per test case. Write it so a colleague could run it without asking you questions.`),
      ],
      right: [
        sub('bug-report', 'Bug reports that get fixed', `Title (what + where), environment, **steps to reproduce**, expected vs actual result, severity/priority, evidence (screenshot, log, video).
Severity = impact on the system; priority = how soon to fix.`, [], [P('python', 'bug-severity'), P('typescript', 'bug-severity')]),
        sub('traceability', 'Traceability matrix', `Maps requirements ↔ test cases ↔ results ↔ bugs. Shows coverage gaps at a glance
(which requirement has no test?).`, [], [P('sql', 'never-run')]),
      ],
    }),

    node('programming', 'Programming Basics', `Automation is programming. Pick **one** language to start (Python or JavaScript) and get comfortable with
variables, conditions, loops, functions, collections and error handling. Add TypeScript once JavaScript feels natural.`, {
      practice: [P('python', 'hello-qa'), P('javascript', 'hello-qa'), P('typescript', 'typed-greeting')],
      left: [
        sub('python', 'Python', `Readable syntax, huge ecosystem (pytest, requests, Playwright, pandas). Great first language.`,
          [R('official', 'The Python Tutorial', 'https://docs.python.org/3/tutorial/')], [P('python', 'results-summary')]),
        sub('javascript', 'JavaScript', `The language of the web and of most modern test tools. Learn \`async\`/\`await\`, as UI automation is asynchronous.`,
          [R('official', 'MDN JavaScript Guide', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide')], [P('javascript', 'async-user')]),
      ],
      right: [
        sub('typescript', 'TypeScript', `JavaScript + types. Most professional Playwright projects use it, because types catch mistakes before tests run.`,
          [R('official', 'TypeScript Handbook', 'https://www.typescriptlang.org/docs/handbook/intro.html')], [P('typescript', 'test-case-model')]),
        sub('git', 'Git & the command line', `Every test suite lives in Git. Learn: clone, branch, commit, push, pull request, resolving conflicts.
And basic terminal navigation (\`cd\`, \`ls\`/\`dir\`, running scripts).`,
          [R('official', 'Pro Git book (free)', 'https://git-scm.com/book/en/v2')]),
      ],
    }),

    node('unit-testing', 'Unit Testing', `Unit tests check small pieces of code in isolation. Testers write them for test utilities and review developers' tests,
and the same skills (assertions, test structure, test doubles) apply to every kind of automation.`, {
      resources: [R('official', 'pytest documentation', 'https://docs.pytest.org/'), R('official', 'Jest: Getting started', 'https://jestjs.io/docs/getting-started')],
      practice: [P('python', 'first-assertions'), P('javascript', 'first-assertions'), P('typescript', 'first-assertions')],
      left: [
        sub('assertions', 'Assertions', `An assertion compares *actual* with *expected* and fails the test if they differ:
\`assert total == 18.25\` (pytest) / \`expect(total).toBe(18.25)\` (Jest).`, [], [P('python', 'first-assertions')]),
        sub('aaa', 'Arrange – Act – Assert', `Structure every test in three parts: **arrange** the data, **act** (call the code), **assert** the outcome.
One behaviour per test; name tests after the behaviour.`),
      ],
      right: [
        sub('test-doubles', 'Mocks, stubs, fakes & spies', `Replace slow or unpredictable dependencies (network, time, payment provider) with **test doubles**
so tests are fast and deterministic, and you can simulate errors.`, [], [P('javascript', 'async-user')]),
        sub('mutation', 'Mutation testing', `How good are your tests? Inject small bugs (*mutants*) into the code. Good tests fail ("kill the mutant").
This is how QA Forge grades the "write the tests" exercises!`, [R('tool', 'Stryker Mutator', 'https://stryker-mutator.io/')], [P('javascript', 'decision-table')]),
      ],
    }),

    node('sql', 'Databases & SQL', `Testers query databases to prepare data, verify what the app stored, and find data-quality bugs.
SQL is one of the most valuable skills on a QA CV.`, {
      resources: [R('official', 'PostgreSQL tutorial', 'https://www.postgresql.org/docs/current/tutorial.html'), R('course', 'SQLBolt interactive lessons', 'https://sqlbolt.com/')],
      practice: [P('sql', 'select-basics'), P('sql', 'where-filter')],
      left: [
        sub('select', 'SELECT, WHERE, ORDER BY', `Read and filter data: \`SELECT id, title FROM bugs WHERE status = 'open' ORDER BY created_on DESC;\``, [], [P('sql', 'order-limit')]),
        sub('joins', 'JOINs', `Combine tables: INNER JOIN keeps matches only; LEFT JOIN keeps every left row (useful to find *missing* data).`, [], [P('sql', 'join-reporter'), P('sql', 'never-run')]),
      ],
      right: [
        sub('aggregation', 'GROUP BY & aggregates', `COUNT, SUM, AVG, ROUND with GROUP BY and HAVING: build test reports straight from the data.`, [], [P('sql', 'group-count'), P('sql', 'pass-rate')]),
        sub('db-testing', 'Database testing', `Verify business rules in the data: totals match line items, no duplicates, no orphan rows,
constraints exist, migrations don't lose data.`, [], [P('sql', 'order-totals'), P('sql', 'duplicate-emails')]),
      ],
    }),

    node('nosql', 'NoSQL & MongoDB', `Document databases store JSON-like documents with nested objects and arrays. Flexible, but nothing stops
inconsistent data, which makes them a great hunting ground for testers.`, {
      resources: [R('official', 'MongoDB CRUD operations', 'https://www.mongodb.com/docs/manual/crud/'), R('official', 'MongoDB aggregation', 'https://www.mongodb.com/docs/manual/aggregation/')],
      practice: [P('mongodb', 'find-critical')],
      left: [
        sub('documents', 'Documents & collections', `A **collection** holds **documents**; every document has a unique \`_id\`. Documents in one collection can have different shapes.`, [], [P('mongodb', 'projection')]),
        sub('query-ops', 'Query operators', `\`$gte\`, \`$in\`, \`$nin\`, \`$exists\`, array matching and dot notation for nested fields.`, [], [P('mongodb', 'operators'), P('mongodb', 'nested')]),
      ],
      right: [
        sub('aggregation-pipeline', 'Aggregation pipeline', `Chain stages like \`$match\`, \`$group\`, \`$sort\`, \`$lookup\` to transform data, MongoDB's version of GROUP BY and JOIN.`, [], [P('mongodb', 'group-module')]),
        sub('nosql-integrity', 'Testing data integrity', `Without foreign keys, references can break. Check for orphans, missing fields and wrong types.`, [], [P('mongodb', 'orphan-runs')]),
      ],
    }),

    node('web-api', 'Web & API Basics', `Most products are web apps talking to APIs. Understand what happens between the browser and the server.`, {
      resources: [R('official', 'MDN: An overview of HTTP', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview'), R('official', 'HTTP status codes', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status')],
      practice: [P('playwright', 'api-testing')],
      left: [
        sub('http', 'HTTP & status codes', `Methods: GET, POST, PUT, PATCH, DELETE. Status codes: 2xx success, 3xx redirect, 4xx client error (400, 401, 403, 404, 422), 5xx server error.`),
        sub('rest', 'REST APIs & JSON', `Resources at URLs (\`/api/products/1\`), JSON bodies, headers (auth tokens, content-type).
API tests are faster and more stable than UI tests: test business rules here.`, [R('tool', 'Postman learning center', 'https://learning.postman.com/')], [P('playwright', 'api-testing')]),
      ],
      right: [
        sub('devtools', 'Browser DevTools', `Inspect elements, watch network requests, read console errors, throttle the network, emulate mobile. A tester's best friend.`,
          [R('official', 'Chrome DevTools docs', 'https://developer.chrome.com/docs/devtools')]),
        sub('html-css', 'HTML & accessibility tree', `Locators target elements. Learn tags, attributes, ARIA roles and labels; they are what \`getByRole\` and \`getByLabel\` use.`),
      ],
    }),

    node('playwright', 'UI Automation with Playwright', `Automate the browser like a real user. Playwright auto-waits, runs on Chromium/Firefox/WebKit,
records traces, and supports JavaScript, TypeScript, Python, Java and .NET.`, {
      resources: [R('official', 'Playwright: Getting started', 'https://playwright.dev/docs/intro'), R('official', 'Playwright for Python', 'https://playwright.dev/python/docs/intro')],
      practice: [P('playwright', 'first-test'), P('playwright', 'login-flow')],
      left: [
        sub('locators', 'Locators', `Prefer user-facing locators: \`getByRole\`, \`getByLabel\`, \`getByText\`, \`getByPlaceholder\`; use \`getByTestId\` for stable hooks.
Avoid long CSS/XPath chains, which break on every redesign.`, [R('official', 'Playwright locators', 'https://playwright.dev/docs/locators')], [P('playwright', 'login-flow'), P('playwright', 'search-locators')]),
        sub('pw-assertions', 'Web-first assertions', `\`await expect(locator).toHaveText(...)\` retries until it passes or times out. No sleeps needed.`,
          [R('official', 'Playwright assertions', 'https://playwright.dev/docs/test-assertions')], [P('playwright', 'cart-total'), P('playwright', 'checkout-wait')]),
      ],
      right: [
        sub('pom', 'Page Object Model', `Put each page's locators and actions in a class. Tests read like stories and one UI change is fixed in one place.`,
          [R('official', 'Playwright: Page object models', 'https://playwright.dev/docs/pom')], [P('playwright', 'page-object-model')]),
        sub('pw-api', 'API testing with Playwright', `The \`request\` fixture sends HTTP calls without a browser. Combine: create data via API, verify via UI.`,
          [R('official', 'Playwright API testing', 'https://playwright.dev/docs/api-testing')], [P('playwright', 'api-testing')]),
        sub('flaky', 'Flaky tests', `A flaky test passes and fails without code changes. Causes: fixed sleeps, shared state, test order, animations, real third-party services.
Fix the cause, don't just add retries.`),
      ],
    }),

    node('cicd', 'CI/CD & Reporting', `Tests are only valuable if they run automatically on every change and their results are visible.`, {
      resources: [R('official', 'GitHub Actions documentation', 'https://docs.github.com/en/actions'), R('official', 'Playwright: CI setup', 'https://playwright.dev/docs/ci-intro')],
      left: [
        sub('github-actions', 'GitHub Actions', `A YAML workflow runs your tests on every push/pull request. Fail the build when tests fail, so broken code never merges.`),
        sub('reports', 'Test reports & traces', `HTML reports, JUnit XML for CI dashboards, screenshots/videos/traces on failure. Make failures easy to diagnose.`),
      ],
      right: [
        sub('docker', 'Docker basics', `Containers give every run the same environment ("works on my machine" solved). Spin up databases for tests with one command.`,
          [R('official', 'Docker: Get started', 'https://docs.docker.com/get-started/')]),
        sub('test-data', 'Test data management', `Each test creates the data it needs (via API/DB) and doesn't depend on other tests. Reset or isolate data between runs.`),
      ],
    }),

    node('non-functional', 'Non-functional Testing', `Working is not enough: the product must also be fast, secure and usable by everyone.`, {
      left: [
        sub('performance', 'Performance testing', `Load, stress and soak tests measure response times and throughput under traffic. Tools: k6, JMeter, Gatling.`,
          [R('tool', 'Grafana k6 documentation', 'https://grafana.com/docs/k6/latest/')]),
        sub('accessibility', 'Accessibility testing', `Can people using keyboards, screen readers or zoom use the app? Check WCAG: contrast, labels, focus order, alt text.`,
          [R('official', 'W3C WCAG overview', 'https://www.w3.org/WAI/standards-guidelines/wcag/')]),
      ],
      right: [
        sub('security', 'Security basics', `Know the OWASP Top 10: injection, broken access control, auth failures… Try: can user A see user B's order by changing the URL id?`,
          [R('official', 'OWASP Top 10', 'https://owasp.org/www-project-top-ten/')]),
        sub('usability', 'Usability & compatibility', `Is it intuitive? Does it work on different browsers, screen sizes and languages (i18n)?`),
      ],
    }),

    node('career', 'Job-ready QA Engineer', `Put it together and show it. Employers hire people who can demonstrate skills, not just list them.`, {
      resources: [R('official', 'ISTQB Certified Tester Foundation Level', 'https://www.istqb.org/certifications/certified-tester-foundation-level'), R('course', 'Exercism: free coding practice', 'https://exercism.org/tracks')],
      left: [
        sub('portfolio', 'Portfolio project', `Build a public GitHub repo: a Playwright + TypeScript suite with Page Objects, API tests, a GitHub Actions pipeline and an HTML report,
against a public demo site. Add a README explaining your test strategy.`),
        sub('istqb', 'ISTQB Foundation', `The most recognised entry-level testing certificate. It gives you shared vocabulary for interviews.`),
      ],
      right: [
        sub('interview', 'Interview preparation', `Expect: "How would you test a login page / a pen / an elevator?", bug report writing, SQL queries, a live automation task,
and questions about flaky tests and the test pyramid. Practise explaining *why* you test what you test.`),
        sub('soft-skills', 'Communication & curiosity', `Reporting bad news kindly, asking good questions, collaborating with developers, and staying curious about how things break.`),
      ],
    }),
  ],
};

// Practice links into the QA-skills tracks, kept here so the topic texts above stay readable.
const F = (id) => P('fundamentals', id);
const Q = (id) => P('qa-practice', id);
const RS = (id) => P('reading-specs', id);
const MORE_PRACTICE = {
  intro: [F('what-is-testing')], 'qa-qc-testing': [F('what-is-testing')], defects: [F('error-defect-failure')],
  'why-testing': [F('what-is-testing')], 'seven-principles': [F('seven-principles')],
  sdlc: [F('sdlc-stlc')], waterfall: [F('sdlc-stlc')], agile: [F('agile-testing')], stlc: [F('sdlc-stlc')], 'shift-left': [F('agile-testing')],
  'test-levels': [F('test-levels')], levels: [F('test-levels')], pyramid: [F('test-levels')],
  'functional-nonfunctional': [F('test-types')], 'regression-smoke': [F('test-types')],
  equivalence: [F('ep-bva')], bva: [F('ep-bva')], 'decision-tables': [F('combinations')],
  'state-transition': [F('state-transitions')], exploratory: [F('exploratory-testing')],
  'test-docs': [F('test-cases')], 'test-plan': [F('test-management')], 'test-case': [F('test-cases')],
  'bug-report': [F('bug-reports')], traceability: [F('test-management')],
  git: [Q('git-and-command-line')],
  'web-api': [Q('how-the-web-works')], http: [Q('http-status-codes'), Q('status-checker')], rest: [Q('json-rest-devtools'), Q('api-test-design'), Q('check-api-response')],
  devtools: [Q('json-rest-devtools')], 'html-css': [Q('contrast-checker')],
  flaky: [Q('ci-and-flaky-tests')],
  cicd: [Q('ci-and-flaky-tests')], 'github-actions': [Q('ci-and-flaky-tests')], reports: [Q('ci-and-flaky-tests')],
  docker: [Q('docker-and-devices')], 'test-data': [Q('test-data-management')],
  'non-functional': [Q('latency-percentiles')], performance: [Q('latency-percentiles')], accessibility: [Q('contrast-checker')],
  security: [Q('cookies-sessions-auth'), Q('xss-escaping')], usability: [Q('docker-and-devices')],
  'test-docs': [F('test-cases'), RS('reading-method')], 'test-case': [F('test-cases'), RS('stories-acceptance')],
  'test-plan': [F('test-management'), RS('brd-vs-fsd')], traceability: [F('test-management'), RS('spec-pack-capstone')],
  'test-data': [Q('test-data-management'), RS('test-data-rules')], security: [Q('cookies-sessions-auth'), Q('xss-escaping'), RS('security-standards')],
  rest: [Q('json-rest-devtools'), Q('api-test-design'), Q('check-api-response'), RS('api-contracts')], 'db-testing': [RS('ledger-balance')],
  'nosql-integrity': [RS('aml-alerts')], 'decision-tables': [F('combinations'), RS('fee-calculator')],
  portfolio: [P('web-shop', 'read-the-docs'), P('mobile-bank', 'plan-read-docs'), P('gov-image-api', 'read-the-spec'), P('hotel-booking', 'read-the-documents'), P('clinic-data', 'plan-reading')],
  career: [Q('qa-interview')], istqb: [F('mock-exam')], interview: [Q('qa-interview')], 'soft-skills': [F('bug-reports')],
};
for (const n of module.exports.nodes) {
  for (const x of [n, ...(n.left || []), ...(n.right || [])]) {
    for (const p of MORE_PRACTICE[x.id] || []) if (!x.practice.some((q) => q.track === p.track && q.exercise === p.exercise)) x.practice.push(p);
  }
}
