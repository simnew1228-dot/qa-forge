'use strict';
const { quiz } = require('../quiz');

module.exports = {
  id: 'fundamentals',
  title: 'Testing Fundamentals',
  logo: 'icon:clipboard-check',
  color: '#E8457C',
  langs: ['quiz'],
  blurb: 'The theory and manual-testing skills every QA engineer needs, from "what is a bug?" to an ISTQB-style mock exam.',
  about: `Before you automate anything, you need to know **what** to test, **why**, and **how to explain what you found**.
This track is the non-coding half of the QA job: the ideas that interviewers ask about and that you will use every day.
No programming is needed. Each exercise is a short lesson followed by realistic scenario questions.

**Beginner** covers what testing and QA really are, how a human mistake becomes a visible failure, the seven
testing principles, test levels and the test pyramid, and the main test types (smoke, regression, retesting...).

**Intermediate** puts you inside a real team: the SDLC and STLC, Agile and Scrum for testers, equivalence partitioning
and boundary values, writing clear test cases, and bug reports that actually get fixed (severity, priority, life cycle).

**Advanced** covers the techniques senior testers use: decision tables and pairwise testing, state transition
testing, exploratory testing with charters and sessions, test planning with risks, metrics and traceability, and
a final mock exam in the style of the ISTQB Foundation Level certificate.

Every answer is explained once you get it right, so read the explanations: they are part of the lesson.`,
  concepts: [
    { id: 'qa-basics', title: 'What testing is', blurb: 'QA vs QC vs testing, verification vs validation, error, defect and failure.' },
    { id: 'principles', title: 'The seven principles', blurb: 'The rules of thumb behind every good test strategy.' },
    { id: 'levels', title: 'Test levels', blurb: 'Unit, integration, system and acceptance testing, and the test pyramid.' },
    { id: 'types', title: 'Test types', blurb: 'Functional vs non-functional, smoke, sanity, retesting and regression.' },
    { id: 'process', title: 'SDLC and STLC', blurb: 'How software is built and where testing fits in each phase.' },
    { id: 'agile', title: 'Agile testing', blurb: 'Scrum, user stories, acceptance criteria, definition of done, shift-left.' },
    { id: 'techniques', title: 'Test design techniques', blurb: 'Equivalence partitions, boundary values, decision tables, pairwise, state transitions.' },
    { id: 'test-cases', title: 'Test cases', blurb: 'Preconditions, steps, expected results, positive and negative tests.' },
    { id: 'defects', title: 'Bug reports', blurb: 'Reports that get fixed, severity vs priority, the bug life cycle.' },
    { id: 'exploratory', title: 'Exploratory testing', blurb: 'Charters, heuristics and session-based testing.' },
    { id: 'management', title: 'Test management', blurb: 'Plans, risks, entry and exit criteria, estimation, traceability, metrics, reports.' },
    { id: 'exam', title: 'Certification practice', blurb: 'ISTQB Foundation-style questions mixing every topic.' },
  ],
  exercises: [
    // ------------------------------------------------------------ Beginner
    quiz({
      id: 'what-is-testing', title: 'What Is Software Testing?', difficulty: 'easy', concept: 'qa-basics',
      blurb: 'What testers really do, and how QA, QC and testing differ.',
      instructions: `# What Is Software Testing?

Every app you use was built by people, and people make mistakes. **Software testing** is the work of checking a
product to find problems *before* real users do, and of giving the team the information it needs to answer one
question: "is this good enough to release?"

Imagine a food delivery app. A tester might check that:

- a customer can add a pizza to the cart and pay for it,
- the price is right when a discount code is used,
- the app still works on a slow phone connection,
- a typo in the address shows a friendly message instead of a crash.

## Testing is more than clicking

Testing is a whole set of activities, not only "using the app and seeing what breaks":

- **Static testing**: examining something *without running it*. Reading a requirement and noticing that two
  sentences contradict each other is static testing. So is reviewing a design mock-up or someone's code.
- **Dynamic testing**: *running* the software and comparing what happens with what should happen.
- Around both: planning, designing test cases, preparing test data, reporting bugs, and summarising results.

## QA, QC and testing

These words are often mixed up, even in job titles:

| Term | Focus | The question it asks | Example |
|---|---|---|---|
| Quality Assurance (QA) | The **process** | Are we working in a way that prevents defects? | Code reviews, a definition of done, training |
| Quality Control (QC) | The **product** | Does this product meet the requirements? | Inspecting and testing a build |
| Testing | An activity inside QC | What happens when I try this? | Running test cases, exploring the checkout |

QA is **preventive**: improve the way the team works so fewer defects are made. QC is **detective**: find the
defects that were made anyway. Testing is the main form of QC. A "QA engineer" job usually involves both.

## Verification and validation

- **Verification**: "Did we build the product *right*?" Does it match the specification?
- **Validation**: "Did we build the *right* product?" Does it solve the users' real need?

A login page can match its specification perfectly (verification passes) and still be useless if the users needed
to log in with their phone number and the specification forgot it (validation fails). Good testers check both.

## Why we test

Typical objectives of testing: find defects, build confidence in the quality, prevent defects (by reviewing early),
give stakeholders information to make decisions, and reduce the risk of failures in production. Notice what is
*not* on the list: testing can never prove that software has no bugs. It reduces risk; it does not remove it.

## Your task

Answer the questions on the right. Pick one answer, or all that apply when the question says so.`,
      hints: ['Process and prevention means QA; product and detection means QC.', 'Verification compares with the spec, validation compares with the real need.'],
      questions: [
        {
          q: 'A team lead introduces a new rule: every code change must be reviewed by a second developer before it is merged, so that fewer bugs are written in the first place. What is this an example of?',
          options: ['Quality assurance (QA)', 'Quality control (QC)', 'Dynamic testing', 'Validation'],
          answer: 0,
          why: 'The rule changes how the team works in order to prevent defects. That is quality assurance: it is about the process and it is preventive. Quality control would be checking a finished product for defects.',
          hint: 'Ask yourself: is this checking a product that exists, or changing the way the work is done?',
        },
        {
          q: 'Which of these are testing activities? (select all that apply)',
          options: [
            'Reading a requirements document and spotting two rules that contradict each other',
            'Running the checkout with an expired credit card',
            'Writing test cases for the new search feature',
            'Writing a clear report about a bug you found',
            'Deploying the finished release to the production servers',
          ],
          answer: [0, 1, 2, 3],
          why: 'Testing is a whole process: static testing (reviewing documents), test design, test execution and reporting all count. Deploying to production is operations work: important, but not testing.',
          hint: 'Testing is not only executing the software. Think about everything a tester does before and after running it.',
        },
        {
          q: 'The specification says "the monthly report can be exported to PDF". The team builds exactly that and every test against the specification passes. In the demo, the accountants say they need a spreadsheet, because they must edit the numbers. What failed?',
          options: ['Verification', 'Validation', 'Both verification and validation', 'Neither: the product matches the specification'],
          answer: 1,
          why: 'The product was built right (it matches the spec, so verification passed) but it is not the right product for the users (validation failed). This is why testers question requirements and talk to real users early.',
          hint: 'One of the two words compares the product with the document, the other compares it with what users really need.',
        },
        {
          q: 'A tester reviews the wireframes of a new sign-up screen and notices there is no "Forgot password?" link anywhere. No code exists yet. What kind of testing is this?',
          options: ['Dynamic testing', 'Static testing', 'Regression testing', 'Performance testing'],
          answer: 1,
          why: 'Nothing was executed: a work product (the wireframe) was examined. That is static testing. It is one of the cheapest ways to find defects, because nothing has been built yet.',
          hint: 'Was any software actually running when the problem was found?',
        },
        {
          q: 'A manager says: "We ran 500 tests and they all passed, so the app has no bugs." What is the best response?',
          options: [
            'Agree: 500 tests is more than enough for any app',
            'Passing tests show that what we checked works for the cases we tried. They reduce risk, but they cannot prove there are no defects',
            'Disagree: we can only say that once we have tested every possible input',
            'Disagree: if every test passes, the tests must be wrong',
          ],
          answer: 1,
          why: 'Tests only tell you about the situations they cover. Testing reduces the risk of undiscovered defects but cannot prove their absence, and testing every possible input is impossible for real software. A test suite that passes is good news, not a guarantee.',
          hint: 'What can a passing test tell you about inputs and situations it never tried?',
        },
        {
          q: 'Which statements about QA and QC are correct? (select all that apply)',
          options: [
            'QA aims to prevent defects by improving the way work is done',
            'QC aims to detect defects in the product',
            'Testing is a form of quality control',
            'QA only starts after the code is finished',
            'QA and QC are two names for exactly the same thing',
          ],
          answer: [0, 1, 2],
          why: 'QA is process-oriented and preventive, QC is product-oriented and detective, and testing is the main QC activity. QA runs for the whole project, from the very first requirement, so it does not wait for the code.',
          hint: 'Two of the statements contradict the idea of "prevention".',
        },
      ],
    }),
    quiz({
      id: 'error-defect-failure', title: 'Error, Defect, Failure', difficulty: 'easy', concept: 'qa-basics',
      blurb: 'How a human mistake becomes a visible failure, and how to find the root cause.',
      instructions: `# Error, Defect, Failure

People say "bug" for everything, but testers use three precise words, because each one is found and fixed in a
different way.

| Term | What it is | Where it lives |
|---|---|---|
| **Error** (mistake) | A human action that produces a wrong result | In someone's head |
| **Defect** (bug, fault) | A flaw in a work product | In code, a requirement, a design, a test... |
| **Failure** | The system doing something it should not (or not doing what it should) while it runs | On the screen, in the data, in the logs |

## A concrete example

\`\`\`text
Requirement: "Orders of $50 or more get free shipping."
Code:        if (total > 50) { shipping = 0; }
Observed:    A customer whose cart is exactly $50.00 is charged $4.99 shipping.
\`\`\`

1. The developer read "50 or more" but thought "more than 50". That is the **error**.
2. Because of it, the code contains \`>\` where \`>=\` was needed. That is the **defect**.
3. When a customer checks out with exactly $50.00, they pay for shipping. That is the **failure**.

The chain is always **error → defect → failure**.

## Not every defect causes a failure

The defect above sits in the code all the time, but it only shows up as a failure when the total is *exactly* $50.00.
A customer with $30 or $80 in the cart sees correct behaviour. That is why the choice of test data matters so much:
a test with $80 would pass even though the defect is there.

Failures can also come from the **environment** rather than a defect in the code: a full disk, a network outage,
an expired certificate, even radiation affecting hardware.

## Defects are not only in code

Requirements, designs, user stories and even test cases can contain defects. A requirement that says "the
password must be at least 8 characters" in one place and "at most 6 characters" in another is defective, and
every developer who follows it will build something wrong.

## Root cause

The **root cause** is the deeper reason the error was made: a vague requirement, time pressure, missing
knowledge, a confusing tool. Fixing one defect removes one bug; fixing the root cause prevents a whole family of
similar bugs in the future. That is quality assurance thinking.

## False positives and false negatives

Tests can be wrong too:

- **False positive**: the test reports a failure, but the product is fine (for example, the test used outdated data).
- **False negative**: the test passes, but a defect is really there. This is the more dangerous one, because nobody notices.

## Your task

Use the free-shipping example and the questions' own scenarios to answer.`,
      hints: ['Error is the human action, defect is the flaw in the work product, failure is what you observe at run time.'],
      questions: [
        {
          q: 'Look at this situation. What is the **defect**?',
          code: `Requirement: "Users aged 18 or over can open an account."
Code:        if (age > 18) { allowSignup(); } else { showError("You are too young"); }
Observed:    A user who is exactly 18 sees "You are too young".`,
          codeLang: 'text',
          options: [
            'The developer misunderstanding "18 or over"',
            'The > operator in the code, where >= was needed',
            'The message "You are too young" shown to an 18-year-old',
            'The requirement itself',
          ],
          answer: 1,
          why: 'A defect is a flaw inside a work product, here the comparison in the code. The misunderstanding is the error (the human action that caused it) and the wrong message on screen is the failure (what you observe when the code runs).',
          hint: 'A defect is something you could point at inside a file or document.',
        },
        {
          q: 'Same sign-up code as before. Which statements are true? (select all that apply)',
          code: `if (age > 18) { allowSignup(); } else { showError("You are too young"); }`,
          codeLang: 'text',
          options: [
            'The failure only appears when someone aged exactly 18 signs up',
            'A 30-year-old signing up will see the failure',
            'A test with age 25 would pass even though the defect is present',
            'If no 18-year-old ever signs up, the defect is still in the code',
            'Observing the failure fixes the defect automatically',
          ],
          answer: [0, 2, 3],
          why: 'A defect only turns into a failure when the code runs with the conditions that trigger it (age exactly 18). Other ages behave correctly, so a test with 25 passes and hides the problem, yet the defect stays in the code until someone changes it. Choosing test data at the edges is how you catch this kind of bug.',
          hint: 'Run the comparison in your head for each age mentioned.',
        },
        {
          q: 'Where can defects exist? (select all that apply)',
          options: [
            'In source code',
            'In a requirements specification',
            'In a test case or an automated test script',
            'Nowhere except the code: documents cannot be defective because they are never executed',
          ],
          answer: [0, 1, 2],
          why: 'Any work product can contain defects: requirements, designs, user stories, code and tests. Defects in requirements are especially costly, because everything built from them inherits the mistake. Finding them early is the point of static testing.',
          hint: 'Think back to the password rule that said "at least 8" and "at most 6".',
        },
        {
          q: 'A payment service has run fine for months. One night it starts failing because the server disk is full of log files. Nobody changed the code. Which statement is best?',
          options: [
            'This is not a failure, because the code did not change',
            'Failures can also be caused by environmental conditions, such as a full disk or a network outage',
            'Every failure is caused by a coding defect, so the developers must have introduced one',
            'This is a false positive',
          ],
          answer: 1,
          why: 'The system did not do what it should, so it is a failure, but the trigger was the environment, not a code change. Testers therefore also think about environments, configurations and operations (disk space, certificates, network), not only about code.',
          hint: 'Ask: did the system misbehave, and what changed just before it did?',
        },
        {
          q: 'Three bugs this sprint came from the same sentence in a user story: "the discount applies to large orders". Each developer guessed a different meaning of "large". What is the root cause, and what is the best way to prevent it?',
          options: [
            'The developers type too fast; ask them to slow down',
            'The ambiguous requirement; review stories early and ask for concrete numbers and examples',
            'The testers found the bugs too late; add more testing at the end of the project',
            'Bugs are random; nothing can prevent them',
          ],
          answer: 1,
          why: 'All three defects share one underlying reason: a vague requirement. Fixing that root cause (reviewing stories, agreeing on "large = $200 or more" with examples) prevents the next defects too, while more late testing would only find them again, at a higher cost.',
          hint: 'Look for the one thing all three bugs have in common.',
        },
        {
          q: 'Your automated login test fails. You investigate: an admin changed the test user\'s password yesterday, and the login page works perfectly. What is this?',
          options: ['A false positive', 'A false negative', 'A failure of the login page', 'A regression'],
          answer: 0,
          why: 'The test reported a problem that does not exist in the product: a false positive. They waste time but are visible. A false negative (a test that passes while a defect exists) is more dangerous, because it hides real problems.',
          hint: 'The test "said" something was wrong. Was it right?',
        },
      ],
    }),
    quiz({
      id: 'seven-principles', title: 'The Seven Testing Principles', difficulty: 'easy', concept: 'principles',
      blurb: 'Seven rules of thumb that explain why testing works the way it does.',
      instructions: `# The Seven Testing Principles

Over decades, testers noticed the same truths again and again. The ISTQB summarises them as seven principles.
They come up in almost every QA interview, and, more importantly, they explain many everyday decisions.

## 1. Testing shows the presence of defects, not their absence

Testing can show that bugs exist. It can never prove that none are left. "Zero bugs found" means "zero bugs found
*by these tests*".

## 2. Exhaustive testing is impossible

A form with five drop-downs of ten options each already has 100,000 combinations, before you even type in a text
field. Instead of testing everything, testers **prioritise by risk** and use **test design techniques** to pick
the few tests that matter most.

## 3. Early testing saves time and money

A wrong requirement caught in a 10-minute review costs a conversation. The same mistake found after release can
cost a hotfix, support calls, refunds and reputation. Testing should start as early as possible, which is called
**shift-left**.

## 4. Defects cluster together

A small number of modules usually contains most of the defects (often described with the 80/20 rule). If the
payment module produced most of last release's bugs, it deserves extra attention in this one.

## 5. Tests wear out

Running the same tests over and over eventually stops finding *new* defects (this used to be called the
"pesticide paradox"). Repeated tests are still useful to catch regressions, but to find new bugs you need to
review and change your tests and add new ones.

## 6. Testing is context dependent

There is no single right way to test. A heart-monitor app, a bank, and a mobile puzzle game need very
different rigour, documentation and techniques.

## 7. Absence-of-defects fallacy

Finding and fixing many defects does not guarantee success. A system with zero known bugs still fails if it is
slow, confusing, or does not solve the users' problem. (This links back to *validation*.)

## Your task

Each scenario below matches a principle. Decide which one, or which statements are correct.`,
      hints: ['Read each scenario and ask: what went wrong, or what is being decided, and which principle explains it?'],
      questions: [
        {
          q: 'Over the last six months, 70% of the bugs reported came from the payment module, which is about 10% of the code. Which principle does this illustrate?',
          options: ['Defects cluster together', 'Exhaustive testing is impossible', 'Testing is context dependent', 'Tests wear out'],
          answer: 0,
          why: 'Defects are rarely spread evenly: they gather in complex, often-changed or poorly understood areas. Knowing where they cluster helps you decide where to test more deeply next time.',
          hint: 'Notice the relationship between the share of bugs and the share of code.',
        },
        {
          q: 'A suite of 200 regression tests has run every week for two years. It has not found a new bug in eight months, yet customers keep reporting bugs in the very features it covers. Which principle explains this?',
          options: ['Defects cluster together', 'Tests wear out', 'Early testing saves time and money', 'Absence-of-defects fallacy'],
          answer: 1,
          why: 'The same tests keep exercising the same paths, so new defects in other paths go unnoticed. The fix is to review the suite, vary data and paths, and add new tests, especially where customers find bugs.',
          hint: 'What happens when you repeat exactly the same checks for years?',
        },
        {
          q: 'The team tests an insulin pump with formal, reviewed, fully documented test cases, but tests a hobby puzzle game with quick exploratory sessions. Is that a problem?',
          options: [
            'Yes: every product must be tested with the same process',
            'Yes: the game should get the most rigorous testing, because it has more users',
            'No: testing is context dependent, and the risk of harm is very different',
            'No: games never need testing',
          ],
          answer: 2,
          why: 'The right amount and style of testing depends on the context: risk, safety, regulations, users and budget. A medical device can hurt people and must satisfy regulators; a puzzle game cannot, so lighter testing is reasonable.',
          hint: 'Think about what happens to a real person if each product fails.',
        },
        {
          q: 'A new HR system passed all 1,200 tests with zero open defects. Employees refuse to use it because requesting a day off takes 14 clicks and three screens. Which principle is this?',
          options: ['Testing shows the presence of defects', 'Absence-of-defects fallacy', 'Tests wear out', 'Exhaustive testing is impossible'],
          answer: 1,
          why: 'A defect-free system can still fail if it does not meet the users\' needs and expectations. That is why validation, usability testing and user feedback matter, not just counting bugs.',
          hint: 'The system works "correctly". So why is it still a failure?',
        },
        {
          q: 'A shipping form has a country list (200 options), 3 shipping speeds, a gift-wrap checkbox and a free-text note of up to 200 characters. A manager asks you to test every possible combination. What is the best response?',
          options: [
            'Agree and start writing the tests tonight',
            'Explain that exhaustive testing is impossible and propose choosing tests based on risk and test design techniques',
            'Test the first 10 countries only and stop there without telling anyone',
            'Refuse to test the form until the number of countries is reduced',
          ],
          answer: 1,
          why: 'The free-text note alone has an astronomical number of possible values, so "everything" can never be tested. Professional testers explain this openly and offer a smarter plan: prioritise by risk and use techniques like equivalence partitioning and pairwise testing.',
          hint: 'Roughly estimate the number of combinations, including the text field.',
        },
        {
          q: 'When is the best moment for a tester to get involved with a new feature?',
          options: [
            'When the code is finished and deployed to the test environment',
            'As soon as the requirements or user stories are being written',
            'After the first customer complaint',
            'One week before the release date',
          ],
          answer: 1,
          why: 'Early testing saves time and money: reviewing stories and asking "what if...?" questions before coding prevents defects instead of finding them later at a higher cost.',
          hint: 'Which principle is about timing?',
        },
        {
          q: 'Which statements agree with the seven principles? (select all that apply)',
          options: [
            'Fixing a requirements defect found in a review is usually far cheaper than fixing it after release',
            'With enough automation, you can test every possible input of a real application',
            'If testing finds no defects, the software is proven to be defect-free',
            'Tests should be reviewed and updated regularly, and new tests added, to keep finding new defects',
            'Because defects cluster, it is sensible to test modules with a history of defects more deeply',
          ],
          answer: [0, 3, 4],
          why: 'Early testing, refreshing tests and focusing on defect clusters are all direct applications of the principles. Automation does not make exhaustive testing possible, and finding no defects never proves their absence.',
          hint: 'Two statements claim that testing can achieve certainty. Can it?',
        },
      ],
    }),
    quiz({
      id: 'test-levels', title: 'Test Levels and the Test Pyramid', difficulty: 'easy', concept: 'levels',
      blurb: 'Unit, integration, system and acceptance testing, and why the pyramid has that shape.',
      instructions: `# Test Levels and the Test Pyramid

Software is built in pieces that are put together, so it is tested in layers too. Each **test level** looks at a
different scope and catches different kinds of defects. Let's use an online shop as the example.

## The four classic levels

| Level | What is tested | Usually done by | Defect it typically finds |
|---|---|---|---|
| **Unit** (component) | One function, class or module in isolation | Developers, mostly automated | \`calculateTax(100)\` returns 21 instead of 20 |
| **Integration** | The connections between components or systems | Developers and testers | The cart sends prices in cents, the payment service expects dollars |
| **System** | The whole product, end to end, against the requirements | Independent testers | Ordering works, but the confirmation e-mail is never sent |
| **Acceptance** | Is it fit for the users and the business? | Customers, users, business people | The warehouse team cannot use the new returns screen in their real process |

**Integration testing** comes in two flavours: **component integration** (parts of *your* system talking to
each other, such as the cart and the pricing module) and **system integration** (your system talking to *other*
systems, such as a payment provider or a tax service).

**System testing** includes both functional checks ("can I place an order?") and non-functional ones ("how fast
is it with 1,000 users?"), in an environment that resembles production as closely as possible.

**Acceptance testing** has several forms:

- **User acceptance testing (UAT)**: real users check that it supports their work.
- **Operational acceptance testing (OAT)**: the operations team checks backups, restore, monitoring, recovery.
- **Contractual and regulatory acceptance**: does it meet the contract or the law?
- **Alpha testing**: by users or testers at the developer's own site. **Beta testing**: by real users at their own locations, before the official release.

## The test pyramid

\`\`\`text
          /\\        UI / end-to-end tests: few, slow, brittle, expensive
         /  \\
        /----\\      Integration / API tests: a moderate number
       /      \\
      /--------\\    Unit tests: many, fast, cheap, precise
\`\`\`

Unit tests run in milliseconds and point straight at the broken function. End-to-end UI tests are valuable
because they behave like a user, but they are slow, break more easily, and when they fail it takes time to find
out *why*. So a healthy test suite has **many** unit tests, **fewer** integration tests and **a small number** of
end-to-end tests. The opposite shape (mostly manual or UI tests, few unit tests) is nicknamed the
**ice-cream cone** and is a known anti-pattern.

## Your task

For each defect or activity, decide which level fits best.`,
      hints: ['Ask how much of the system is involved: one piece, two pieces talking, the whole product, or real users deciding.'],
      questions: [
        {
          q: 'A function `applyDiscount(price, percent)` returns 90 when called with a price of 100 and 20%. Which test level would find this fastest and most precisely?',
          options: ['Unit (component) testing', 'System integration testing', 'System testing', 'User acceptance testing'],
          answer: 0,
          why: 'The defect lives inside a single function, so a unit test that calls it with (100, 20) and expects 80 finds it in milliseconds and points straight at the culprit. Higher levels could also reveal it, but later and with more effort to diagnose.',
          hint: 'How much of the system do you need to run to see this wrong result?',
        },
        {
          q: 'The cart service sends the price in cents (1999). The payment service expects dollars (19.99). Each service passes all of its own tests, but the customer is charged $1,999. Which level is designed to catch this?',
          options: ['Unit testing', 'Integration testing', 'Acceptance testing', 'Static testing'],
          answer: 1,
          why: 'Each component is correct on its own: the defect is in the interface between them (a mismatched assumption about units). Integration testing focuses exactly on these connections and the data that flows across them.',
          hint: 'Each piece works alone. Where is the problem, then?',
        },
        {
          q: 'An independent QA team tests the complete web shop in a staging environment: searching for a product, paying, receiving the confirmation e-mail, and measuring page load times. Which level is this?',
          options: ['Unit testing', 'Component integration testing', 'System testing', 'Alpha testing'],
          answer: 2,
          why: 'The whole product is tested end to end against its requirements, including non-functional aspects, in a production-like environment, by testers independent from the developers. That is system testing.',
          hint: 'The scope here is the entire product, but the people testing are not its customers.',
        },
        {
          q: 'Before go-live, accountants from the client company run their real month-end process in the new finance system to confirm it supports their work. Which level is this?',
          options: ['System testing', 'User acceptance testing', 'Integration testing', 'Unit testing'],
          answer: 1,
          why: 'Real users check that the system fits their real work: user acceptance testing. Its goal is not mainly to find bugs but to build confidence that the system is ready to be used.',
          hint: 'Who is doing the testing, and what are they trying to decide?',
        },
        {
          q: 'A mobile app is given to 2,000 volunteer customers to use in their daily lives for a month before the official launch. What is this called?',
          options: ['Alpha testing', 'Beta testing', 'System integration testing', 'Operational acceptance testing'],
          answer: 1,
          why: 'Beta testing is done by real users in their own environments before the general release. Alpha testing happens at the developer\'s site, usually with internal staff or invited users.',
          hint: 'Where are the testers, and are they part of the company?',
        },
        {
          q: 'Before go-live, the operations team checks that backups run, that data can be restored, and that the system comes back after a server crash. Which kind of testing is this?',
          options: ['User acceptance testing', 'Operational acceptance testing', 'Component testing', 'Smoke testing'],
          answer: 1,
          why: 'Operational acceptance testing checks that the system can be run and maintained in production: backup and restore, recovery, monitoring, installation. Users rarely notice these things until they go wrong.',
          hint: 'The people testing are not end users. What part of the job do they care about?',
        },
        {
          q: 'Which statements match the idea of the test pyramid? (select all that apply)',
          options: [
            'Have many fast unit tests at the base',
            'End-to-end UI tests are slower and more brittle, so keep relatively few of them',
            'Most tests should be manual UI tests, because they are closest to what the user sees',
            'A defect caught by a unit test is usually quicker to diagnose than one caught by an end-to-end test',
            'Integration tests are unnecessary when unit tests reach 100% code coverage',
          ],
          answer: [0, 1, 3],
          why: 'The pyramid favours many cheap, fast, precise tests at the bottom and few expensive ones at the top. Mostly-UI suites are the "ice-cream cone" anti-pattern, and unit tests cannot see interface defects between components, however high their coverage.',
          hint: 'Recall the cents-versus-dollars example: would unit tests alone have caught it?',
        },
      ],
    }),
    quiz({
      id: 'test-types', title: 'Test Types: Smoke, Regression and More', difficulty: 'easy', concept: 'types',
      blurb: 'Functional vs non-functional testing, smoke vs sanity, retesting vs regression.',
      instructions: `# Test Types: Smoke, Regression and More

A **test level** says *which part* of the system you test (unit, integration, system, acceptance). A **test type**
says *what aspect* you test and *why*. Any type can be performed at any level.

## Functional and non-functional

- **Functional testing** checks *what* the system does. "Can I add a product to the cart?", "Is the VAT calculated correctly?"
- **Non-functional testing** checks *how well* it does it. Common characteristics:

| Characteristic | Example check |
|---|---|
| Performance | The search page answers in under 2 seconds with 1,000 users at once |
| Usability and accessibility | A first-time user can check out without help; the form works with a screen reader |
| Security | One user cannot see another user's orders |
| Reliability | The service keeps running for a week without restarts |
| Compatibility | The site works in Chrome, Firefox, Safari and Edge |
| Maintainability and portability | The app can be updated or moved to a new server easily |

## Testing after a change

When developers fix a bug or change code, two different things must be checked:

- **Retesting** (also called **confirmation testing**): run the test that failed again, to confirm *this defect* is really fixed.
- **Regression testing**: check that the change did *not break something else* that used to work.

Example: bug #482 "discount code not applied" is fixed. Retesting = repeat the steps of #482. Regression = also
run the cart, checkout and invoice tests, because they share the discount code. Regression suites are run again
and again, so they are prime candidates for automation.

## Smoke and sanity testing

- **Smoke testing**: a quick, **broad and shallow** check that a new build works at all: it starts, you can log in,
  the main pages open. If the smoke test fails, the build is rejected and nobody wastes a day testing it.
  It is also called a *build verification test*.
- **Sanity testing**: a quick, **narrow and focused** check of one area after a small change or fix, to decide
  whether it is rational to continue with deeper testing.

Teams use these two words a little differently, so ask what your team means. The idea to remember: smoke is
wide, sanity is narrow.

## Your task

Match each situation with the test type that fits best.`,
      hints: ['Retesting is about one specific fixed defect; regression is about everything around it.', 'Smoke is wide and shallow, sanity is narrow and focused.'],
      questions: [
        {
          q: 'Which of these requirements are **non-functional**? (select all that apply)',
          options: [
            'The search results page loads in under 2 seconds with 1,000 concurrent users',
            'Users can filter products by price range',
            'The checkout can be completed using only a keyboard and a screen reader',
            'The site displays correctly in Chrome, Firefox and Safari',
            'An order confirmation e-mail is sent after payment',
          ],
          answer: [0, 2, 3],
          why: 'Speed under load (performance), screen-reader use (accessibility) and browser support (compatibility) describe how well the system works. Filtering by price and sending a confirmation e-mail describe what it does: they are functional.',
          hint: 'For each line ask: is this a feature, or a quality of the features?',
        },
        {
          q: 'Bug #482 ("discount code not applied") has been fixed. You run the exact steps from the bug report again on the new build. What is this?',
          options: ['Regression testing', 'Retesting (confirmation testing)', 'Smoke testing', 'Acceptance testing'],
          answer: 1,
          why: 'Re-running the steps of a specific failed test to confirm that the defect is gone is retesting, also called confirmation testing.',
          hint: 'You are checking one particular defect, not the rest of the app.',
        },
        {
          q: 'After the fix for bug #482, you also run the tests for the cart, checkout and invoices, because they all use the changed discount code. What is this?',
          options: ['Retesting', 'Regression testing', 'Sanity testing', 'Exploratory testing'],
          answer: 1,
          why: 'You are checking that the change did not break features that used to work. That is regression testing. Choosing tests based on what the change touches is called impact analysis.',
          hint: 'These areas were never reported as broken. Why test them?',
        },
        {
          q: 'A new build arrives at 9:00. Before the team spends the day on detailed testing, you spend 15 minutes checking that the app starts, you can log in, search, and open the cart. What is this?',
          options: ['Smoke testing', 'Regression testing', 'Performance testing', 'User acceptance testing'],
          answer: 0,
          why: 'A short, broad, shallow check that the build is stable enough to be worth testing is a smoke test. If it fails, the build goes back to the developers immediately and nobody wastes time on it.',
          hint: 'The check is wide but not deep, and it decides whether testing can start at all.',
        },
        {
          q: 'Late on release day, a developer makes a small fix to how VAT is rounded on invoices. There is no time for the full regression run. You quickly check a few invoices with different amounts to decide whether the change looks sound enough to continue. Using the definitions from the lesson, what is this?',
          options: ['Smoke testing', 'Sanity testing', 'Load testing', 'Beta testing'],
          answer: 1,
          why: 'A quick, narrow, focused check of one changed area to decide whether deeper testing makes sense is sanity testing. A smoke test would instead skim the whole application.',
          hint: 'Is the check wide across the whole app, or focused on one area?',
        },
        {
          q: 'Which statements are true? (select all that apply)',
          options: [
            'Regression tests are good candidates for automation, because they are run again and again',
            'Retesting and regression testing are often done together after a fix',
            'Non-functional testing can only be done at the acceptance level',
            'A test type such as performance testing can be done at different test levels',
            'If retesting passes, regression testing is never needed',
          ],
          answer: [0, 1, 3],
          why: 'Repetitive regression suites pay back automation quickly, and after a fix you usually retest the defect and run regression around it. Test types and test levels are independent: you can performance-test one function or the whole system. A successful retest says nothing about side effects elsewhere.',
          hint: 'Remember: a test type says what aspect, a test level says which part.',
        },
      ],
    }),

    // ------------------------------------------------------------ Intermediate
    quiz({
      id: 'sdlc-stlc', title: 'SDLC and STLC', difficulty: 'medium', concept: 'process',
      blurb: 'How software gets built, and the six phases of the testing life cycle.',
      instructions: `# SDLC and STLC

## The Software Development Life Cycle (SDLC)

Whatever the company, software goes through the same broad phases:

1. **Requirements**: what should the product do?
2. **Design**: how will it be structured?
3. **Implementation**: writing the code.
4. **Testing**: checking it works and fits the need.
5. **Deployment**: releasing it to users.
6. **Maintenance**: fixing, improving and supporting it.

The **model** decides how these phases are arranged:

- **Waterfall**: each phase is done once, in order. Testing comes near the end, so problems in requirements are found
  late, when they are most expensive to fix.
- **V-model**: a waterfall where every development phase has a matching test level, and tests are *designed early*,
  as soon as the matching document exists:

\`\`\`text
Business requirements  ------------------------->  Acceptance testing
   System specification  --------------------->  System testing
      Architecture design  ------------------>  Integration testing
         Detailed design  ---------------->  Unit testing
                         \\     Coding     /
\`\`\`

- **Iterative and Agile** (for example Scrum): the product is built in small increments of a few weeks, and every
  increment is designed, built *and tested*. Testing happens continuously, not in a phase at the end.

Good practice in every model: each development activity has a matching test activity, and testers start reviewing
documents as soon as drafts exist.

## The Software Testing Life Cycle (STLC)

Testing has its own life cycle inside the SDLC. A common way to describe it is in six phases:

| Phase | What happens | Typical output |
|---|---|---|
| 1. Requirement analysis | Study the requirements, find what is testable, ask questions about anything unclear | List of questions, testable requirements |
| 2. Test planning | Decide scope, approach, people, schedule, risks, entry and exit criteria | Test plan, estimates |
| 3. Test case design | Write test cases and prepare test data | Test cases, test data, scripts |
| 4. Environment setup | Prepare servers, devices, accounts and data; run a smoke test | A ready test environment |
| 5. Test execution | Run tests, compare actual with expected, log defects, retest fixes, run regression | Results, defect reports |
| 6. Test cycle closure | Check exit criteria, write the summary report, record lessons learned, archive testware | Test summary report |

The ISTQB syllabus uses slightly different names for the same work: test planning, monitoring and control, analysis,
design, implementation, execution and completion. Do not let the vocabulary confuse you: the activities are the same.

**Entry criteria** say when a phase may start (for example "the build passed the smoke test and the environment
is ready"). **Exit criteria** say when it is done (for example "all high-priority tests executed, no open critical
defects").

## Your task

Answer the questions about phases, models and criteria.`,
      hints: ['Picture the six STLC phases as a recipe: understand, plan, prepare, set up, cook, clean up.'],
      questions: [
        {
          q: 'Which order of STLC phases is correct?',
          options: [
            'Test planning, test execution, requirement analysis, test case design, environment setup, test cycle closure',
            'Requirement analysis, test planning, test case design, environment setup, test execution, test cycle closure',
            'Requirement analysis, test case design, test execution, test planning, test cycle closure, environment setup',
            'Environment setup, test execution, test case design, requirement analysis, test planning, test cycle closure',
          ],
          answer: 1,
          why: 'First you understand what to test, then you plan how, then you design the tests, prepare the environment, run the tests and finally close the cycle with a report and lessons learned. In practice phases can overlap, but the logical order stays the same.',
          hint: 'You cannot execute tests you have not designed, and you cannot plan without knowing what is required.',
        },
        {
          q: 'A requirement says "The system must be fast." In which STLC phase should a tester ideally catch that this cannot be tested, and what should they do?',
          options: [
            'Test execution: run the app and decide whether it feels fast',
            'Requirement analysis: ask the product owner for a measurable target, such as "search answers in under 2 seconds for 95% of requests"',
            'Test cycle closure: mention it in the lessons learned',
            'Never: performance is the developers\' responsibility',
          ],
          answer: 1,
          why: 'Requirement analysis is where testers examine requirements for testability. "Fast" has no pass/fail criterion, so the tester asks for a measurable one. Fixing this now costs a short conversation; discovering it during execution causes arguments and delays.',
          hint: 'The earlier an unclear requirement is fixed, the cheaper it is.',
        },
        {
          q: 'Which STLC phase produces a test summary report, a list of lessons learned and archived test cases for the next release?',
          options: ['Test planning', 'Test case design', 'Test execution', 'Test cycle closure'],
          answer: 3,
          why: 'Test cycle closure (called test completion by ISTQB) wraps up: it checks the exit criteria, reports the final results, records lessons learned and stores reusable testware.',
          hint: 'These are things you produce when the work is finished.',
        },
        {
          q: 'In the V-model, which test level is designed from the business (user) requirements?',
          options: ['Unit testing', 'Integration testing', 'System testing', 'Acceptance testing'],
          answer: 3,
          why: 'The V pairs the first development phase with the last test level: business requirements describe what users need, and acceptance testing checks exactly that. The V-model\'s key idea is that this test design can start as soon as the requirements exist.',
          hint: 'Look at the diagram: the top of the left side is paired with the top of the right side.',
        },
        {
          q: 'In a waterfall project, testers join only after nine months of coding. What is the biggest risk?',
          options: [
            'The testers will be bored',
            'Defects in the requirements and design are discovered very late, when they are most expensive to fix',
            'There will be too few test cases',
            'The developers will finish too early',
          ],
          answer: 1,
          why: 'Every phase built on a defective requirement inherits the defect. Found late, it may mean redesigning and rewriting large parts. This is the "early testing" principle in action, and one of the main reasons teams moved to the V-model and Agile.',
          hint: 'Think about the cost of a mistake that was made in month one but found in month ten.',
        },
        {
          q: 'Which activities belong to the **test execution** phase? (select all that apply)',
          options: [
            'Comparing actual results with expected results',
            'Logging defects for the failures you find',
            'Retesting fixed defects and running regression tests',
            'Estimating effort and deciding what is in scope',
            'Archiving testware for future projects',
          ],
          answer: [0, 1, 2],
          why: 'Execution is where tests are run, results compared, defects reported and fixes retested. Estimating and scoping belong to test planning, archiving to test cycle closure.',
          hint: 'Two of the options happen before testing starts or after it ends.',
        },
        {
          q: 'The test plan says execution may start when "the build passes the smoke test and test data is loaded". Today the build fails the smoke test and the test database is empty. What should happen?',
          options: [
            'Start executing anyway and log every failure as a separate defect',
            'Do not start formal execution: the entry criteria are not met. Report the blockers so they can be fixed',
            'Jump to test cycle closure',
            'Rewrite all the test cases while waiting',
          ],
          answer: 1,
          why: 'Entry criteria exist to avoid wasting effort on a build or environment that is not ready. Executing anyway would produce a flood of meaningless failures. The tester reports the blockers and starts when the criteria are met.',
          hint: 'What are entry criteria for?',
        },
      ],
    }),
    quiz({
      id: 'agile-testing', title: 'Agile and Scrum for Testers', difficulty: 'medium', concept: 'agile',
      blurb: 'User stories, acceptance criteria, definition of done and shift-left.',
      instructions: `# Agile and Scrum for Testers

Most software teams today work in an **Agile** way: build the product in small pieces, show them to users often,
and adapt. The most popular Agile framework is **Scrum**.

## Scrum in one page

- Work is done in **sprints**: fixed periods of 1 to 4 weeks. Each sprint should produce a working, tested **increment**.
- **Accountabilities**:
  - **Product Owner**: decides *what* to build and in which order; owns and orders the **product backlog**.
  - **Scrum Master**: helps the team use Scrum well and removes obstacles.
  - **Developers**: everyone who builds the increment, *testers included*.
- **Events**: **sprint planning** (choose the work), **daily scrum** (15-minute sync), **sprint review** (show
  the increment to stakeholders), **sprint retrospective** (improve the way the team works).

## User stories

Requirements are usually written as short **user stories**:

\`\`\`text
As a returning customer
I want to reorder a previous order with one click
So that I save time on my weekly groceries
\`\`\`

The format is *As a [role], I want [goal], so that [benefit]*. A story is a promise of a conversation, so it is
completed by **acceptance criteria**: concrete, testable conditions that must be true for the story to be accepted.
They are often written as **Given / When / Then**:

\`\`\`text
Given I am logged in and have at least one past order
When I click "Reorder" on that order
Then all items that are still available are added to my cart
And items that are no longer available are listed in a message
\`\`\`

Good stories are small, valuable and **testable** (the INVEST checklist: Independent, Negotiable, Valuable,
Estimable, Small, Testable).

## Definition of Done (DoD)

Acceptance criteria are specific to *one* story. The **Definition of Done** is a checklist the team applies to
*every* item, for example: "code reviewed, unit tests written, acceptance criteria tested, regression suite green,
no open critical bugs". A story is not done until both are satisfied. (Some teams also use a *Definition of Ready*:
what a story needs before it can be planned.)

## The tester's role and shift-left

In Agile, quality is a **whole-team** responsibility. Testers add the most value **early**:

- **Three Amigos**: a business person, a developer and a tester discuss a story together *before* it is built,
  asking "what if the item is out of stock?" and turning answers into examples.
- **Shift-left**: moving testing activities earlier, for example reviewing stories, writing acceptance tests
  before the code (ATDD/BDD), developers writing unit tests as they code.
- Continuous testing and automated regression, because every sprint changes the product.

## Your task

Answer the questions about stories, criteria and the tester's role in Scrum.`,
      hints: ['Acceptance criteria belong to one story; the Definition of Done applies to all of them.'],
      questions: [
        {
          q: 'Look at this user story. What are its problems? (select all that apply)',
          code: 'As a user\nI want the search to be better',
          codeLang: 'text',
          options: [
            'It has no "so that" part, so the value of the change is unknown',
            '"Better" is not testable: there are no acceptance criteria saying what better means',
            'The role "user" is vague: which kind of user?',
            'It is too short: a user story must be at least one page long',
            'It does not say which database the search must use',
          ],
          answer: [0, 1, 2],
          why: 'A useful story names a specific role, a goal and a benefit, and comes with testable acceptance criteria (for example "results include partial matches" or "typos of one letter still find the product"). Stories are meant to be short, and they describe needs, not technical solutions like the database.',
          hint: 'Compare it with the template: As a [role], I want [goal], so that [benefit].',
        },
        {
          q: '"All code is peer-reviewed, the automated regression suite passes, and there are no open critical bugs." This checklist applies to every story the team delivers. What is it?',
          options: ['Acceptance criteria', 'The Definition of Done', 'The sprint goal', 'A test case'],
          answer: 1,
          why: 'A team-wide quality checklist that applies to every backlog item is the Definition of Done. Acceptance criteria, by contrast, are specific to one story and describe its expected behaviour.',
          hint: 'Does the checklist describe one feature\'s behaviour, or a quality bar for all work?',
        },
        {
          q: 'Which acceptance criterion is testable?',
          options: [
            'The reorder button should be user-friendly',
            'The page should load quickly',
            'Given I have a past order with 3 available items, when I click "Reorder", then those 3 items appear in my cart',
            'The feature should work as expected',
          ],
          answer: 2,
          why: 'A testable criterion has a clear starting situation, an action, and an observable result you can mark pass or fail. "User-friendly", "quickly" and "as expected" mean different things to different people.',
          hint: 'Could two different testers disagree about whether it passed?',
        },
        {
          q: 'Which of these are examples of **shift-left** testing? (select all that apply)',
          options: [
            'A tester joins backlog refinement and asks "what happens if an item is out of stock?" before coding starts',
            'Writing acceptance tests together with the product owner before the feature is developed',
            'Developers writing unit tests while they write the code',
            'Adding three extra testers in the last week before the release',
            'Relying on production monitoring to find problems after release',
          ],
          answer: [0, 1, 2],
          why: 'Shift-left means moving testing activities earlier in the life cycle, where defects are cheaper to prevent or fix. More testers at the end and monitoring in production are the opposite direction (production monitoring is sometimes called shift-right, and is useful, but it is not shift-left).',
          hint: 'Imagine a timeline from left (idea) to right (production). Where does each activity sit?',
        },
        {
          q: 'In Scrum, who decides the order of the items in the product backlog?',
          options: ['The Scrum Master', 'The Product Owner', 'The testers', 'The most senior developer'],
          answer: 1,
          why: 'The Product Owner is accountable for maximising the value of the product and for ordering the product backlog. Testers influence it by pointing out risks, but the Product Owner decides.',
          hint: 'Which role decides "what" gets built first?',
        },
        {
          q: 'Before a story is pulled into a sprint, a business analyst, a developer and a tester meet to discuss it and agree on concrete examples. What is this practice called?',
          options: ['Daily scrum', 'Three Amigos', 'Sprint retrospective', 'Pair programming'],
          answer: 1,
          why: 'The Three Amigos bring the business, development and testing perspectives together early. Each sees different gaps, so misunderstandings are resolved before any code is written.',
          hint: 'Count the people and their three roles.',
        },
        {
          q: 'At the end of a sprint, the team discusses that bugs were found too late and agrees that testers will review every story before sprint planning. Which Scrum event is this?',
          options: ['Sprint review', 'Sprint retrospective', 'Sprint planning', 'Daily scrum'],
          answer: 1,
          why: 'The retrospective is about improving how the team works. The sprint review, which sounds similar, is about inspecting the product increment with stakeholders.',
          hint: 'Are they discussing the product, or their own way of working?',
        },
      ],
    }),
    quiz({
      id: 'ep-bva', title: 'Equivalence Partitions and Boundary Values', difficulty: 'medium', concept: 'techniques',
      blurb: 'Pick a few smart test values instead of thousands of random ones.',
      instructions: `# Equivalence Partitions and Boundary Values

You cannot test every input (remember: exhaustive testing is impossible). These two techniques help you choose a
handful of values that find most input-related bugs. They are the techniques interviewers ask about most.

## Equivalence partitioning (EP)

Split all possible inputs into groups, called **partitions**, that the system should treat **the same way**. If one
value from a partition works, the others most likely work too, so you test **one value per partition**.

Example: an age field accepts whole numbers from **18 to 65**.

| Partition | Range | Valid? | Example value |
|---|---|---|---|
| Too young | 17 and below | Invalid | 10 |
| Allowed | 18 to 65 | Valid | 40 |
| Too old | 66 and above | Invalid | 70 |

Three partitions, so three tests cover them all. You can add more invalid partitions when they make sense:
letters ("abc"), decimals (25.5), an empty field.

**One invalid value per test.** If a test uses an invalid age *and* an invalid e-mail at the same time and an error
appears, you cannot tell which check produced it, and a broken check can hide behind the working one.

## Boundary value analysis (BVA)

Developers often slip at the edges: \`>\` instead of \`>=\`, 65 instead of 66. BVA tests the values at the
**boundaries** of each partition.

- **2-value BVA**: each boundary value plus its closest neighbour in the next partition.
  For 18 to 65: **17, 18, 65, 66**.
- **3-value BVA**: each boundary plus the closest neighbours on *both* sides.
  For 18 to 65: **17, 18, 19, 64, 65, 66**.

"Closest neighbour" depends on the precision: for whole numbers it is 1 away, for prices in cents it is 0.01 away
(so the neighbours of $20.00 are $19.99 and $20.01).

EP and BVA work together: EP gives you the partitions, BVA tells you to test their edges.

## Your task

Apply EP and BVA to the requirements in the questions.`,
      hints: ['Draw a number line, mark where the behaviour changes, then list the values on each side of every change.'],
      questions: [
        {
          q: 'The age field accepts whole numbers from 18 to 65 inclusive. Using **2-value** boundary value analysis, which values should you test? (select all that apply)',
          options: ['17', '18', '19', '40', '64', '65', '66'],
          answer: [0, 1, 5, 6],
          why: '2-value BVA takes each boundary (18 and 65) plus its nearest neighbour in the adjacent invalid partition (17 and 66). 19 and 64 are added only in 3-value BVA, and 40 is a typical equivalence partitioning value, not a boundary.',
          hint: 'Find the two places on the number line where valid turns into invalid. Take the value on each side of each change.',
        },
        {
          q: 'Same field (18 to 65, numbers only). What is the minimum number of tests needed to cover every equivalence partition: below, inside, and above the range?',
          options: ['1', '2', '3', '6'],
          answer: 2,
          why: 'There are three partitions (below 18, 18 to 65, above 65) and equivalence partitioning needs one value from each. Invalid partitions are tested one per test, so they cannot be merged into a single test.',
          hint: 'Count the partitions in the table from the lesson.',
        },
        {
          q: 'Which set contains exactly one value from each of the three shipping-price partitions?',
          code: `Shipping cost (amounts in dollars and cents):
  orders below $20.00             -> $5 shipping
  orders from $20.00 to $99.99    -> $2 shipping
  orders of $100.00 and above     -> free shipping`,
          codeLang: 'text',
          options: ['$10.00, $50.00, $150.00', '$19.99, $20.00, $20.01', '$5.00, $15.00, $19.00', '$20.00, $100.00, $1,000.00'],
          answer: 0,
          why: '$10 is below $20, $50 is between $20.00 and $99.99, and $150 is above $100, so all three partitions are covered. The other sets either cluster around one boundary or leave a partition out (the last one has nothing below $20).',
          hint: 'Place each value of each set into its partition and check that no partition is empty or doubled.',
        },
        {
          q: 'Same shipping rules. Using 2-value BVA, which values test the boundary between "$2 shipping" and "free shipping"? (select all that apply)',
          code: `orders from $20.00 to $99.99    -> $2 shipping
orders of $100.00 and above     -> free shipping`,
          codeLang: 'text',
          options: ['$99.98', '$99.99', '$100.00', '$100.01', '$101.00'],
          answer: [1, 2],
          why: 'The behaviour changes between $99.99 (last value with $2 shipping) and $100.00 (first value with free shipping). With cent precision these two are the boundary pair. $99.98 and $100.01 would be added in 3-value BVA.',
          hint: 'With prices in cents, the closest neighbour is one cent away. Where exactly does the shipping cost change?',
        },
        {
          q: 'A tester writes one test with age = -5, name = "" (empty) and email = "abc", and sees an error message. What is wrong with this test?',
          options: [
            'Nothing: combining invalid values saves time',
            'Several invalid values in one test: you cannot tell which check produced the error, and a broken check can be hidden by a working one',
            'It should use a valid age instead of -5',
            'Error messages should never be tested',
          ],
          answer: 1,
          why: 'If the e-mail check fires, you never learn whether the age and name checks work at all. Testing each invalid partition separately (one invalid value per test, all other fields valid) avoids this masking.',
          hint: 'If only the e-mail check worked and the other two were broken, what would this test show?',
        },
        {
          q: 'A password must be 8 to 20 characters long. Using **3-value** BVA, how many lengths do you test for these two boundaries?',
          options: ['2', '4', '6', '8'],
          answer: 2,
          why: 'For each boundary, 3-value BVA tests the boundary and both neighbours: 7, 8, 9 and 19, 20, 21. That is six values in total.',
          hint: 'Each boundary gets three values. How many boundaries are there?',
        },
        {
          q: 'A quantity field accepts whole numbers from 1 to 10 items. Which inputs belong to an **invalid** partition? (select all that apply)',
          options: ['0', '5', '11', '"two"', '2.5', '10'],
          answer: [0, 2, 3, 4],
          why: '0 is below the range, 11 is above it, "two" is not a number and 2.5 is not a whole number: four different invalid partitions. 5 and 10 are valid (10 is the upper boundary and is still allowed).',
          hint: 'Check each value against all parts of the rule: a number, a whole number, and between 1 and 10.',
        },
      ],
    }),
    quiz({
      id: 'test-cases', title: 'Writing Good Test Cases', difficulty: 'medium', concept: 'test-cases',
      blurb: 'Preconditions, steps, expected results, and positive and negative tests.',
      instructions: `# Writing Good Test Cases

A **test scenario** is a one-line idea of *what* to test: "Check that a user can reset their password."
A **test case** says exactly *how*: what must be true before you start, what to do, with which data, and what
should happen. A good test case can be run by any colleague and gives the same result every time.

## Anatomy of a test case

\`\`\`text
ID:             TC-LOGIN-004
Title:          Login fails with a wrong password
Requirement:    REQ-AUTH-02
Priority:       High
Preconditions:  A user maria@test.com exists with the password Sunflower#7.
                The user is logged out and the login page is open.
Test data:      email = maria@test.com, password = sunflower#7 (wrong case)
Steps:
  1. Enter the email.
  2. Enter the password.
  3. Click "Log in".
Expected result:
  - The message "Email or password is incorrect" is shown.
  - The user stays on the login page and is not logged in.
\`\`\`

- **Preconditions**: the state the system must be in *before* step 1 (data that exists, the page that is open, the user's role).
- **Steps**: short, numbered, one action each.
- **Expected result**: specific and observable, so anyone can decide pass or fail. "Works fine" is not an expected result; "the cart icon shows 3" is.
- After running it you record the **actual result** and a **status**: Passed, Failed, **Blocked** (cannot be run, for example because the environment is down) or Not run.

## Qualities of a good test case

- **One clear purpose**, described in the title.
- **Independent**: it sets up what it needs in its preconditions instead of relying on another test having run first.
- **Repeatable and unambiguous**: concrete data, no "enter some valid name".
- **Traceable**: linked to the requirement it checks.

## Positive and negative tests

- **Positive tests** use valid input and the expected flow: "sign up with valid data".
- **Negative tests** use invalid input or unexpected actions and check the system handles them gracefully:
  an e-mail without a domain, an empty required field, 5,000 characters in a name field, clicking "Pay" twice.

Many serious bugs hide in negative paths, because developers usually test the happy path themselves.
Note: a valid boundary (for example a name of exactly the maximum allowed length) is still a *positive* test.

## Your task

Review the test cases and answer the questions.`,
      hints: ['Ask: could a colleague who has never seen this feature run this test and decide pass or fail without asking me?'],
      questions: [
        {
          q: 'What is wrong with this test case? (select all that apply)',
          code: `Title:     Test login
Steps:     1. Log in.
           2. Check that it works.
Expected:  Works fine.`,
          codeLang: 'text',
          options: [
            'No preconditions or test data: which user, which password?',
            'The expected result is not specific enough to decide pass or fail',
            'The steps are too vague to be repeated the same way by someone else',
            'It should have at least 10 steps',
            'Test cases should not have a title',
          ],
          answer: [0, 1, 2],
          why: 'Without data, precise steps and an observable expected result, two testers could run this "test" differently and disagree about the outcome. Length is not a quality goal, and a clear title is part of a good test case.',
          hint: 'Imagine handing it to a new colleague. What would they have to ask you?',
        },
        {
          q: 'Which is the best expected result for the test "Add 3 notebooks priced $9.00 each to the cart"?',
          options: [
            'The cart works correctly',
            'No errors appear',
            'The cart icon shows 3 and the cart subtotal shows $27.00',
            'As described in the requirements',
          ],
          answer: 2,
          why: 'It is specific and observable: anyone can look at the screen and decide pass or fail. "No errors" would pass even if the subtotal were wrong, and "works correctly" depends on the tester\'s opinion.',
          hint: 'Which option would catch a wrong subtotal?',
        },
        {
          q: 'Which of these are **negative** tests for a sign-up form? (select all that apply)',
          options: [
            'Submit the form with the email "maria@"',
            'Submit the form with the password field empty',
            'Sign up with a valid name, email and password',
            'Paste 5,000 characters into the name field',
            'Sign up with a name of exactly the maximum allowed length',
          ],
          answer: [0, 1, 3],
          why: 'An invalid e-mail, a missing required field and an absurdly long input all check that the system rejects bad data gracefully. Valid data, including a valid boundary such as the maximum allowed length, should be accepted, so those are positive tests.',
          hint: 'Should the system accept or reject each input?',
        },
        {
          q: 'For the test case "Remove an item from the cart", what belongs in the **preconditions**?',
          options: [
            'The user is logged in and the cart contains at least one item',
            'Click the trash icon next to the item',
            'The item disappears and the subtotal is updated',
            'Status: Passed',
          ],
          answer: 0,
          why: 'Preconditions describe the state needed before step 1. Clicking the trash icon is a step, the disappearing item is the expected result, and the status is recorded after execution.',
          hint: 'What must already be true before you can even start?',
        },
        {
          q: 'You cannot run TC-PAY-010 because the payment sandbox has been down all morning. What status should you record?',
          options: ['Passed', 'Failed', 'Blocked', 'Deleted'],
          answer: 2,
          why: 'Blocked means the test could not be executed because of an external obstacle. Marking it Failed would wrongly suggest a defect in the feature; marking it Passed would hide a gap in the testing.',
          hint: 'Did the feature fail, or could the test simply not be run?',
        },
        {
          q: 'TC-12 only passes if TC-11 has run before it and created an order. What is the main problem?',
          options: [
            'None: running tests in order is good practice',
            'The tests depend on each other: if TC-11 fails or is skipped, TC-12 fails for the wrong reason. TC-12 should create the data it needs in its preconditions',
            'TC-11 should be deleted',
            'TC-12 should be run twice to be sure',
          ],
          answer: 1,
          why: 'Dependent tests produce misleading results and cannot be run alone or in a different order (for example in parallel automation). An independent test prepares its own data, so a failure always points at the feature it checks.',
          hint: 'What happens to TC-12 on a day when TC-11 is skipped?',
        },
        {
          q: '"Verify that a user can reset their password." What is this, best described?',
          options: ['A test scenario', 'A complete test case', 'A test step', 'A bug report'],
          answer: 0,
          why: 'It states what to test in one line, without preconditions, data, steps or expected results. A scenario like this usually expands into several test cases: valid reset, expired link, unknown e-mail, link used twice...',
          hint: 'Does it tell you exactly how to test, with what data, and what should happen?',
        },
      ],
    }),
    quiz({
      id: 'bug-reports', title: 'Bug Reports That Get Fixed', difficulty: 'medium', concept: 'defects',
      blurb: 'Write clear defect reports, rate severity vs priority, follow the bug life cycle.',
      instructions: `# Bug Reports That Get Fixed

Finding a bug is half the job. If the developer cannot understand or reproduce it, it will not be fixed. A good
bug report is **clear, factual, reproducible and complete**.

## The fields of a good report

\`\`\`text
ID:            BUG-1042
Title:         Checkout: "Pay" button does nothing when the cart contains a discounted item
Environment:   Build 2.8.1, staging, Chrome 131, Windows 11
Preconditions: Logged in as buyer@test.com; cart has "Blue Mug" (on sale, -20%)
Steps to reproduce:
  1. Open the cart.
  2. Click "Checkout".
  3. Fill in a valid test card and click "Pay".
Expected result: The order is placed and the confirmation page is shown.
Actual result:   Nothing happens. The console shows "TypeError: price.toFixed is not a function".
Reproducible:  5 of 5 attempts; does NOT happen without the discounted item
Severity:      Critical     Priority: High
Attachments:   screen recording, console log
\`\`\`

Tips:

- **Title**: what is wrong + where + under which condition. Someone should understand it from the title alone.
- **One bug per report**, so each can be fixed, retested and closed on its own.
- **Reproduce it first**, find the **minimal steps**, and note what does *not* trigger it.
- **Search for duplicates** before filing.
- Stay **factual and neutral**: describe the behaviour, never blame a person.

## Severity vs priority

- **Severity** = how bad is the *impact* on the system or the user? (Critical, Major, Minor, Trivial.) Usually set by the tester.
- **Priority** = how *soon* should it be fixed? (High, Medium, Low.) A business decision, usually by the product owner.

They are independent:

| Example | Severity | Priority |
|---|---|---|
| Payment fails for all Visa cards in production | High | High |
| Company name misspelled on the home page the day before a big campaign | Low | High |
| Crash in a yearly report used by one admin, next needed in 11 months | High | Low |
| A tooltip has a small typo on a rarely visited settings page | Low | Low |

## The bug life cycle

\`\`\`text
New -> Assigned -> In progress -> Fixed -> Ready for retest -> Verified -> Closed
                                               |
                         retest fails  <-------+-------> Reopened -> back to the developer
Other outcomes: Rejected (not a bug), Duplicate, Deferred (fix later)
\`\`\`

The tester who reported the bug usually **retests** it. If the fix works it is verified and closed; if not, it is
**reopened** with details of what still fails. Tool names differ (Jira, Azure DevOps...), but the idea is the same.

## Your task

Review the reports and rate the bugs.`,
      hints: ['Severity is about impact, priority is about urgency. Decide each one separately.'],
      questions: [
        {
          q: 'This report was filed by a new team member. Which important information is missing? (select all that apply)',
          code: `Title:       Checkout broken
Description: I tried to buy something and it didn't work. Please fix ASAP!!!
Severity:    Critical`,
          codeLang: 'text',
          options: [
            'Steps to reproduce',
            'Expected result and actual result',
            'Environment: app version, browser or device',
            'The name of the developer who caused the bug',
            'A proposed code change that fixes it',
          ],
          answer: [0, 1, 2],
          why: 'Without steps, expected vs actual results and the environment, a developer cannot reproduce or even understand the problem. Naming a culprit is blame, not information, and testers are not expected to propose code fixes.',
          hint: 'What would a developer need to see the same failure on their own machine?',
        },
        {
          q: 'Which is the best bug title?',
          options: [
            'Bug in app',
            'Checkout doesn\'t work!!!',
            'Checkout: "Pay" button does nothing when the cart contains a discounted item',
            'Please look at the payment page ASAP',
          ],
          answer: 2,
          why: 'It says where (checkout), what (Pay does nothing) and under which condition (discounted item). Developers and managers scanning a list of 200 bugs can understand and prioritise it from the title alone.',
          hint: 'A good title answers where, what and when.',
        },
        {
          q: 'The company name is misspelled ("Acme Bnak") on the home page banner, the day before a big marketing launch. Everything works. How would you rate it?',
          options: ['High severity, high priority', 'Low severity, high priority', 'High severity, low priority', 'Low severity, low priority'],
          answer: 1,
          why: 'The system works perfectly, so the technical impact (severity) is low. But it damages the brand in front of thousands of new visitors tomorrow, so the business wants it fixed now (high priority).',
          hint: 'Rate the impact on how the system works, then separately the urgency for the business.',
        },
        {
          q: 'The app crashes when an admin exports the yearly archive report. Only one internal admin uses it, once a year, and the next time is in 11 months. How would you rate it?',
          options: ['High severity, high priority', 'Low severity, high priority', 'High severity, low priority', 'Low severity, low priority'],
          answer: 2,
          why: 'A crash is a severe failure (high severity), but it affects one internal user, and not for 11 months, so it can safely be scheduled later (low priority). Severity describes the impact, priority the urgency.',
          hint: 'A crash is always bad. But how soon does it actually hurt anyone?',
        },
        {
          q: 'In production, payment fails for every customer paying with a Visa card. How would you rate it?',
          options: ['High severity, high priority', 'Low severity, high priority', 'High severity, low priority', 'Low severity, low priority'],
          answer: 0,
          why: 'A core function is broken (high severity) and it is losing money every minute for many real customers (high priority). This is the classic "drop everything" bug, often fixed with a hotfix.',
          hint: 'Consider both the impact and how many people it is hurting right now.',
        },
        {
          q: 'A developer marks your bug as "Fixed". You retest it on the new build and the bug still happens. What should the status become?',
          options: ['Closed', 'Reopened', 'Rejected', 'Deferred'],
          answer: 1,
          why: 'A failed retest sends the bug back to the developer as Reopened, with a comment saying what you tested, on which build, and what still fails. Closing it would hide a live defect.',
          hint: 'The fix did not work. Where does the bug need to go?',
        },
        {
          q: 'A developer rejects your bug with the comment "Works on my machine". What is the best next step?',
          options: [
            'Reopen it immediately and ask your manager to force a fix',
            'Gather more information: compare environments and data, confirm it still reproduces, attach logs or a video, then discuss it with the developer',
            'Close the bug: the developer knows the code best',
            'File the same bug again under a new ID',
          ],
          answer: 1,
          why: '"Works on my machine" usually means the environments or data differ (browser, build, account, settings). Finding that difference turns an argument into a fix. Escalating, giving up or duplicating the report all waste time.',
          hint: 'What could be different between your setup and the developer\'s?',
        },
      ],
    }),

    // ------------------------------------------------------------ Advanced
    quiz({
      id: 'combinations', title: 'Decision Tables and Pairwise Testing', difficulty: 'hard', concept: 'techniques',
      blurb: 'Test combinations of rules and settings without testing every combination.',
      instructions: `# Decision Tables and Pairwise Testing

Equivalence partitioning looks at one input at a time. Many bugs, however, appear only when **several conditions
combine**. Two techniques handle combinations: decision tables for **business rules**, and pairwise testing for
**many parameters or configurations**.

## Decision tables

A decision table lists **conditions** (inputs), **actions** (outcomes), and one column per **rule** (combination).

Requirement: *"Members get free shipping. Non-members get free shipping on orders of $50 or more."*

| Conditions and actions | R1 | R2 | R3 | R4 |
|---|---|---|---|---|
| Is a member? | Yes | Yes | No | No |
| Order of $50 or more? | Yes | No | Yes | No |
| **Free shipping** | Yes | Yes | Yes | No |

- With **n** yes/no conditions the full table has **2 to the power n** rules: 2 conditions give 4 rules, 3 give 8, 4 give 16.
- Each rule becomes at least one test case.
- Writing the table reveals **gaps** in the requirements: combinations nobody thought about.
- **Collapsing**: R1 and R2 have the same outcome and differ only in the order amount, so for members the amount
  does not matter. They can be merged into one rule where the amount is "-" (any value). The collapsed table has 3 rules.

## Pairwise testing

Imagine checking a web shop with:

- Browser: Chrome, Firefox, Edge (3)
- Payment: card, PayPal, voucher (3)
- Language: English, German (2)

All combinations: 3 x 3 x 2 = **18** tests. Add a few more parameters and you quickly reach thousands.
Studies of real failures show that most configuration bugs are triggered by **one value, or an interaction of two**.
**Pairwise testing** therefore guarantees that **every pair of values of any two parameters** appears in at least
one test. Here that takes **9** tests instead of 18; with many parameters the saving is enormous.

A tiny example with three on/off settings A, B and C needs only 4 tests instead of 8:

\`\`\`text
Test  A    B    C
1     off  off  off
2     off  on   on
3     on   off  on
4     on   on   off
\`\`\`

Check any two columns: all four pairs (off/off, off/on, on/off, on/on) appear.

Pairwise sets are generated with tools such as **PICT** or AllPairs. Limits: a bug that needs **three specific
values together** may be missed, and impossible combinations must be excluded as constraints.

## Your task

Build, complete and check combination tests.`,
      hints: ['Decision tables: count the conditions, then think 2 x 2 x 2...', 'Pairwise: list the pairs for two columns at a time.'],
      questions: [
        {
          q: 'A decision table has 4 conditions, each of which can be true or false. How many rules does the full (not collapsed) table have?',
          options: ['4', '8', '16', '32'],
          answer: 2,
          why: 'Each yes/no condition doubles the number of combinations: 2 x 2 x 2 x 2 = 16. This fast growth is why collapsing "doesn\'t matter" rules and choosing the important ones is a key skill.',
          hint: 'Each new yes/no condition doubles the count.',
        },
        {
          q: 'This decision table is incomplete. Which rule is missing, and what is its expected result?',
          code: `Rule: "Students get 10% off. Customers with a coupon get 20% off.
       Discounts do not stack: a student with a coupon gets 20%."

                 R1    R2    R3
Student?         Yes   Yes   No
Has coupon?      Yes   No    Yes
Discount         20%   10%   20%`,
          codeLang: 'text',
          options: [
            'Student without a coupon: 10%',
            'Not a student, with a coupon: 30%',
            'Not a student, no coupon: no discount (0%)',
            'No rule is missing',
          ],
          answer: 2,
          why: 'Two yes/no conditions give four combinations, and "not a student, no coupon" is missing. Its expected result (no discount) seems obvious, but writing it down forces the question "is that really what the business wants?", and this case is often where bugs hide.',
          hint: 'List all four Yes/No combinations and tick off the ones already in the table.',
        },
        {
          q: 'Which rules can be collapsed into one rule using a "-" (doesn\'t matter) entry?',
          code: `Rule  Account locked?  Password correct?  Action
R1    Yes              Yes                Show "Account locked"
R2    Yes              No                 Show "Account locked"
R3    No               Yes                Log the user in
R4    No               No                 Show "Wrong password"`,
          codeLang: 'text',
          options: ['R1 and R2', 'R3 and R4', 'R1 and R3', 'None of them'],
          answer: 0,
          why: 'R1 and R2 have the same action and differ only in "password correct?". When the account is locked, the password does not matter, so they become one rule: locked = Yes, password = "-". R3 and R4 have different actions and cannot be merged.',
          hint: 'Two rules can be merged when their actions are identical and they differ in exactly one condition.',
        },
        {
          q: 'Browser (3 values) x payment method (3 values) x language (2 values) gives 18 combinations. What is the minimum number of tests that can cover **every pair** of values?',
          options: ['3', '6', '9', '18'],
          answer: 2,
          why: 'Browser and payment alone form 3 x 3 = 9 different pairs, and each test contains only one browser-payment pair, so at least 9 tests are needed. 9 is also enough, because the two languages can be spread over those 9 tests so that every browser-language and payment-language pair appears.',
          hint: 'Look at the two largest parameters: how many different pairs do they form, and how many of those pairs fit in one test?',
        },
        {
          q: 'Which statements about pairwise testing are true? (select all that apply)',
          options: [
            'It ensures every combination of values of any two parameters is tested at least once',
            'It tests every possible combination of all parameters',
            'A defect that needs three specific values together might be missed',
            'Pairwise test sets are usually generated with a tool such as PICT',
            'It only works when every parameter has exactly two values',
          ],
          answer: [0, 2, 3],
          why: 'Pairwise covers all two-way interactions, not all combinations, so rare three-way bugs can slip through (that is the trade-off for a much smaller test set). Generators do the tedious work, and parameters may have any number of values.',
          hint: 'The name says what it guarantees. What does it not guarantee?',
        },
        {
          q: 'These four tests were meant to cover all pairs of three on/off settings. Which pairs are **not** covered? (select all that apply)',
          code: `Test  Dark mode  Logged in  Mobile
1     On         Yes        Yes
2     On         No         No
3     Off        Yes        No
4     Off        Yes        Yes`,
          codeLang: 'text',
          options: [
            'Dark mode Off + Logged in No',
            'Logged in No + Mobile Yes',
            'Dark mode On + Mobile No',
            'Dark mode Off + Mobile Yes',
            'Logged in Yes + Mobile No',
          ],
          answer: [0, 1],
          why: '"Logged in = No" appears only in test 2, together with Dark mode On and Mobile No, so the pairs Off/No and No/Yes are never tested. Dark mode On + Mobile No is in test 2, Off + Mobile Yes in test 4, and Logged in Yes + Mobile No in test 3. Changing test 4 to "Off, No, Yes" would cover every pair.',
          hint: 'Take two columns at a time and list which of the four possible pairs appear.',
        },
        {
          q: 'Situation A: an insurance premium depends on the combination of age group, smoker (yes/no) and previous claims (yes/no), each combination giving a specific price. Situation B: a web app must be checked on 4 browsers, 3 operating systems, 3 screen sizes and 2 languages. Which techniques fit best?',
          options: [
            'A: decision table. B: pairwise testing',
            'A: pairwise testing. B: decision table',
            'A and B: boundary value analysis',
            'A: state transition testing. B: equivalence partitioning',
          ],
          answer: 0,
          why: 'A is a business rule where every combination has a specific expected outcome, so a decision table ensures each one is checked. B is a configuration space where most problems come from single values or pairs, so pairwise testing gives strong coverage with far fewer tests than all 72 combinations.',
          hint: 'Which situation has a defined expected result for each combination, and which is about compatibility?',
        },
      ],
    }),
    quiz({
      id: 'state-transitions', title: 'State Transition Testing', difficulty: 'hard', concept: 'techniques',
      blurb: 'Test systems whose behaviour depends on what happened before.',
      instructions: `# State Transition Testing

Some systems react differently to the *same* action depending on their current **state**. Pressing "Cancel" on an
order that has not shipped refunds the customer; pressing it on a delivered order should do nothing. State
transition testing models this behaviour and tests it systematically.

## The building blocks

- **State**: a situation the system can be in (Created, Paid, Shipped...).
- **Event**: something that happens (the customer pays, the warehouse ships).
- **Transition**: a change from one state to another caused by an event.
- **Action**: what the system does during the transition (send an e-mail, issue a refund).
- **Guard condition**: a condition that must be true for the transition to happen ("only if all items are in stock").

## Example: an online order

\`\`\`text
Created --pay--> Paid --ship--> Shipped --deliver--> Delivered
Created --cancel--> Cancelled
Paid --cancel [action: refund the customer]--> Cancelled
\`\`\`

The same model as a **state table**: every state against every event. Empty combinations are **invalid transitions**.

| State / Event | pay | ship | deliver | cancel |
|---|---|---|---|---|
| Created | Paid | invalid | invalid | Cancelled |
| Paid | invalid | Shipped | invalid | Cancelled (refund) |
| Shipped | invalid | invalid | Delivered | invalid |
| Delivered | invalid | invalid | invalid | invalid |
| Cancelled | invalid | invalid | invalid | invalid |

This order model has **5 valid transitions**. Delivered and Cancelled are **final states**: nothing can happen after them.

## Coverage levels

- **All states**: every state is visited at least once.
- **All valid transitions** (also called 0-switch coverage): every valid transition is exercised at least once. This is the most common target.
- **All transitions**: all valid transitions *plus* an attempt at each invalid one, checking it is rejected safely.

Invalid transitions are where serious bugs live: shipping an unpaid order, paying twice, cancelling after delivery.
Test them **one per test**, like invalid partitions.

## Your task

Use the order model above and the models in the questions.`,
      hints: ['Read the state table row by row: the row is where you are, the column is what happens.'],
      questions: [
        {
          q: 'Using the order model from the lesson, which transition is **invalid**?',
          options: ['Created + pay -> Paid', 'Paid + cancel -> Cancelled', 'Shipped + cancel -> Cancelled', 'Shipped + deliver -> Delivered'],
          answer: 2,
          why: 'In the Shipped row, the cancel column says invalid: once the parcel has left the warehouse, the order can no longer be cancelled this way. A good test tries it anyway and checks that the system refuses clearly and the state stays Shipped.',
          hint: 'Find the Shipped row in the state table and look at each column.',
        },
        {
          q: 'Each test starts in Created and follows only valid transitions. What is the minimum number of tests needed to cover **all 5 valid transitions** of the order model?',
          options: ['1', '2', '3', '5'],
          answer: 2,
          why: 'Three transitions lead into a final state (Created to Cancelled, Paid to Cancelled, Shipped to Delivered), and a test cannot continue after a final state, so each test can cover at most one of them. Three tests do it: pay-ship-deliver, cancel, and pay-cancel.',
          hint: 'Notice that after Delivered or Cancelled nothing more can happen. How many transitions end in such a state?',
        },
        {
          q: 'An ATM card is blocked after three wrong PINs. Which set of tests achieves **all valid transitions** coverage?',
          code: `S0 Waiting for PIN  --correct PIN-->  S4 Access granted
S0 Waiting for PIN  --wrong PIN-->    S1 One failed try
S1 One failed try   --correct PIN-->  S4 Access granted
S1 One failed try   --wrong PIN-->    S2 Two failed tries
S2 Two failed tries --correct PIN-->  S4 Access granted
S2 Two failed tries --wrong PIN-->    S3 Card blocked`,
          codeLang: 'text',
          options: [
            '(correct), (wrong, correct), (wrong, wrong, correct), (wrong, wrong, wrong)',
            '(wrong, wrong, wrong), (correct)',
            '(wrong, correct), (wrong, wrong, wrong)',
            '(correct), (wrong, wrong, correct)',
          ],
          answer: 0,
          why: 'The model has 6 valid transitions, and four of them end in a final state (S4 three times, S3 once), so at least four tests are needed. The first set covers all six. The others miss transitions such as S1 to S4 and S2 to S4 (second set), S0 to S4 and S2 to S4 (third), or S1 to S4 and S2 to S3 (fourth).',
          hint: 'Write the six transitions down and tick them off for each set.',
        },
        {
          q: 'Which are good **invalid-transition** tests for the order model? (select all that apply)',
          options: [
            'Try to ship an order that is still Created (not paid)',
            'Try to cancel an order that is already Shipped',
            'Try to pay a second time for an order that is already Paid',
            'Cancel an order that is Paid',
            'Mark a Shipped order as Delivered',
          ],
          answer: [0, 1, 2],
          why: 'Shipping an unpaid order, cancelling a shipped one and paying twice are all "invalid" cells in the state table, and each would cost real money if the system allowed it. Cancelling a Paid order and delivering a Shipped one are valid transitions.',
          hint: 'Look up each state and event pair in the state table.',
        },
        {
          q: 'A bug: after cancelling a Paid order, the status correctly shows Cancelled, but the customer never gets their money back. Which part of the model is not implemented correctly?',
          options: ['The state', 'The event', 'The action of the transition', 'The guard condition'],
          answer: 2,
          why: 'The transition itself happened (Paid to Cancelled), but the action that should accompany it, the refund, did not. Checking only the final state would miss this bug, so a good state transition test also verifies the actions.',
          hint: 'The status changed correctly. What else was supposed to happen during that change?',
        },
        {
          q: 'The transition Paid to Shipped may only happen "if all items are in stock". What is this condition called?',
          options: ['An action', 'A guard condition', 'A final state', 'An event'],
          answer: 1,
          why: 'A guard condition must be true for the transition to fire. It deserves its own tests: same state, same event, guard true (transition happens) and guard false (order stays Paid).',
          hint: 'It decides whether the transition is allowed to happen.',
        },
      ],
    }),
    quiz({
      id: 'exploratory-testing', title: 'Exploratory Testing', difficulty: 'hard', concept: 'exploratory',
      blurb: 'Charters, heuristics and time-boxed sessions: structured freedom.',
      instructions: `# Exploratory Testing

**Exploratory testing** means learning about the product, designing tests and running them **at the same time**.
Each test you run teaches you something that shapes the next one. It is how experienced testers find the bugs that
nobody wrote a test case for.

It is **not** random clicking. Good exploratory testing is focused, time-boxed and documented.

## When to use it

- New features with thin or missing specifications.
- Short deadlines, where writing full test cases first is not realistic.
- Alongside scripted and automated tests, to find what they miss.
- Learning a new product quickly.

## Charters

A **charter** gives a session its mission. A popular template:

> Explore *target* with *resources* to discover *information*.

Example: *Explore the coupon field at checkout with expired, reused and lowercase codes to discover how discount
rules can be abused.* A charter is narrow enough to focus you, but does not dictate every step.

## Session-based test management (SBTM)

- Work in **sessions**: uninterrupted time boxes, typically 60 to 120 minutes, one charter each.
- Keep **session notes**: what you covered, bugs found, questions, ideas for new charters.
- Track roughly how the time was spent: setup, test design and execution, bug investigation and reporting.
- End with a short **debrief** with the test lead: what did we learn, what is left, what next?

When you spot something interesting **outside** your charter, write it down as an idea for a future charter and
return to your mission. Otherwise sessions drift and coverage becomes impossible to judge.

## Heuristics: idea generators

Heuristics are rules of thumb that suggest what to try next:

- **Goldilocks**: too small, too big, just right (empty, 1 character, normal, 10,000 characters).
- **CRUD**: Create, Read, Update, Delete every kind of data. Can I edit something after deleting it?
- **Interruptions**: back button, refresh, double-click, close the tab, lose the network in the middle of an action.
- **SFDPOT** ("San Francisco Depot"): look at the Structure, Function, Data, Platform, Operations and Time of the product.
- **Follow the data**: enter something in one place and check everywhere it should (and should not) appear.

Exploratory testing belongs to the **experience-based** techniques, together with **error guessing** (using
experience of typical mistakes to target tests) and **checklist-based testing**.

## Your task

You are in the middle of exploratory sessions. Decide what to do.`,
      hints: ['A charter gives focus; heuristics give ideas; notes and debriefs make the work visible.'],
      questions: [
        {
          q: 'Which is the best exploratory testing charter?',
          options: [
            'Test the app',
            'Explore the profile photo upload with very large, tiny, corrupted and non-image files to discover how upload validation and error messages behave',
            'Click around for two hours and see what happens',
            'Execute test cases TC-001 to TC-050',
          ],
          answer: 1,
          why: 'It names a target (photo upload), resources (kinds of files) and the information sought (validation and error behaviour). "Test the app" has no focus, "click around" has no mission, and running TC-001 to TC-050 is scripted testing.',
          hint: 'Use the template: explore target, with resources, to discover information.',
        },
        {
          q: 'Your charter is "coupon abuse". You notice that "SAVE10" works and "save10" works too. What is the best next step?',
          options: [
            'Stop the session and write a full test plan first',
            'Follow the lead: try " SAVE10 " with spaces, applying it twice, combining it with another coupon, using it after checkout, and note what you find',
            'Ignore it and switch to testing the search page',
            'Immediately log a critical bug saying that case-insensitive codes are wrong',
          ],
          answer: 1,
          why: 'Exploratory testing uses what you just learned to design the next test. Lenient code matching suggests other leniencies that could be abused, which is exactly your charter. Case-insensitivity by itself may be intended, so check the expectations before calling it a bug.',
          hint: 'In exploratory testing, each observation shapes the next test. Which option builds on what you saw?',
        },
        {
          q: 'Halfway through a 90-minute session on the checkout, you notice that the login page shows a technical error with a stack trace. It is outside your charter. What should you do?',
          options: [
            'Switch to exploring the login page for the rest of the session',
            'Ignore it: it is not in your charter',
            'Report or note the problem, add "explore login error handling" as an idea for a future charter, and return to the checkout',
            'End the session immediately',
          ],
          answer: 2,
          why: 'The issue must not be lost (a stack trace can leak internal details), but the session has a mission. Recording it and proposing a new charter keeps both the bug and the session coverage under control.',
          hint: 'Two things matter: the problem must not be forgotten, and the session must keep its focus.',
        },
        {
          q: 'Which of these "interruption" ideas are worth trying on a payment page? (select all that apply)',
          options: [
            'Double-click the "Pay" button',
            'Press the browser\'s Back button right after paying',
            'Turn off the network in the middle of the payment',
            'Refresh the order confirmation page',
            'Only pay once with the standard test card, because that is the main flow',
          ],
          answer: [0, 1, 2, 3],
          why: 'Double charges, duplicate orders and lost payments typically hide behind interruptions like these. Paying once with the standard card is the happy path: useful, but it is not an interruption and rarely finds anything new.',
          hint: 'Which options interrupt or repeat the normal flow?',
        },
        {
          q: 'You test a "name" field with an empty value, 1 character, a normal name and 10,000 characters. Which heuristic are you using?',
          options: ['Goldilocks', 'CRUD', 'Follow the data', 'Tests wear out'],
          answer: 0,
          why: 'Goldilocks: too small, just right and too big. It is a quick way to probe limits even when nobody told you what the limits are.',
          hint: 'Think of a fairy tale with porridge that is too hot, too cold and just right.',
        },
        {
          q: 'Which statements about exploratory testing are true? (select all that apply)',
          options: [
            'Test design and execution happen at the same time, guided by what you learn',
            'Session notes and a debrief make the work visible and reviewable',
            'It is the same as random, unplanned clicking',
            'It needs complete, detailed specifications to work',
            'It works well alongside scripted and automated tests',
          ],
          answer: [0, 1, 4],
          why: 'Exploratory testing is structured (charters, time boxes, notes, debriefs) and shines exactly where specifications are thin. It complements scripted and automated tests rather than replacing them.',
          hint: 'Two statements describe what exploratory testing is often mistaken for.',
        },
        {
          q: 'A session sheet reads: "90 minutes. Setup 20%, bug investigation and reporting 60%, test design and execution 20%. 7 bugs." What should the test lead take from this at the debrief?',
          options: [
            'A perfect session: seven bugs found',
            'The tester was slow',
            'Little of the charter was actually covered, because most of the time went into investigating bugs. The area looks unstable, so plan follow-up sessions or push back the build',
            'Session sheets are not useful for decisions',
          ],
          answer: 2,
          why: 'Only about 18 minutes went into exploring, so most of the charter is still untested even though seven bugs were found. That is valuable information: the feature may not be ready for testing, and more sessions are needed before anyone calls it covered.',
          hint: 'Compare how much time went into actually exploring with the total.',
        },
      ],
    }),
    quiz({
      id: 'test-management', title: 'Test Planning, Risk and Reporting', difficulty: 'hard', concept: 'management',
      blurb: 'Plans, risk-based testing, estimates, traceability, metrics and reports.',
      instructions: `# Test Planning, Risk and Reporting

Senior testers do not just run tests: they decide **what** to test, **how much**, **when to stop**, and they explain
the state of quality to people who will make a go/no-go decision.

## The test plan

A **test strategy** is the general approach of an organisation or programme. A **test plan** applies it to one
project or release. A typical plan covers:

- **Scope**: what is in scope and, just as important, what is **out** of scope.
- **Approach**: test levels, test types, techniques, automation.
- **Resources and roles**, **environments**, **schedule**.
- **Risks** and how they are handled.
- **Entry criteria** (when can testing start?) and **exit criteria** (when are we done?).
- **Deliverables**: reports, test cases, defect reports.

## Risk-based testing

You never have time to test everything equally, so test where failure would hurt most.
**Risk level = likelihood x impact.**

| Feature | Likelihood (1 to 5) | Impact (1 to 5) | Risk score |
|---|---|---|---|
| Payment | 4 | 5 | 20 |
| Search filters | 3 | 2 | 6 |
| Profile avatar | 2 | 1 | 2 |

Highest risks are tested **first** and **deepest**. Two kinds of risk appear in plans:

- **Product risks**: the product might not be good enough (wrong tax calculation, slow pages, security holes).
- **Project risks**: the project itself might go wrong (late environments, people leaving, budget cuts).

## Entry and exit criteria

- Entry examples: the build passed the smoke test, the environment and test data are ready.
- Exit examples: all high-priority tests executed, at least 95% pass rate, no open critical defects.

If exit criteria are not met, testers do not quietly "make them pass": they report the gap and the risk, and
stakeholders decide (fix first, or accept the risk explicitly).

## Estimation

- **Ratio / historical**: "testing took about 40% of development effort on similar projects".
- **Expert-based**: Wideband Delphi or Planning Poker, where several experts estimate and discuss differences.
- **Three-point estimation**: optimistic **a**, most likely **m**, pessimistic **b**:
  \`E = (a + 4m + b) / 6\`. Example: a = 2, m = 5, b = 14 days gives (2 + 20 + 14) / 6 = 6 days.

## Traceability matrix

A **requirements traceability matrix (RTM)** links requirements to test cases, results and defects:

\`\`\`text
Requirement   Test cases     Last result   Open defects
REQ-01        TC-01, TC-02   Pass          -
REQ-02        TC-03          Fail          BUG-17
REQ-03        (none)         -             -
\`\`\`

It shows **coverage gaps** (REQ-03 has no test!) and supports **impact analysis** (if REQ-02 changes, which tests must change?).

## Metrics and reports

- **Execution progress** = executed / planned tests. **Pass rate** = passed / executed tests.
- **Defect density** = defects per unit of size (per module, per 1,000 lines of code).
- **Defect detection percentage (DDP)** = defects found before release / (found before + found after release).
- Open defects by severity, defect trends over time.

Metrics support decisions; they never replace judgement, and they can be gamed.
A **test progress report** is written during testing (progress, blockers, new risks, next steps). A **test
completion (summary) report** is written at the end: what was and was not tested, results against exit criteria,
open defects and remaining risks, lessons learned, and information to support the release decision.

## Your task

Plan, estimate and report like a test lead.`,
      hints: ['Risk = likelihood x impact. Exit criteria are a contract: check every line.'],
      questions: [
        {
          q: 'Using risk-based testing, which feature should be tested first and most deeply?',
          code: `Feature               Likelihood (1-5)   Impact (1-5)
Password reset        2                  5
Monthly invoice PDF   4                  4
Dark mode toggle      5                  1
Newsletter signup     2                  2`,
          codeLang: 'text',
          options: ['Password reset', 'Monthly invoice PDF', 'Dark mode toggle', 'Newsletter signup'],
          answer: 1,
          why: 'Risk = likelihood x impact: password reset 10, invoice PDF 16, dark mode 5, newsletter 4. The invoice PDF is both likely to fail and costly when it does. Dark mode is the most likely to break, but hardly anyone is harmed if it does.',
          hint: 'Multiply the two numbers for every feature.',
        },
        {
          q: 'Which of these are **product** risks? (select all that apply)',
          options: [
            'Tax may be calculated wrongly for some countries',
            'Search may become too slow under Black Friday traffic',
            'The test environment will be delivered two weeks late',
            'The only performance tester is leaving the company next month',
            'Screen reader users may not be able to complete the checkout form',
          ],
          answer: [0, 1, 4],
          why: 'Product risks are about the quality of the product itself: correctness, performance, accessibility. A late environment and a leaving colleague threaten the project (schedule and people), so they are project risks, handled by managing the project rather than by testing the product.',
          hint: 'Is the risk about what the software does, or about how the work is organised?',
        },
        {
          q: 'Three-point estimation: optimistic 4 days, most likely 6 days, pessimistic 14 days. What is the estimate E = (a + 4m + b) / 6?',
          options: ['6 days', '7 days', '8 days', '24 days'],
          answer: 1,
          why: '(4 + 4 x 6 + 14) / 6 = (4 + 24 + 14) / 6 = 42 / 6 = 7 days. The formula weights the most likely value heavily, but the long pessimistic tail still pulls the estimate above 6. A simple average of the three would give 8.',
          hint: 'Multiply the most likely value by four before adding.',
        },
        {
          q: 'Exit criteria: all high-priority tests executed, pass rate at least 95%, no open critical defects. Status today: 100% of high-priority tests executed, 97% pass rate, 1 open critical defect in refunds. What is the correct conclusion?',
          options: [
            'Testing is complete: two of three criteria are met',
            'Testing is complete: the pass rate is above 95%',
            'The exit criteria are not met. Report the open critical defect and its risk so the stakeholders can decide: fix it first, or explicitly accept the risk',
            'Re-run every test from scratch until the defect disappears',
          ],
          answer: 2,
          why: 'Every exit criterion must be met, and one is not. The tester\'s job is to report this clearly with its business impact (refunds may fail). Whether to delay the release or accept the risk is a stakeholder decision, made with full information.',
          hint: 'Exit criteria are not a majority vote.',
        },
        {
          q: 'What does this traceability matrix tell you? (select all that apply)',
          code: `Requirement                          Test cases     Last result   Open defects
REQ-01 Login with email              TC-01, TC-02   Pass          -
REQ-02 Password reset by e-mail      TC-03          Fail          BUG-17
REQ-03 Lock account after 5 failures (none)         -             -
REQ-04 "Remember me" checkbox        TC-04          Not run       -`,
          codeLang: 'text',
          options: [
            'REQ-03 has no test coverage at all',
            'REQ-02 does not work correctly yet (BUG-17 is open)',
            'REQ-04 has a test, but its status is unknown because it has not been run',
            'All requirements are covered and tested',
            'REQ-01 is now guaranteed to be bug-free',
          ],
          answer: [0, 1, 2],
          why: 'The RTM makes gaps visible at a glance: a requirement with no tests, one failing because of a known bug, and one whose test has not run yet. A passing test never guarantees the absence of defects, so REQ-01 is "tested and passing", not "bug-free".',
          hint: 'Read each row and ask: is it covered, was it run, did it pass?',
        },
        {
          q: 'Testing found 90 defects before release. Users reported 10 more in the first three months after release. What is the defect detection percentage (DDP)?',
          options: ['10%', '90%', '9%', '100%'],
          answer: 1,
          why: 'DDP = found by testing / all known defects = 90 / (90 + 10) = 90%. It measures how effective testing was at catching defects before users did; the 10 escaped defects are also called defect leakage.',
          hint: 'Divide what testing found by the total found before and after release.',
        },
        {
          q: 'Which of these belong in a test completion report for stakeholders? (select all that apply)',
          options: [
            'What was tested and what was not tested, with reasons',
            'Results against the exit criteria, open defects and remaining risks',
            'Information that supports the go/no-go decision',
            'The raw log of every click made during testing',
            'A ranking of the developers who caused the most bugs',
          ],
          answer: [0, 1, 2],
          why: 'Stakeholders need a clear picture of coverage, quality and residual risk to make a release decision. Raw logs belong in the test management tool, and blaming individuals destroys trust and teaches nothing about the product.',
          hint: 'Think about what a manager needs to decide whether to release.',
        },
        {
          q: 'Which is a typical **entry** criterion for starting system test execution?',
          options: [
            'The build passed the smoke test and the test environment is ready',
            'There are no open defects of any severity',
            'The customer has signed off user acceptance testing',
            'All test cases have passed',
          ],
          answer: 0,
          why: 'Entry criteria check that it makes sense to start: a stable build and a working environment. "All tests passed" and "no open defects" describe the end of testing (exit), and UAT sign-off happens after system testing.',
          hint: 'Entry criteria are about being ready to start, not about being finished.',
        },
      ],
    }),
    quiz({
      id: 'mock-exam', title: 'Mock Exam: ISTQB Foundation Style', difficulty: 'hard', concept: 'exam',
      blurb: 'Eight certification-style questions mixing everything in this track.',
      instructions: `# Mock Exam: ISTQB Foundation Style

The **ISTQB Certified Tester Foundation Level (CTFL)** is the most widely recognised testing certificate. Many job
adverts ask for it, and its vocabulary is used in interviews all over the world.

## How the real exam works

- 40 multiple-choice questions, 60 minutes (more if you take it in a second language).
- You pass with 26 correct answers (65%).
- Most questions have one correct answer; some say "select TWO".
- Questions are often short scenarios, just like the ones in this track.

## Exam tips

1. **Read the last line first**: what exactly is being asked? "Which is NOT..." questions catch many people.
2. **Look for absolute words** such as *always*, *never*, *all*, *proves*. In testing, statements with them are usually wrong.
3. **Eliminate** the clearly wrong options, then compare the remaining ones carefully.
4. **Use ISTQB definitions**, not your company's habits: the exam follows the syllabus vocabulary.
5. Do not get stuck: mark difficult questions and come back.

## Your task

This mock exam mixes topics from the whole track: principles, static testing, test levels, test design techniques,
change-related testing, risk and experience-based testing. Treat it like the real thing: answer everything, then
read every explanation, including for the questions you got right.`,
      hints: ['Go back to the lesson for any topic you are unsure about: every question is covered in an earlier exercise.'],
      questions: [
        {
          q: 'Which is a key benefit of static testing, such as reviewing requirements, compared with dynamic testing?',
          options: [
            'Defects can be found before any code is executed, when they are usually cheaper to fix',
            'It finds performance problems under heavy load',
            'It makes dynamic testing unnecessary',
            'It can only be performed by tools',
          ],
          answer: 0,
          why: 'Static testing examines work products without executing them, so it can find defects in requirements and designs before they are built into the code. It complements dynamic testing but cannot replace it, and it is done by people (reviews) as well as by tools (static analysis).',
          hint: 'What can you examine before any software runs?',
        },
        {
          q: 'An online shop is tested together with an external tax-calculation service run by another company, focusing on the data exchanged between them. Which test level is this?',
          options: ['Component testing', 'Component integration testing', 'System integration testing', 'Acceptance testing'],
          answer: 2,
          why: 'The focus is the interface between your system and another, external system: system integration testing. Component integration testing would look at interfaces between components inside your own system.',
          hint: 'Is the interface inside one system, or between two different systems?',
        },
        {
          q: 'A discount applies to orders of 5 to 9 items (whole numbers). Using 2-value boundary value analysis, which set contains **all** the boundary test values?',
          options: ['4, 5, 9, 10', '5, 9', '4, 5, 6, 8, 9, 10', '0, 5, 9, 10'],
          answer: 0,
          why: 'The boundaries are 5 and 9; 2-value BVA adds the nearest neighbour in each adjacent partition, 4 and 10. "5, 9" misses the invalid neighbours, "4, 5, 6, 8, 9, 10" is 3-value BVA, and 0 is not next to any boundary.',
          hint: 'Two boundaries, and for each one the closest value on the other side.',
        },
        {
          q: 'Ticket prices by age (whole numbers): ages 0 to 12 travel free, 13 to 64 pay full price, 65 and over pay half price. Negative ages are invalid. How many equivalence partitions are there?',
          options: ['3', '4', '5', '6'],
          answer: 1,
          why: 'Negative ages (invalid), 0 to 12, 13 to 64, and 65 and over: four partitions, each treated differently by the system. There is no upper invalid partition because no maximum age is given.',
          hint: 'Draw the number line, including the part below zero.',
        },
        {
          q: 'A document workflow allows: Draft --submit--> In review; In review --approve--> Published; In review --reject--> Draft. Which test checks an **invalid** transition?',
          options: [
            'Submit a Draft document',
            'Approve a document that is still in Draft',
            'Reject a document that is In review',
            'Approve a document that is In review',
          ],
          answer: 1,
          why: 'Approve is only defined for documents In review. Approving a Draft would skip the review entirely, so a good test checks that the system refuses it. The other three are all valid transitions in the model.',
          hint: 'For each option, check whether the event is defined for that starting state.',
        },
        {
          q: 'A defect fix has been delivered in a new build. Which **TWO** activities should follow? (select two)',
          options: [
            'Confirmation testing (retesting) of the fixed defect',
            'Regression testing of areas that could be affected by the change',
            'Re-estimating the whole test project from scratch',
            'Closing the defect without testing, because the developer marked it fixed',
            'Repeating the requirements review',
          ],
          answer: [0, 1],
          why: 'After a fix you confirm that the defect is really gone (confirmation testing) and check that the change did not break anything else (regression testing). Closing without retesting skips verification, and the other activities are not triggered by a single fix.',
          hint: 'One activity looks at the fix itself, the other at its side effects.',
        },
        {
          q: 'Which of the following is a **project** risk?',
          options: [
            'The test environment will not be available until two weeks before the release',
            'The system may calculate interest incorrectly',
            'Response times may exceed 3 seconds under peak load',
            'Users with screen readers may not be able to submit the form',
          ],
          answer: 0,
          why: 'A late environment threatens the project\'s schedule and ability to test: a project risk. The other three describe possible weaknesses of the product itself (functional correctness, performance, accessibility), so they are product risks.',
          hint: 'Which option is about the work, not about the software\'s behaviour?',
        },
        {
          q: 'Specifications for a new feature are incomplete and there is very little time before the demo. Which test approach is most appropriate?',
          options: [
            'Exploratory testing',
            'Decision table testing',
            'Writing a full set of detailed test cases first',
            'Waiting until the specifications are complete',
          ],
          answer: 0,
          why: 'Exploratory testing, an experience-based technique, works well when specifications are thin and time is short, because test design happens while you learn the product. Specification-based techniques like decision tables need clear rules to derive tests from.',
          hint: 'Which approach does not need detailed specifications to begin?',
        },
      ],
    }),
  ],
};
