'use strict';
const { quiz } = require('../quiz');

// "Reading Specs Like a QA": how to read the documents a QA engineer works from
// (BRD, FSD, user stories, wireframes, API contracts, data dictionaries, matrices,
// sequence diagrams, incident reports, compliance and security standards, batch
// schedules), rewrite them as plain sentences and turn them into test cases.
// The running example is a fictional retail bank. All names, accounts and numbers are invented.

// ---------------------------------------------------------------- datasets
const LEDGER_SQL = `
CREATE TABLE ledger_entries (
  entry_id   integer PRIMARY KEY,
  txn_id     text NOT NULL,
  account_id text NOT NULL,
  side       char(1) NOT NULL CHECK (side IN ('D', 'C')),
  amount     numeric(18,2) NOT NULL CHECK (amount > 0),
  currency   char(3) NOT NULL,
  posted_at  timestamp NOT NULL
);
INSERT INTO ledger_entries VALUES
  (1,  'TX-1001', 'ACC-1001',   'D',   42.50, 'EUR', '2026-11-02 09:14:00'),
  (2,  'TX-1001', 'MERCH-77',   'C',   42.50, 'EUR', '2026-11-02 09:14:00'),
  (3,  'TX-1002', 'EMP-900',    'D', 2500.00, 'EUR', '2026-11-02 10:00:00'),
  (4,  'TX-1002', 'ACC-1002',   'C', 2500.00, 'EUR', '2026-11-02 10:00:00'),
  (5,  'TX-1003', 'ACC-1003',   'D', 1005.00, 'EUR', '2026-11-02 11:30:00'),
  (6,  'TX-1003', 'NOSTRO-EUR', 'C', 1000.00, 'EUR', '2026-11-02 11:30:00'),
  (7,  'TX-1003', 'FEE-INCOME', 'C',    5.00, 'EUR', '2026-11-02 11:30:00'),
  (8,  'TX-1004', 'ACC-1004',   'D',  100.00, 'EUR', '2026-11-02 12:05:00'),
  (9,  'TX-1004', 'ACC-1005',   'C',   99.99, 'EUR', '2026-11-02 12:05:00'),
  (10, 'TX-1005', 'INT-EXP',    'D',    0.10, 'EUR', '2026-11-02 23:00:00'),
  (11, 'TX-1005', 'INT-EXP',    'D',    0.20, 'EUR', '2026-11-02 23:00:00'),
  (12, 'TX-1005', 'ACC-1001',   'C',    0.30, 'EUR', '2026-11-02 23:00:00'),
  (13, 'TX-1006', 'ACC-1002',   'D',  200.00, 'EUR', '2026-11-03 08:40:00'),
  (14, 'TX-1006', 'ATM-CASH',   'C',  200.00, 'EUR', '2026-11-03 08:40:00'),
  (15, 'TX-1007', 'ACC-1006',   'D', 2010.00, 'EUR', '2026-11-03 09:10:00'),
  (16, 'TX-1007', 'NOSTRO-EUR', 'C', 2000.00, 'EUR', '2026-11-03 09:10:00'),
  (17, 'TX-1008', 'ATM-CASH',   'D',   60.00, 'EUR', '2026-11-03 09:45:00'),
  (18, 'TX-1008', 'ACC-1004',   'C',   60.00, 'EUR', '2026-11-03 09:45:00'),
  (19, 'TX-1009', 'ACC-1005',   'D',   25.00, 'EUR', '2026-11-03 13:20:00'),
  (20, 'TX-1009', 'ACC-1001',   'C',   25.00, 'EUR', '2026-11-03 13:20:00'),
  (21, 'TX-1009', 'ACC-1001',   'C',   25.00, 'EUR', '2026-11-03 13:20:01'),
  (22, 'TX-1010', 'ACC-1003',   'D',  300.00, 'EUR', '2026-11-03 15:00:00'),
  (23, 'TX-1010', 'FX-POS-USD', 'C',  298.50, 'EUR', '2026-11-03 15:00:00'),
  (24, 'TX-1010', 'FX-SPREAD',  'C',    1.50, 'EUR', '2026-11-03 15:00:00'),
  (25, 'TX-1011', 'ACC-1006',   'D',  512.34, 'EUR', '2026-11-03 16:30:00'),
  (26, 'TX-1011', 'LOAN-77',    'C',  400.00, 'EUR', '2026-11-03 16:30:00'),
  (27, 'TX-1011', 'INT-INCOME', 'C',  112.43, 'EUR', '2026-11-03 16:30:00');
`;

const ACCRUAL_SQL = `
CREATE TABLE savings_accounts (
  id              text PRIMARY KEY,
  customer        text NOT NULL,
  status          text NOT NULL CHECK (status IN ('active', 'closed')),
  closing_balance numeric(18,2) NOT NULL,
  annual_rate     numeric(6,4) NOT NULL
);
CREATE TABLE interest_accruals (
  id            integer PRIMARY KEY,
  account_id    text NOT NULL,
  business_date date NOT NULL,
  amount        numeric(18,2) NOT NULL,
  job_run_id    text NOT NULL
);
INSERT INTO savings_accounts VALUES
  ('SA-01', 'Lena Fischer',   'active',  10000.00, 0.0200),
  ('SA-02', 'Omar Haddad',    'active',  25000.00, 0.0150),
  ('SA-03', 'Mei Tanaka',     'active',   7300.00, 0.0250),
  ('SA-04', 'Jonas Berg',     'active',   1234.56, 0.0100),
  ('SA-05', 'Priya Raman',    'closed',   5000.00, 0.0200),
  ('SA-06', 'Carlos Mendes',  'active',  50000.00, 0.0300),
  ('SA-07', 'Ada Novak',      'active',      0.00, 0.0200),
  ('SA-08', 'Tom Okafor',     'active',  18250.00, 0.0200),
  ('SA-09', 'Sara Lindqvist', 'active', 100000.00, 0.0350);
INSERT INTO interest_accruals VALUES
  (1,  'SA-01', '2026-11-29', 0.55, 'EOD-1129-1'),
  (2,  'SA-06', '2026-11-29', 4.11, 'EOD-1129-1'),
  (3,  'SA-02', '2026-11-29', 1.03, 'EOD-1129-1'),
  (4,  'SA-01', '2026-11-30', 0.55, 'EOD-1130-1'),
  (5,  'SA-02', '2026-11-30', 1.03, 'EOD-1130-1'),
  (6,  'SA-02', '2026-11-30', 1.03, 'EOD-1130-2'),
  (7,  'SA-03', '2026-11-30', 0.51, 'EOD-1130-1'),
  (8,  'SA-04', '2026-11-30', 0.03, 'EOD-1130-1'),
  (9,  'SA-05', '2026-11-30', 0.27, 'EOD-1130-1'),
  (10, 'SA-08', '2026-11-30', 1.00, 'EOD-1130-1'),
  (11, 'SA-09', '2026-11-30', 9.58, 'EOD-1130-1');
`;

const AML_MONGO = {
  transactions: [
    { _id: 'T-01', customerId: 'C-01', type: 'cash_deposit', amount: 12000, currency: 'EUR', counterpartyCountry: 'DE', status: 'completed', bookedAt: '2026-11-20T09:12:00Z' },
    { _id: 'T-02', customerId: 'C-02', type: 'transfer_out', amount: 10000, currency: 'EUR', counterpartyCountry: 'FR', status: 'completed', bookedAt: '2026-11-20T10:05:00Z' },
    { _id: 'T-03', customerId: 'C-03', type: 'transfer_out', amount: 9999.99, currency: 'EUR', counterpartyCountry: 'DE', status: 'completed', bookedAt: '2026-11-20T11:40:00Z' },
    { _id: 'T-04', customerId: 'C-04', type: 'transfer_out', amount: 250, currency: 'EUR', counterpartyCountry: 'IR', status: 'completed', bookedAt: '2026-11-21T08:30:00Z' },
    { _id: 'T-05', customerId: 'C-05', type: 'transfer_out', amount: 15000, currency: 'EUR', counterpartyCountry: 'KP', status: 'completed', bookedAt: '2026-11-21T09:00:00Z' },
    { _id: 'T-06', customerId: 'C-06', type: 'transfer_out', amount: 50000, currency: 'EUR', counterpartyCountry: 'MM', status: 'failed', bookedAt: '2026-11-21T12:15:00Z' },
    { _id: 'T-07', customerId: 'C-01', type: 'card_payment', amount: 11500, currency: 'EUR', counterpartyCountry: 'DE', status: 'pending', bookedAt: '2026-11-22T14:00:00Z' },
    { _id: 'T-08', customerId: 'C-07', type: 'transfer_in', amount: 20000, currency: 'EUR', counterpartyCountry: 'IR', status: 'completed', bookedAt: '2026-11-22T15:30:00Z' },
    { _id: 'T-09', customerId: 'C-08', type: 'transfer_out', amount: 400, currency: 'EUR', counterpartyCountry: 'MM', status: 'completed', bookedAt: '2026-11-23T07:45:00Z' },
    { _id: 'T-10', customerId: 'C-09', type: 'cash_deposit', amount: 9500, currency: 'EUR', counterpartyCountry: 'DE', status: 'completed', bookedAt: '2026-11-23T10:10:00Z' },
    { _id: 'T-11', customerId: 'C-10', type: 'transfer_out', amount: 10000.01, currency: 'EUR', counterpartyCountry: 'GB', status: 'completed', bookedAt: '2026-11-24T09:00:00Z' },
    { _id: 'T-12', customerId: 'C-02', type: 'transfer_out', amount: 3000, currency: 'EUR', counterpartyCountry: 'IR', status: 'completed', bookedAt: '2026-11-24T11:20:00Z' },
  ],
  alerts: [
    { _id: 'AL-1', txnId: 'T-01', rule: 'AML-R03', status: 'open', createdAt: '2026-11-20T09:12:05Z' },
    { _id: 'AL-2', txnId: 'T-04', rule: 'AML-R05', status: 'open', createdAt: '2026-11-21T08:30:04Z' },
    { _id: 'AL-3', txnId: 'T-05', rule: 'AML-R03', status: 'open', createdAt: '2026-11-21T09:00:03Z' },
    { _id: 'AL-4', txnId: 'T-10', rule: 'AML-R03', status: 'closed', createdAt: '2026-11-23T10:10:06Z' },
    { _id: 'AL-5', txnId: 'T-11', rule: 'AML-R03', status: 'open', createdAt: '2026-11-24T09:00:02Z' },
    { _id: 'AL-6', txnId: 'T-12', rule: 'AML-R03', status: 'open', createdAt: '2026-11-24T11:20:05Z' },
  ],
};

module.exports = {
  id: 'reading-specs',
  title: 'Reading Specs Like a QA',
  logo: 'icon:file-text',
  color: '#7C3AED',
  langs: ['quiz', 'javascript', 'python', 'sql', 'mongodb'],
  blurb: 'Read BRDs, user stories, API contracts, fee matrices, compliance rules and incident reports, rewrite them in plain sentences, and turn them into test cases.',
  about: `A QA engineer spends more time **reading** than clicking. Before a single test runs, someone has to read the
business requirements, the functional spec, the user stories, the wireframes, the API contract, the data dictionary,
the fee matrix, the compliance policy and last month's incident report, and turn all of it into precise test cases.
The testers who are best at that reading find the expensive bugs **before** they are built.

This track teaches one repeatable method and applies it to every document type you will meet. The running example
is a fictional retail bank, because banks have the richest set of documents and the least tolerance for mistakes,
but the method works for any product. In every exercise you will:

1. **Read** a realistic excerpt and find the testable parts: actors, *must* and *shall*, numbers, conditions and outcomes.
2. **Interpret** it: rewrite each rule as a plain sentence ("When ..., the system must ...") and list what is ambiguous or missing.
3. **Test** it: derive positive, negative and boundary test cases, and the question you would ask the analyst.

**Beginner** covers the reading method itself, business requirements (BRD) versus functional specifications (FSD),
user stories with Given/When/Then acceptance criteria, wireframes and UI annotations (validation, error messages,
accessibility), and the test data rules every bank enforces (synthetic and masked data, test card numbers, no real PII).

**Intermediate** moves to the technical documents: OpenAPI contracts (required fields, enums, status codes,
Idempotency-Key), data dictionaries with a **SQL** check that every ledger transaction balances to the cent, a fee matrix
you implement in **JavaScript or Python** with banker's rounding and limits, limits and FX spreads, sequence diagrams
(timeouts, retries, Kafka and MQ), and incident reports turned into regression tests.

**Advanced** covers the documents that carry regulatory risk: AML and KYC rules with a **MongoDB** check for transactions
that should have raised an alert, security standards (OWASP, PCI-DSS, sessions, RBAC), an end-of-day batch schedule with
a **SQL** check of accrued interest, and a capstone where you review a small spec pack, its traceability matrix and its test cases.

Every quiz answer is explained once you get it right. Read the explanations: they are part of the lesson.`,
  concepts: [
    { id: 'method', title: 'The reading method', blurb: 'Actors, shall and must, numbers, conditions, outcomes, plain sentences and questions.' },
    { id: 'requirements', title: 'BRD and FSD', blurb: 'Business requirements versus functional specifications, and tracing one to the other.' },
    { id: 'stories', title: 'User stories', blurb: 'Stories, acceptance criteria and Given/When/Then.' },
    { id: 'ui', title: 'Wireframes and UI specs', blurb: 'Field annotations, error messages, states and accessibility notes.' },
    { id: 'test-data', title: 'Test data rules', blurb: 'Synthetic and masked data, test card numbers, no real PII.' },
    { id: 'api', title: 'API contracts', blurb: 'OpenAPI: required fields, enums, patterns, status codes, idempotency.' },
    { id: 'data', title: 'Data dictionaries', blurb: 'Columns, types and invariants such as debits equal credits.' },
    { id: 'matrices', title: 'Fee, limit and FX matrices', blurb: 'Bands, caps, banker\'s rounding, limits, spreads and interest tiers.' },
    { id: 'architecture', title: 'Sequence diagrams', blurb: 'Failure points, timeouts, retries and asynchronous queues.' },
    { id: 'incidents', title: 'Incident reports', blurb: 'Turning production incidents and defect logs into regression tests.' },
    { id: 'compliance', title: 'Compliance rules', blurb: 'AML, KYC, GDPR and regulatory reporting.' },
    { id: 'security', title: 'Security standards', blurb: 'OWASP, PCI-DSS, sessions, RBAC and injection.' },
    { id: 'batch', title: 'Batch schedules', blurb: 'End-of-day jobs, business dates, interest accrual and reruns.' },
    { id: 'capstone', title: 'Spec pack review', blurb: 'Traceability matrix, coverage gaps and test case review.' },
  ],
  exercises: [
    // ============================================================ Beginner
    quiz({
      id: 'reading-method',
      title: 'The QA Reading Method',
      difficulty: 'easy',
      concept: 'method',
      blurb: 'Find the testable parts of a requirement, rewrite it as a plain sentence and derive tests from it.',
      instructions: `# The QA Reading Method

Most expensive bugs are not born in the code. They are born in a sentence that two people read differently.
A developer reads "up to 1,000.00" as "less than 1,000.00", a tester reads it as "1,000.00 or less", and nobody
notices until a customer's withdrawal of exactly 1,000.00 is refused. Reading carefully is the cheapest testing there is.

## Five things to look for

Read every requirement once quickly, then a second time slowly with a pencil. Mark these five things:

| Mark | What it is | Words that give it away |
|---|---|---|
| **Actors** | Who acts or is affected | customer, teller, the system, the ATM, the payment gateway |
| **Strength** | Is the rule mandatory? | *shall*, *must* (mandatory); *should* (recommended, so ask); *may* (optional) |
| **Numbers** | Amounts, limits, counts, times, rates | 1,000.00, 3 attempts, 5 minutes, 0.25%, 16:00 CET |
| **Conditions** | When the rule applies | if, when, only, unless, except, at least, up to, between, more than |
| **Outcomes** | What must happen | accept, reject, show message X, send, reverse, log, notify |

## Rewrite each rule as a plain sentence

Specs are often written in long, formal sentences. Rewrite each rule in this shape:

> When *condition*, the system must *outcome*.

One rule, one sentence. If you cannot write the sentence, you have found an ambiguity, and that is a result too.

## Write down what is unclear

Look for these warning signs:

- **Vague words**: fast, user-friendly, appropriate, promptly, large, etc.
- **Unclear boundaries**: does "up to 1,000.00" include 1,000.00? Does "between 18 and 65" include 65?
- **Missing negative path**: the spec says what happens when it works, but not when it fails.
- **Missing units**: minutes or seconds? Which currency? Which time zone is "today"?
- **Contradictions** with another document.

For each one, write the **question for the analyst**. A good question is specific and easy to answer, and it
often contains an example: "Is a withdrawal of exactly 1,000.00 allowed when nothing was withdrawn today?"

## Turn each sentence into tests

Every plain sentence gives at least three kinds of test:

- **Positive**: the condition is true, check the outcome happens.
- **Negative**: the condition is false, check the outcome does *not* happen (and what happens instead).
- **Boundary**: values exactly on and just past every number in the rule.

## Worked example

Here is a rule from a functional spec for ATMs:

\`\`\`text
FR-ATM-07  The ATM shall dispense cash only if the requested amount is a multiple
of 20.00 and the total withdrawn on the card on the same day, including this request,
does not exceed the daily limit of 1,000.00. If the dispense fails after the account
has been debited, the system must reverse the debit within 5 minutes.
\`\`\`

**Marked up**: actors are the ATM, the card holder and "the system". Strength is *shall* and *must*: mandatory.
Numbers are 20.00, 1,000.00 and 5 minutes. Conditions: multiple of 20.00, same day, does not exceed. Outcomes:
dispense, reverse the debit.

**Plain sentences**

1. When the amount is a multiple of 20.00 and today's total including this request is 1,000.00 or less, the ATM must dispense the cash.
2. When the amount is not a multiple of 20.00, the ATM must not dispense it.
3. When today's total including this request would be more than 1,000.00, the ATM must not dispense it.
4. When the dispense fails after the debit, the system must reverse the debit within 5 minutes.

**Questions for the analyst**

- "Same day" in which time zone: the card holder's, the ATM's or the bank's?
- Which message does the ATM show in cases 2 and 3?
- What happens on a *partial* dispense (the ATM gives 60.00 of 100.00)?

**Test ideas**

| Type | Test | Expected |
|---|---|---|
| Positive | Nothing withdrawn today, request 100.00 | Cash dispensed |
| Negative | Request 110.00 | Refused, account not debited |
| Boundary | 980.00 withdrawn today, request 20.00 | Dispensed (total is exactly 1,000.00) |
| Boundary | 980.00 withdrawn today, request 40.00 | Refused (total would be 1,020.00) |
| Failure | Jam the dispenser after the debit | Reversal on the account within 5 minutes |

## Your task

Answer the questions on the right. Each one shows a new excerpt: mark it up in your head, rewrite it, then choose.`,
      hints: [
        'Rewrite the rule as "When ..., the system must ..." before you look at the options.',
        'For boundary questions, test the value exactly on the limit and the smallest step past it.',
      ],
      questions: [
        {
          q: 'Which plain-language reading of this rule is correct?',
          docTitle: 'Card Services FSD, section 4.2',
          doc: `**FR-CARD-04** The system must decline a card payment when the card is blocked, unless the transaction is a refund to that card.`,
          options: [
            'When a card is blocked, the system must decline every transaction on it, refunds included.',
            'When a card is blocked, the system must decline payments made with it, but must still accept refunds to it.',
            'When a card is blocked, the system may decline payments made with it.',
            'When a card is not blocked, the system must decline refunds to it.',
          ],
          answer: 1,
          why: '"Must decline ... unless the transaction is a refund" gives one mandatory rule with one exception: payments are declined, refunds still go through. That leads to two tests: a payment with a blocked card is declined, a refund to a blocked card is accepted.',
          hint: 'Find the word that introduces the exception, and check what the exception applies to.',
        },
        {
          q: 'You mark up this rule with the five-mark method. Which notes are correct? (select all that apply)',
          docTitle: 'Payments FSD, section 7.1',
          doc: `**FR-TRF-09** When a retail customer submits a domestic transfer above 10,000.00 EUR, the system shall hold the transfer for manual approval and notify the customer by e-mail.`,
          options: [
            'Actor: retail customer',
            'Strength: "shall", so the rule is mandatory',
            'Number: 10,000.00 EUR',
            'Outcome: hold the transfer for manual approval and send an e-mail',
            'Condition: the transfer is international',
            'Number: the approval must happen within 2 business days',
          ],
          answer: [0, 1, 2, 3],
          why: 'The rule names the actor (retail customer), is mandatory ("shall"), has one number (10,000.00 EUR) and two outcomes (hold and notify). It is about **domestic** transfers, and it says nothing about how fast approval happens: a missing time limit is something to ask about, not something to write in your notes as if the spec said it.',
          hint: 'Only note what the text actually says. Anything else belongs in your list of questions.',
        },
        {
          q: 'What is the best question to send the analyst about this requirement?',
          docTitle: 'Online Banking BRD, section 3',
          doc: `**BR-17** Downloading an account statement must be fast.`,
          options: [
            '"Can the developers make it as fast as possible?"',
            '"Is fast important?"',
            '"What is the maximum acceptable time from tapping Download to the file being saved, for a statement of how many transactions, and on what connection?"',
            '"Should the statement be a PDF?"',
          ],
          answer: 2,
          why: '"Fast" cannot be tested until it is a number. A good question asks for the number and for the conditions it is measured under (statement size, network), so the answer turns directly into a performance test with a pass or fail result.',
          hint: 'A good question gets an answer that you can turn into a pass or fail check.',
        },
        {
          q: 'The analyst confirmed that "up to" includes 5,000.00. Using 2-value boundary value analysis, which amounts test the **upper** limit? (select all that apply)',
          docTitle: 'Mobile App FSD, section 5.3',
          doc: `**FR-MOB-22** A single transfer of up to 5,000.00 EUR can be sent from the mobile app. Larger transfers must be refused with error TRF-E05.`,
          options: ['4,000.00', '5,000.00', '5,000.01', '5,001.00', '0.01'],
          answer: [1, 2],
          why: '2-value BVA tests the value on the boundary (5,000.00, accepted) and the closest value on the other side (5,000.01, refused with TRF-E05). Money has a smallest step of one cent, so 5,000.01 is the nearest invalid value; 5,001.00 would miss an off-by-one-euro bug. 0.01 belongs to the **lower** boundary.',
          hint: 'For money, what is the smallest step past a limit?',
        },
        {
          q: 'Which test cases follow directly from this rule? (select all that apply)',
          docTitle: 'Card Security FSD, section 2.4',
          doc: `**FR-PIN-02** After 3 consecutive wrong PIN entries the card must be blocked. A correct PIN entry resets the counter of wrong entries to zero.`,
          options: [
            'Enter 2 wrong PINs, then the correct PIN: the transaction continues and the counter is back to 0',
            'Enter 3 wrong PINs in a row: the card is blocked',
            'Enter 2 wrong PINs, the correct PIN, then 2 wrong PINs: the card is not blocked',
            'Enter 4 wrong PINs: the card is blocked only after the 4th',
            'Enter a 5-digit PIN: the ATM shows "PIN must have 4 digits"',
          ],
          answer: [0, 1, 2],
          why: 'The rule has two parts and gives three tests: the block on the 3rd consecutive wrong PIN (boundary), the reset by a correct PIN, and the combination that proves "consecutive" really means consecutive (2 + 2 wrong entries split by a correct one must not block). The 4th-attempt option contradicts the rule, and the PIN length is not in this rule at all.',
          hint: 'Each option must be backed by words in the rule. Look for the word that changes how attempts are counted.',
        },
        {
          q: 'Which rewrite of this rule is the most accurate "When ..., the system must ..." sentence?',
          docTitle: 'Accounts FSD, section 9.1',
          doc: `**FR-ACC-31** An account with no customer-initiated transaction for 12 consecutive months becomes dormant. Dormant accounts shall not accept outgoing transfers. Incoming credits and interest postings are still allowed and do not end dormancy.`,
          options: [
            'When an account has no transactions of any kind for 12 months, the system must block all transactions on it.',
            'When an account has had no customer-initiated transaction for 12 consecutive months, the system must refuse outgoing transfers from it, while still accepting incoming credits and interest postings.',
            'When an account receives interest, the system must end its dormancy.',
            'When an account is dormant, the system should refuse incoming credits.',
          ],
          answer: 1,
          why: 'The accurate sentence keeps every detail: only **customer-initiated** transactions count, the months are **consecutive**, only **outgoing** transfers are refused, and incoming credits and interest do not end dormancy. Each detail is a test: an account that only received interest for 12 months must still become dormant.',
          hint: 'Check every option against each qualifier in the rule: which transactions count, which are refused, which are still allowed.',
        },
      ],
    }),

    quiz({
      id: 'brd-vs-fsd',
      title: 'Business Requirements vs Functional Specs',
      difficulty: 'easy',
      concept: 'requirements',
      blurb: 'What a BRD and an FSD each tell you, how to trace one to the other, and what to do when they disagree.',
      instructions: `# Business Requirements vs Functional Specs

Big projects usually describe the same feature twice, at two levels.

| | BRD (Business Requirements Document) | FSD (Functional Specification Document) |
|---|---|---|
| Written by | Business analyst with the business owners | Business or system analyst with the tech lead |
| Answers | **Why** and **what** the business needs | **How** the system must behave, in detail |
| Typical content | Goals, scope, business rules, high-level requirements (BR-xx) | Screens, fields, validations, statuses, error codes, integrations (FR-xx) |
| Example | "Customers can open a savings account online." | "If age is under 18, show error AO-E02." |
| QA uses it for | Checking we built the **right** thing (validation) | Checking we built the thing **right** (verification) |

Each functional requirement should point back to a business requirement (**FR-AO-11 traces to BR-03**), and each
test case should point to the requirement it checks. That chain is called **traceability**: it lets you prove
that every business need is tested, and tells you which tests to rerun when a requirement changes.

## Where the testable rules hide

- In the BRD: business rules ("identity must be verified before the account can receive money"), scope
  ("in scope: retail customers; out of scope: business accounts") and success measures.
- In the FSD: field rules, status changes, error codes, cut-off times and what happens when an external system fails.

When the two documents disagree, **do not pick one yourself**. Raise the conflict with the analyst and the product
owner, and get the decision written into the documents. A conflict found while reading costs one meeting; found in
production it costs a release.

## Worked example: online account opening

\`\`\`text
BRD
BR-03  New customers aged 18 or over can open a savings account online, without
       visiting a branch.
BR-04  The bank must verify the customer's identity before the account can
       receive money.

FSD
FR-AO-11  Date of birth is mandatory. Age is calculated on the application date.
          If the age is under 18, show error AO-E02 "You must be 18 or older to
          open this account." (traces to BR-03)
FR-AO-12  A new account is created with status PENDING_KYC. While the status is
          PENDING_KYC, incoming credits are rejected with reason code AC06.
          (traces to BR-04)
FR-AO-13  When the KYC provider returns PASS, the status changes to ACTIVE.
\`\`\`

**Plain sentences**

1. When the applicant is 18 or older on the application date, the system must let them continue.
2. When the applicant is under 18 on the application date, the system must show AO-E02 with the exact text.
3. When an account is PENDING_KYC, the system must reject incoming credits with reason AC06.
4. When the KYC provider returns PASS, the system must change the status to ACTIVE.

**Questions for the analyst**

- What happens when the KYC provider returns **FAIL**, or does not answer at all? The FSD only describes PASS.
- Someone born on 29 February: on which day do they turn 18 in a non-leap year?

**Test ideas**

| Type | Test | Expected |
|---|---|---|
| Boundary | Applicant turns 18 today | Application continues |
| Boundary | Applicant turns 18 tomorrow | AO-E02 with the exact text |
| Negative | Send 50.00 to a PENDING_KYC account | Rejected with AC06 |
| Positive | KYC provider returns PASS | Status ACTIVE, incoming credit accepted |
| Gap | KYC provider returns FAIL | Not specified: ask before testing |

## Your task

Answer the questions on the right. Several show new excerpts about account opening, wire transfers and ATMs.`,
      hints: [
        'BRD answers "why and what", FSD answers "how exactly".',
        'When documents disagree, think about who decides, not about which one you prefer.',
      ],
      questions: [
        {
          q: 'Which of these would you expect to find in the **FSD** rather than the BRD? (select all that apply)',
          options: [
            'The validation of the IBAN field and the error code shown when it is invalid',
            'The goal of reducing branch visits for account opening by 30%',
            'The statuses an account goes through (PENDING_KYC, ACTIVE, CLOSED) and what moves it between them',
            'The timeout used when calling the KYC provider and what happens when it expires',
            'The customer segments the bank wants to reach with the new product',
          ],
          answer: [0, 2, 3],
          why: 'Field validations, status transitions and integration behaviour (timeouts) describe **how the system behaves**: FSD material. Business goals and target segments explain **why** the feature exists: BRD material. You still read the BRD, because it tells you what "working" means to the business.',
          hint: 'Ask of each option: is it a business reason, or a detail of system behaviour?',
        },
        {
          q: 'A customer submits a wire at exactly 16:00:00. What is the best question for the analyst?',
          docTitle: 'Wire Transfers: BRD and FSD',
          doc: `**BR-21** Customers can send international wires up to their daily limit.

**FR-WT-05** Wires submitted after the 16:00 cut-off are processed on the next business day.`,
          options: [
            '"Can we move the cut-off to 17:00?"',
            '"Is a wire submitted at exactly 16:00:00 before or after the cut-off, and in which time zone is 16:00 measured?"',
            '"Do customers like the cut-off?"',
            '"What is a business day?"',
          ],
          answer: 1,
          why: '"After 16:00" leaves 16:00:00 itself undefined, and a bank with customers abroad must say whose clock counts. The question asks about exactly that boundary and the time zone, so the answer becomes two concrete test cases (15:59:59 and 16:00:00). "What is a business day?" is fair too, but it is usually defined in a calendar document, and it is not what this excerpt leaves open.',
          hint: 'Which exact moment does the FSD leave undefined?',
        },
        {
          q: 'The BRD says "Joint accounts can be opened online." The FSD says "The online flow supports single-holder accounts only." What should you do?',
          options: [
            'Test against the FSD, because it is more detailed',
            'Test against the BRD, because the business is always right',
            'Raise the conflict with the analyst and product owner, and get the decision recorded in both documents before writing the tests',
            'Write tests for both versions and see which one passes',
          ],
          answer: 2,
          why: 'A contradiction between two requirement documents is a defect in the requirements. The tester\'s job is to find it and make it visible, not to resolve it alone. The decision must be recorded so that developers, testers and the business all work from the same version.',
          hint: 'Who owns the decision about what the product should do?',
        },
        {
          q: 'You want to check that the under-18 error shows exactly the right text. Which document do you open?',
          options: ['The BRD, section on target customers', 'The FSD, requirement FR-AO-11', 'The release notes', 'The marketing landing page'],
          answer: 1,
          why: 'The exact message text and error code are behaviour details, so they live in the FSD (FR-AO-11 in the worked example). The BRD only says that customers must be 18 or over.',
          hint: 'Which level of document contains error codes and exact texts?',
        },
        {
          q: 'Which plain-language reading of this rule is correct?',
          docTitle: 'Wire Transfers FSD, section 3.4',
          doc: `**FR-WT-07** If the beneficiary bank's BIC is not found in the BIC directory, the wire shall be rejected before the debit, with error WT-E14.`,
          options: [
            'When the BIC is not in the directory, the system must debit the account and refund it later with WT-E14.',
            'When the BIC is not in the directory, the system must reject the wire with WT-E14 and the customer\'s account must not be debited.',
            'When the BIC is in the directory, the system must show WT-E14.',
            'When the BIC is not in the directory, the system may let the customer continue.',
          ],
          answer: 1,
          why: '"Rejected before the debit" means no money leaves the account at all, not a debit followed by a refund. So the test checks two things: the error WT-E14 is shown, and the account balance and transaction list are unchanged.',
          hint: 'Pay attention to the word "before" and to what it means for the balance.',
        },
        {
          q: 'Which test cases follow from this failed-ATM-dispense requirement? (select all that apply)',
          docTitle: 'ATM Switch FSD, section 6.2',
          doc: `**FR-ATM-21** If the dispenser reports a fault after the debit is posted, the switch shall send a reversal message to core banking. The reversal must appear on the account within 10 minutes. If the reversal message cannot be delivered, the switch must open a case for the Operations team.`,
          options: [
            'Dispenser fault after the debit: the reversal appears on the account within 10 minutes',
            'Check the account at the 10-minute mark: the reversal must already be there; one that appears later is a defect',
            'Reversal message cannot be delivered: a case is opened for Operations',
            'Successful dispense: no reversal is sent',
            'The ATM shows the bank logo on its welcome screen',
          ],
          answer: [0, 1, 2, 3],
          why: 'The rule gives a positive path (fault leads to reversal), a time boundary (10 minutes), a failure path (reversal cannot be delivered leads to a case) and an implied negative (no fault means no reversal: a reversal after a good dispense would give the customer free cash). The logo has nothing to do with this requirement.',
          hint: 'Look for the positive path, the time limit, the failure path and the implied "must not".',
        },
      ],
    }),

    quiz({
      id: 'stories-acceptance',
      title: 'User Stories and Acceptance Criteria',
      difficulty: 'easy',
      concept: 'stories',
      blurb: 'Read a story and its Given/When/Then criteria, turn them into test cases and find what they forgot.',
      instructions: `# User Stories and Acceptance Criteria

Agile teams describe work as **user stories**, written by the product owner and refined with the whole team:

> As a *role*, I want *goal*, so that *benefit*.

The story itself is not testable: it is an invitation to a conversation. The testable part is the list of
**acceptance criteria** (AC) underneath. They are often written in **Given / When / Then** form (Gherkin):

| Part | Means | Becomes in your test case |
|---|---|---|
| **Given** | The starting situation | Preconditions and test data |
| **When** | The action | Test steps |
| **Then** | The observable result | Expected result |

## Where the testable rules hide (and hide badly)

- Every **Then** is a check. If it says "works" or "is successful", ask what exactly you will see.
- Every **Given** describes one situation. Ask "and what if it is *not* like that?": that is usually a missing AC.
- Numbers in the AC ("3 attempts", "instantly") are boundaries to test, and vague words are questions to ask.
- What is **not** written: errors, limits, timeouts, accessibility, what happens on another device.

## Worked example: biometric login

\`\`\`text
Story: As a mobile banking customer, I want to log in with my fingerprint or face,
       so that I do not have to type my password every time.

AC1  Given biometric login is enabled for the device
     When the customer's fingerprint or face matches
     Then the dashboard with the customer's accounts is shown

AC2  Given the customer has failed biometric matching 3 times in a row
     When they try to log in again
     Then the app asks for the password instead

AC3  Given a new fingerprint or face was added in the phone's settings
     When the customer next opens the app
     Then biometric login is switched off until they log in with the password
\`\`\`

**Plain sentences**

1. When biometric login is enabled and the biometric matches, the app must show the dashboard.
2. When biometric matching has failed 3 times in a row, the app must ask for the password.
3. When the phone's enrolled biometrics change, the app must switch biometric login off until the next password login.

AC3 matters: without it, anyone who can add their own fingerprint to an unlocked phone could open the bank app.

**Questions for the product owner**

- What resets the count of failed attempts in AC2: a successful login, closing the app, time?
- What does the app do on a phone with no biometric hardware, or when the customer turns biometrics off?

**Test cases**

| ID | Given (precondition) | When (steps) | Then (expected) |
|---|---|---|---|
| TC-1 | Biometric login enabled | Log in with a matching fingerprint | Dashboard with the customer's accounts |
| TC-2 | 2 failed matches | Match on the 3rd try | Dashboard, no password prompt |
| TC-3 | 3 failed matches | Try again | Password screen |
| TC-4 | New fingerprint added in settings | Open the app | Password required, biometric switched off |

## Your task

Answer the questions on the right. Several are about a peer-to-peer (P2P) payment story.`,
      hints: [
        'Given is the setup, When is the action, Then is what you check.',
        'For "what is missing" questions, ask "and what if not?" about every Given.',
      ],
      questions: [
        {
          q: 'Which test case correctly implements **AC2**?',
          docTitle: 'Story PAY-412: Send money by phone number',
          doc: `As a customer, I want to send money to a friend using their phone number, so that I do not need their account number.

**AC1** Given the recipient's phone number is registered for P2P, When I send 25.00, Then the recipient receives 25.00 within 10 seconds.

**AC2** Given the recipient's phone number is not registered for P2P, When I try to send money to it, Then I see "This number is not registered for P2P payments" and no money leaves my account.`,
          options: [
            'Precondition: recipient number registered. Steps: send 25.00. Expected: the error message is shown.',
            'Precondition: a phone number that is not registered for P2P, sender balance 100.00. Steps: send 25.00 to it. Expected: the exact message is shown and the sender\'s balance is still 100.00.',
            'Precondition: none. Steps: open the app. Expected: the app works.',
            'Precondition: a not-registered number. Steps: send 25.00. Expected: the payment is successful.',
          ],
          answer: 1,
          why: 'The Given becomes the precondition (an unregistered number, plus a known balance so you can check it), the When becomes the step, and the Then becomes **two** checks: the exact message and the unchanged balance. Knowing the starting balance is what makes "no money leaves my account" checkable.',
          hint: 'Map Given, When and Then to precondition, steps and expected result, and make sure every part of the Then can be checked.',
        },
        {
          q: 'Same story. What is missing from the acceptance criteria? (select all that apply)',
          docTitle: 'Story PAY-412: Send money by phone number',
          doc: `**AC1** Given the recipient's phone number is registered for P2P, When I send 25.00, Then the recipient receives 25.00 within 10 seconds.

**AC2** Given the recipient's phone number is not registered for P2P, When I try to send money to it, Then I see "This number is not registered for P2P payments" and no money leaves my account.`,
          options: [
            'What happens when my balance is lower than the amount',
            'The maximum amount per payment and per day',
            'Whether I see the recipient\'s name before confirming, so that a mistyped number is caught',
            'What happens if the payment is still not received after 10 seconds',
            'Which font the confirmation screen uses',
          ],
          answer: [0, 1, 2, 3],
          why: 'The AC only cover the two happy-ish paths. A real P2P feature also needs rules for insufficient funds, limits, protection against typing the wrong number (showing the name), and what happens when the 10-second promise is broken. The font is a design detail, not a missing business rule.',
          hint: 'Ask "and what if not?" for each Given, and look for numbers the story never mentions.',
        },
        {
          q: 'An acceptance criterion ends with "Then the login is successful". Which expected result would you write in your test case?',
          options: [
            '"Login is successful."',
            '"It works."',
            '"The dashboard is shown with the customer\'s name and their 3 test accounts, and the login is recorded in the security log."',
            '"No error."',
          ],
          answer: 2,
          why: 'An expected result must be observable and specific, so two testers would reach the same verdict. "Successful" and "no error" can both be true while the wrong customer\'s accounts are shown. Name what you will see and where.',
          hint: 'Could two different testers disagree about whether the expected result happened?',
        },
        {
          q: 'Which test cases check the boundary of **AC2** in the biometric login example? (select all that apply)',
          docTitle: 'Story AUTH-88: Biometric login',
          doc: `**AC2** Given the customer has failed biometric matching 3 times in a row, When they try to log in again, Then the app asks for the password instead.`,
          options: [
            '2 failed matches, then a matching fingerprint: the dashboard is shown, no password prompt',
            '3 failed matches: the next attempt shows the password screen',
            '10 failed matches: the phone is locked forever',
            'Log in with the password straight away: the dashboard is shown',
          ],
          answer: [0, 1],
          why: 'The boundary is 3: test just below it (2 failures still allow biometric login) and on it (3 failures switch to the password). 10 failures and "phone locked forever" are not in the AC, and a direct password login does not involve the counter at all.',
          hint: 'Find the number in the AC, then test on it and just below it.',
        },
        {
          q: 'What is the best question for the product owner about AC2?',
          options: [
            '"Is biometric login secure?"',
            '"Does a successful password login, or closing the app, reset the count of failed attempts, and is the count kept per device or per customer?"',
            '"Can we use 5 attempts instead of 3?"',
            '"Who wrote AC2?"',
          ],
          answer: 1,
          why: '"3 times in a row" defines when the count ends but not what resets it or where it is stored. Each answer becomes a test (fail twice, restart the app, fail once more: password or not?). "Is it secure?" is too vague to answer, and changing the number is a product decision, not a clarification.',
          hint: 'Look for what the AC defines and what it leaves undefined about the counter.',
        },
        {
          q: 'Why does **AC3** of the biometric example ("a new fingerprint switches biometric login off") deserve a high-priority test?',
          options: [
            'Because it is the last criterion in the list',
            'Because without it, a person who can add their own fingerprint to an unlocked phone could open the customer\'s bank app',
            'Because it improves battery life',
            'Because the developers asked for it',
          ],
          answer: 1,
          why: 'AC3 is a security control hidden in a convenience story. Its risk is high (account takeover) even though it reads like a detail. Reading for **risk**, not just for words, tells you where to put your testing effort first.',
          hint: 'Think about who could misuse the phone if AC3 were not implemented.',
        },
      ],
    }),

    quiz({
      id: 'wireframes-ui',
      title: 'Wireframes and UI Specifications',
      difficulty: 'easy',
      concept: 'ui',
      blurb: 'Read field annotation tables, error messages and accessibility notes, on mobile and on the web.',
      instructions: `# Wireframes and UI Specifications

A **wireframe** is a sketch of a screen; a **mock-up** or **prototype** is the polished version, usually in a design
tool such as Figma. They are made by the UX/UI designer. For a tester the pictures are only half the value: the
**annotations** around them hold the rules.

## Where the testable rules hide

- **Field annotation table**: type, mandatory or optional, minimum and maximum length, allowed characters, format, default value.
- **Error messages**: the exact text, where it appears, and *when* validation runs (on typing, when leaving the field, on Continue).
- **States**: empty, loading, error, success, disabled. Every state drawn is a state to test; every state missing is a question.
- **Accessibility notes**: labels for screen readers, focus order, contrast, touch target size, errors announced aloud.
- **Responsive notes**: what changes between phone, tablet and desktop, which keyboard opens on mobile.

Accessibility is a requirement, not a decoration. Banks are usually required to meet **WCAG 2.1 level AA**: every field
has a visible label, text contrast is at least 4.5:1, nothing is communicated by colour alone, everything works with a
keyboard and a screen reader, and touch targets are big enough (44 by 44 points on iOS, 48 by 48 dp on Android).

## Worked example: "Add payee" screen

| Field | Type | Rules | Error message |
|---|---|---|---|
| Payee name | Text | Required, 2 to 70 characters, letters, spaces, hyphen and apostrophe | Enter the payee's name (2 to 70 characters) |
| IBAN | Text | Required, valid IBAN checksum, spaces allowed and removed before checking | Enter a valid IBAN |
| Reference | Text | Optional, up to 18 characters | Reference can be up to 18 characters |

Notes on the wireframe: "Errors appear under the field when it loses focus and again on Continue. Continue is always
enabled. Each error is announced by the screen reader and linked to its field."

**Plain sentences**

1. When the payee name is shorter than 2 or longer than 70 characters, or contains other characters, the screen must show the name error under the field.
2. When the IBAN fails the checksum (after removing spaces), the screen must show "Enter a valid IBAN".
3. When the reference is longer than 18 characters, the screen must show the reference error.
4. When an error appears, the screen reader must announce it and it must be linked to its field.

**Questions for the designer**

- Are accented letters (Zoe with a diaeresis, Muller with an umlaut) "letters"? Many real names need them.
- Does the reference field stop typing at 18 characters, or accept more and show the error?

**Test ideas**

| Type | Test | Expected |
|---|---|---|
| Boundary | Name of 1, 2, 70 and 71 characters | Error, OK, OK, error |
| Positive | Names O'Brien and Anna-Marie | Accepted |
| Negative | Name with digits | Name error |
| Positive | Valid IBAN typed with spaces | Accepted, spaces removed |
| Negative | IBAN with one digit changed | "Enter a valid IBAN" |
| Accessibility | Leave the name empty with a screen reader on | Error read aloud, focus can reach it |

## Your task

Answer the questions on the right. Each one shows a piece of a UI specification.`,
      hints: [
        'Boundaries come from the min and max in the annotation; formats and characters are separate tests.',
        'For accessibility, ask: could someone who cannot see colour, or cannot use a mouse, still do this?',
      ],
      questions: [
        {
          q: 'Which amounts are **boundary** tests for this field? (select all that apply)',
          docTitle: 'Transfer screen: field annotations',
          doc: `| Field | Type | Rules | Error message |
|---|---|---|---|
| Amount | Decimal | Required, 1.00 to 2,500.00, 2 decimals | Enter an amount between 1.00 and 2,500.00 |`,
          options: ['0.99', '1.00', '1,250.00', '2,500.00', '2,500.01'],
          answer: [0, 1, 3, 4],
          why: 'Each end of the range gives two boundary values: 0.99 (error) and 1.00 (OK) at the bottom, 2,500.00 (OK) and 2,500.01 (error) at the top. 1,250.00 is a good positive test from the middle of the valid partition, but it is not a boundary.',
          hint: 'Each end of a range gives two values: the one on the edge and the nearest one outside.',
        },
        {
          q: 'What is the most important thing missing from this annotation?',
          docTitle: 'Profile screen: field annotations',
          doc: `| Field | Type | Rules | Error message |
|---|---|---|---|
| Mobile number | Text | Required | Mobile number is required |`,
          options: [
            'The colour of the field border',
            'The allowed format: country code, length, spaces or dashes, and the message for a wrong format',
            'The font size of the label',
            'Whether the field should be on the left or the right',
          ],
          answer: 1,
          why: 'The annotation only covers the empty field. A mobile number has a format, and without it nobody can say whether "+49 151 23456789", "0151-23456789" or "12" is valid, or what the user sees. Ask for the format rules and the error message for a wrong format.',
          hint: 'The annotation handles one kind of invalid input. Which other kinds can a user type?',
        },
        {
          q: 'The wireframe note says: "Invalid fields are highlighted in red." Which accessibility problem does this create, and what should the spec add?',
          options: [
            'None: red is a standard error colour',
            'Information is given by colour alone; the spec should add a text error message next to the field (and an icon), announced by the screen reader',
            'Red is too bright; the spec should use orange',
            'The field should be hidden instead',
          ],
          answer: 1,
          why: 'WCAG forbids using colour as the only way to convey information: colour-blind users and screen reader users would not know which field is wrong or why. A text message linked to the field fixes it for both groups.',
          hint: 'Think of a user who cannot tell red from green, and one who cannot see the screen at all.',
        },
        {
          q: 'Which test cases follow from this accessibility note? (select all that apply)',
          docTitle: 'Payments app: accessibility requirements',
          doc: `**A11Y-03** All controls must be operable with a keyboard and with a screen reader (WCAG 2.1 AA). Touch targets must be at least 44 by 44 points. The focus order must follow the visual order.`,
          options: [
            'Complete a transfer on the web using only the Tab, Enter and Space keys',
            'Complete a transfer on iOS with VoiceOver switched on, checking that every button is read with a meaningful name',
            'Measure the Confirm button on a small phone: at least 44 by 44 points',
            'Tab through the transfer form and check that focus moves top to bottom in the order the fields appear',
            'Check that the app loads in under 2 seconds',
          ],
          answer: [0, 1, 2, 3],
          why: 'Each sentence of A11Y-03 gives a test: keyboard-only use, screen reader use (with meaningful names), touch target size, and focus order. Load time is a performance requirement, not part of this note.',
          hint: 'Match each option with a sentence of the note; one option has no matching sentence.',
        },
        {
          q: 'A developer asks where to find the exact wording of the "Reference can be up to 18 characters" message. Which document has it?',
          options: [
            'The API contract (OpenAPI spec)',
            'The UI specification or wireframe annotations (or the copy document they link to)',
            'The data dictionary',
            'The incident log',
          ],
          answer: 1,
          why: 'Texts shown to the user are owned by the UX design and copy, so they live in the UI annotations or a linked copy document. The API contract describes error codes for machines, not the sentence on the screen.',
          hint: 'Who decides the words a customer reads on the screen?',
        },
        {
          q: 'What is the best question to ask the designer about this note?',
          docTitle: 'Transfer screen: mobile notes',
          doc: `On mobile, tapping the Amount field opens the numeric keypad. Amounts have 2 decimals.`,
          options: [
            '"Should the keypad be blue?"',
            '"On a phone set to a language that writes decimals with a comma, such as German, should the field accept 12,50 and show it that way?"',
            '"Can we remove the keypad?"',
            '"Is the amount important?"',
          ],
          answer: 1,
          why: 'Many locales use a comma as the decimal separator, and the numeric keypad then shows a comma key. If the spec does not say how 12,50 is handled, the app may reject it or, worse, read it as 1250. The question names a concrete case that turns into a test.',
          hint: 'Think about customers whose phones are set to other languages.',
        },
      ],
    }),

    quiz({
      id: 'test-data-rules',
      title: 'Test Data Management Rules',
      difficulty: 'easy',
      concept: 'test-data',
      blurb: 'Synthetic and masked data, published test card numbers and why real customer data never enters a test.',
      instructions: `# Test Data Management Rules

Every bank has a **test data management (TDM) guideline**, usually written by the test lead together with information
security and the data protection officer. It is short, strict and audited. Breaking it can be a reportable data breach
under GDPR or PCI-DSS, even if "it was only for testing".

## Words you will meet

| Term | Meaning |
|---|---|
| PII | Personally identifiable information: name, address, phone, e-mail, date of birth, ID numbers, IBAN |
| Synthetic data | Invented data that looks real but belongs to nobody |
| Masked data | Real data transformed so it can no longer be traced to a person |
| Format-preserving | The masked value still has the right format (a masked IBAN still passes the IBAN check) |
| Referential integrity | The same original value is masked to the same new value in every system, so links still work |
| Test PAN | A card number from a card scheme's or payment provider's published test list, valid only in test mode |

## Worked example

\`\`\`text
TDM-01  Production data must not be copied to a test environment unless it has
        been through the approved masking job.
TDM-02  Masking must be irreversible, format-preserving and consistent across
        systems (the same customer gets the same masked ID everywhere).
TDM-03  Card numbers in test environments must be published test PANs from the
        card scheme or payment provider. Real card numbers are never allowed.
TDM-04  Test customers' names, e-mail addresses and phone numbers must be
        synthetic. E-mail addresses use the reserved domain example.com.
TDM-05  Data created by automated tests must be tagged with the test run ID and
        deleted or reset after the run.
\`\`\`

**Plain sentences**

1. When anyone needs production-like data in test, it must come through the approved masking job, never as a direct copy.
2. When data is masked, nobody must be able to get the original back, and masked values must still pass format checks and match across systems.
3. When a test needs a card, it must use a published test card number.
4. When a test creates customers, their personal details must be invented, and their e-mails must end in @example.com.
5. When an automated run finishes, it must remove the data it created.

**What this means for your test cases**

- Test data is part of the test case: write down which synthetic customer or test card each case uses.
- Add tests for the masking itself: does a masked IBAN pass validation? Does customer C-1001 in the CRM still match C-1001 in core banking?
- Bug reports, screenshots and logs follow the same rules: never paste a real card number or a real customer's details.

## Your task

Answer the questions on the right.`,
      hints: [
        'If a person could be identified from it, it does not belong in a test environment unless it went through the approved masking job.',
        'Ask of each option: which TDM rule allows or forbids it?',
      ],
      questions: [
        {
          q: 'A colleague wants to reproduce a production bug by copying one real customer\'s account record into the SIT database. According to the guideline, what should happen?',
          docTitle: 'Test Data Management Guideline v3',
          doc: `**TDM-01** Production data must not be copied to a test environment unless it has been through the approved masking job.

**TDM-04** Test customers' names, e-mail addresses and phone numbers must be synthetic.`,
          options: [
            'It is fine for one record if the colleague deletes it afterwards',
            'It is fine if the database is password protected',
            'Do not copy it. Recreate the situation with a synthetic customer that has the same relevant properties (balance, status, products), or request the record through the approved masking job',
            'Copy it, but change the customer\'s first name',
          ],
          answer: 2,
          why: 'TDM-01 has no "just one record" exception. The bug almost never depends on the customer\'s real name; it depends on the data\'s shape (a status, a balance, a product combination), and a synthetic customer can have that shape. Changing a first name by hand is not masking: the person can still be identified.',
          hint: 'Does the rule have an exception for small amounts of data?',
        },
        {
          q: 'Which of these may be used as test data under the guideline? (select all that apply)',
          options: [
            'A synthetic customer "Jane Testcase", jane.testcase@example.com',
            'A card number from the payment provider\'s published list of test cards, in the provider\'s test mode',
            'Your own debit card number, because you agree to it',
            'An IBAN produced by the approved masking job',
            'A screenshot of a real customer\'s statement with the name blacked out by hand',
          ],
          answer: [0, 1, 3],
          why: 'Synthetic customers on example.com, published test cards and properly masked data are all allowed. Your own real card is still a real card number (TDM-03 has no consent exception), and a hand-edited screenshot still contains real account data: it did not go through the approved masking job.',
          hint: 'Check each option against TDM-01, TDM-03 and TDM-04.',
        },
        {
          q: 'Why does TDM-02 require masking to be **consistent across systems**, and which test follows from it?',
          options: [
            'So the masked data looks nicer; test that names are capitalised',
            'So that flows between systems still work: test that a masked customer ID in the CRM matches the same masked ID in core banking and the card system',
            'So the masking job runs faster; test its run time',
            'So the original data can be recovered; test the unmasking job',
          ],
          answer: 1,
          why: 'If customer C-1001 becomes X-77 in the CRM but Y-12 in core banking, every end-to-end test that crosses systems breaks for reasons that have nothing to do with the product. Consistency (referential integrity) is checked by comparing the same record across systems. Recovery must be impossible: TDM-02 says irreversible.',
          hint: 'Think about a test that starts in one system and checks the result in another.',
        },
        {
          q: 'You find a production log attached to a bug ticket. It contains a full 16-digit card number. What do you do?',
          options: [
            'Nothing: the ticket system is internal',
            'Copy the number into your test data, since it is already in the ticket',
            'Remove or mask the number in the attachment (show at most the first 6 and last 4 digits) and report the exposure to the security team as the process requires',
            'Delete the whole bug ticket',
          ],
          answer: 2,
          why: 'A full card number (PAN) in a ticket system is a PCI-DSS problem wherever it is stored. Mask it, and report it, because the log itself shows that some component writes full PANs: that is a defect too. Deleting the ticket would lose the bug and hide the exposure.',
          hint: 'Two problems are visible here: the attachment, and whatever wrote the log.',
        },
        {
          q: 'Which plain-language reading of TDM-05 is correct, and what does it mean for automated tests?',
          docTitle: 'Test Data Management Guideline v3',
          doc: `**TDM-05** Data created by automated tests must be tagged with the test run ID and deleted or reset after the run.`,
          options: [
            'Tests may leave data behind as long as it is synthetic',
            'Each automated test must create its own data, mark it with the run ID, and remove it (or reset it) when the run ends',
            'Tests must only use data created manually by testers',
            'Test data must be deleted once a year',
          ],
          answer: 1,
          why: 'Tagging by run ID makes cleanup reliable and shows which run created a record. It also keeps tests independent: a test that reuses data left by another test can pass or fail for reasons unrelated to the product.',
          hint: 'What two actions does TDM-05 require, and when?',
        },
      ],
    }),

    // ============================================================ Intermediate
    quiz({
      id: 'api-contracts',
      title: 'Reading an API Contract',
      difficulty: 'medium',
      concept: 'api',
      blurb: 'Read an OpenAPI spec: required fields, enums, patterns, status codes and the Idempotency-Key header.',
      instructions: `# Reading an API Contract

Banks are made of systems that talk through APIs: the mobile app talks to the payments API, the payments API talks to
core banking, to payment gateways (SWIFT, ACH, SEPA, QR schemes), to credit bureaus and to KYC providers. Each API is
described by a **contract**, today usually an **OpenAPI** file in YAML, written by the API designer or backend team
(or by the provider, for an external service). The contract is the most precise document you will ever read: almost
every line is a test.

## Where the testable rules hide

| OpenAPI keyword | What it tells you | Tests it gives |
|---|---|---|
| \`required\` | Fields or headers that must be present | Leave each one out: expect an error |
| \`type\`, \`format\` | string, integer, uuid, date | Send the wrong type: "10" instead of 10, a non-UUID |
| \`enum\` | The only allowed values | Each value once, a value outside the list, wrong case |
| \`minimum\`, \`maximum\`, \`maxLength\`, \`pattern\` | Limits and formats | Boundary values on each limit |
| \`default\` | Value used when the field is missing | Leave it out and check the default was applied |
| \`responses\` | Every status code and its meaning | One test per listed code, plus "what about unlisted cases?" |
| \`description\` | Business rules in plain words | Read these carefully: they often contradict the schema |

## Idempotency

Networks fail. When a mobile app sends a payment and the connection drops, the app cannot know whether the payment
was made, so it retries. Without protection, the retry creates a **second payment**. The fix is an
**Idempotency-Key**: the client generates one unique key per payment and sends the same key on every retry. The
server stores the key with the result and answers a repeat with the original result instead of paying again.

## Worked example

\`\`\`yaml
paths:
  /v1/payments:
    post:
      summary: Initiate a domestic payment
      description: >
        Repeating a request with the same Idempotency-Key and the same body returns
        the original response and does not create a second payment.
      parameters:
        - name: Idempotency-Key
          in: header
          required: true
          schema: { type: string, format: uuid }
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [debtorAccount, creditorIban, amount, currency]
              properties:
                debtorAccount: { type: string, pattern: '^[0-9]{10}$' }
                creditorIban:  { type: string, maxLength: 34 }
                amount:
                  type: string
                  pattern: '^[0-9]+[.][0-9]{2}$'
                  description: Amount with exactly 2 decimals, greater than zero
                currency: { type: string, enum: [EUR, USD, GBP] }
                scheme:   { type: string, enum: [SEPA_SCT, SEPA_INST], default: SEPA_SCT }
      responses:
        '201': { description: Payment created }
        '400': { description: Validation error }
        '409': { description: Idempotency-Key reused with a different body }
        '422': { description: Insufficient funds }
\`\`\`

**Plain sentences**

1. When the Idempotency-Key header is missing or is not a UUID, the API must reject the request (as a validation error).
2. When any of debtorAccount, creditorIban, amount or currency is missing, the API must answer 400.
3. When debtorAccount is not exactly 10 digits, amount does not have exactly 2 decimals, or currency is not EUR, USD or GBP, the API must answer 400.
4. When scheme is not sent, the payment must use SEPA_SCT.
5. When a request is repeated with the same key and the same body, the API must return the original response and must not pay twice.
6. When a key is reused with a different body, the API must answer 409.
7. When the balance is too low, the API must answer 422.

**Questions for the API owner**

- The pattern accepts "0.00" but the description says "greater than zero". Which one wins, and what status does 0.00 get?
- For how long is an Idempotency-Key remembered: 24 hours, forever?

**Test ideas**

| Type | Test | Expected |
|---|---|---|
| Negative | Each required field left out, one at a time | 400 |
| Boundary | debtorAccount with 9, 10 and 11 digits | 400, 201, 400 |
| Boundary | creditorIban of 34 and 35 characters | Accepted length, 400 |
| Negative | amount "10.5", "10.555", "10,50" | 400 |
| Negative | currency "CHF" and "eur" | 400 (enums are case-sensitive) |
| Default | No scheme | Payment created as SEPA_SCT |
| Idempotency | Same key, same body, sent twice | Same response, one payment in the ledger |
| Idempotency | Same key, amount changed | 409, no second payment |

## Your task

Answer the questions on the right. Some use the payments contract above, others a new contract from a KYC provider.`,
      hints: [
        'Every keyword in the YAML (required, enum, pattern, maxLength, responses) is a rule you can test.',
        'For idempotency, ask: is this the same request repeated, or a different request with a reused key?',
      ],
      questions: [
        {
          q: 'Which of these requests must be rejected with 400 according to this contract? (select all that apply)',
          docTitle: 'KYC Provider API v2 (excerpt)',
          doc: `\`\`\`yaml
/kyc/checks:
  post:
    requestBody:
      content:
        application/json:
          schema:
            type: object
            required: [customerId, documentType, documentNumber, country]
            properties:
              customerId:     { type: string }
              documentType:   { type: string, enum: [PASSPORT, ID_CARD, DRIVING_LICENCE] }
              documentNumber: { type: string, minLength: 5, maxLength: 20 }
              country:        { type: string, pattern: '^[A-Z]{2}$' }
    responses:
      '202': { description: Check accepted, result sent later by webhook }
      '400': { description: Invalid request }
\`\`\``,
          options: [
            'documentType "RESIDENCE_PERMIT"',
            'country "de"',
            'documentNumber "AB123" (5 characters)',
            'No documentNumber field at all',
            'country "DEU"',
          ],
          answer: [0, 1, 3, 4],
          why: '"RESIDENCE_PERMIT" is not in the enum. "de" fails the pattern (upper case only), and so does "DEU" (exactly 2 letters). A missing required field is invalid. "AB123" is exactly minLength 5, so it is a valid boundary value and must be accepted with 202.',
          hint: 'Check each option against enum, pattern, minLength and required, one keyword at a time.',
        },
        {
          q: 'The same provider documents the webhook result as `status: { enum: [PENDING, PASS, FAIL, REFER] }`. Which test is the one most often forgotten?',
          options: [
            'A check that returns PASS',
            'A check that returns FAIL',
            'A check that returns REFER (manual review by the provider): the bank\'s system must handle it, and someone must say what the customer sees meanwhile',
            'A check whose customerId is very long',
          ],
          answer: 2,
          why: 'Teams build for PASS and FAIL and forget the third value of the enum. Every enum value in a response is a branch the bank\'s code must handle; REFER usually means the account stays pending, possibly for days. If no document says what happens then, that is your question for the analyst.',
          hint: 'Count the enum values and ask which one the BRD and FSD are least likely to mention.',
        },
        {
          q: 'Payments contract from the lesson. The app sends a payment, the connection times out, and the app resends **the same body with the same Idempotency-Key**. What must happen?',
          docTitle: 'Payments API v1 (excerpt)',
          doc: `**description:** Repeating a request with the same Idempotency-Key and the same body returns the original response and does not create a second payment.

**responses:** 201 Payment created; 400 Validation error; 409 Idempotency-Key reused with a different body; 422 Insufficient funds`,
          options: [
            'A second payment is created and the API answers 201 again',
            'The API answers 409, because the key was already used',
            'The API returns the original response (201 with the same payment ID) and the ledger contains exactly one payment',
            'The API answers 400, because duplicate requests are invalid',
          ],
          answer: 2,
          why: 'This is exactly the case idempotency exists for. A good test checks both sides: the response (same payment ID as the first call) and the data (one debit in the ledger, not two). 409 is only for a reused key with a **different** body.',
          hint: 'Read the description sentence, then check when 409 is used.',
        },
        {
          q: 'A buggy client reuses an Idempotency-Key from yesterday\'s 50.00 payment for a new payment of 80.00. What does the contract say must happen?',
          options: [
            'The new payment of 80.00 is created',
            'The API answers 409 and no new payment is created',
            'The API silently returns yesterday\'s 50.00 response',
            'The contract does not cover this case',
          ],
          answer: 1,
          why: 'Same key, different body: 409. A test for this protects against a nasty bug where the server would return the old 50.00 response and the customer would believe the 80.00 payment had been made. A follow-up question: how long are keys kept? If yesterday\'s key has expired, the expected answer could differ.',
          hint: 'Is the body the same as the one first sent with that key?',
        },
        {
          q: 'In the payments contract the amount pattern is `^[0-9]+[.][0-9]{2}$` and its description says "greater than zero". What is the best question for the API owner?',
          options: [
            '"Can we remove the pattern?"',
            '"The pattern accepts 0.00 but the description requires more than zero. Should 0.00 be rejected, and with which status code: 400 or 422?"',
            '"Why is the amount a string?"',
            '"Is the amount field required?"',
          ],
          answer: 1,
          why: 'The schema and the description disagree on one exact value, so the question names that value and asks for the expected response. "Why is it a string?" has a good answer already (strings avoid floating-point rounding), and the required list already answers the last option.',
          hint: 'Find a value that one part of the contract accepts and another part forbids.',
        },
        {
          q: 'You send a payment without the Idempotency-Key header and get **422 Insufficient funds**. What do you do?',
          options: [
            'Nothing: the account really had no money, so 422 is fine',
            'Report a contract deviation: a missing required header is a validation error and must be rejected (400) before any business check such as the balance',
            'Change the test to expect 422',
            'Add the header and move on',
          ],
          answer: 1,
          why: 'The header is `required: true`, so the request is invalid and the contract maps validation errors to 400. Getting 422 shows the server skipped header validation and went on to business logic, which also means a payment without a key could have gone through on a funded account: exactly the double-payment risk the key exists to prevent.',
          hint: 'Which check should the server make first: is the request valid, or is there enough money?',
        },
      ],
    }),

    {
      id: 'ledger-balance',
      title: 'Data Dictionary: Do the Books Balance?',
      kind: 'sql',
      difficulty: 'medium',
      concept: 'data',
      blurb: 'Read a ledger data dictionary, then write the SQL that finds transactions whose debits and credits do not match.',
      instructions: `# Data Dictionary: Do the Books Balance?

A **data dictionary** describes every table and column of a database: its type, whether it can be empty, the allowed
values, what it means and the rules it must follow. It is written by data architects or DBAs, and testers love it,
because the rules in it can be checked with a query over **all** the data at once, not one screen at a time.

## Double-entry bookkeeping in two minutes

Banks record every money movement as a business **transaction** made of two or more **ledger entries**. Each entry
either **debits** or **credits** an account. The golden rule: in every transaction, the debits add up to exactly the
credits, to the cent. Money is never created or lost, only moved.

| Transaction | Entries |
|---|---|
| Customer pays 42.50 by card | Debit customer account 42.50, credit merchant account 42.50 |
| Wire of 1,000.00 with a 5.00 fee | Debit customer 1,005.00, credit nostro account 1,000.00, credit fee income 5.00 |

## Worked example: the dictionary of \`ledger_entries\`

| Column | Type | Null | Meaning and rules |
|---|---|---|---|
| entry_id | integer | No | Primary key |
| txn_id | text | No | Business transaction. Every transaction has at least one D and one C entry. |
| account_id | text | No | Account debited or credited |
| side | char(1) | No | D for debit, C for credit, nothing else |
| amount | numeric(18,2) | No | Always greater than zero; the side gives the direction |
| currency | char(3) | No | ISO 4217 code, the same for all entries of one transaction |
| posted_at | timestamp | No | When the entry was posted |

Business rule LED-01: *For every txn_id, the sum of D amounts must equal the sum of C amounts exactly.*

**Plain sentences**

1. When an entry is stored, its side must be D or C and its amount must be more than zero. (The database enforces this with CHECK constraints.)
2. When a transaction is complete, its debits must add up to exactly its credits. (No constraint enforces this: **only a test will catch it**.)

That second point is the reason to read dictionaries: look for rules that span several rows. The database cannot
check them, so they are where bugs survive. Also notice **numeric(18,2)**: an exact decimal type. If a developer
stored money as a floating-point number, 0.10 + 0.20 would not be exactly 0.30, and the ledger would drift.

**Test ideas**: a query for unbalanced transactions (this exercise); a query for transactions with mixed currencies;
a query for transactions with only one side; and after each functional test (a card payment, a wire with a fee), a
check that its transaction balances.

## The SQL you need

\`CASE\` lets you add up only the debits, or only the credits, inside one \`GROUP BY\`:

\`\`\`sql
SUM(CASE WHEN side = 'D' THEN amount ELSE 0 END) AS total_debits
\`\`\`

\`HAVING\` filters the groups after they are added up (WHERE cannot use SUM).

## Your task

This exercise has its own small database with one table, \`ledger_entries\` (27 entries, 11 transactions, described
above). Complete the starter query so it returns **only the transactions that break LED-01**, with the columns
**txn_id, total_debits, total_credits, difference** (difference = debits minus credits), sorted by txn_id.

Then look at your result and think like a tester: each unbalanced transaction tells a different story (a rounding
error, a missing fee entry, a duplicated entry). Which one would you report first?`,
      hints: [
        'Run the starter first: it lists every transaction with its debits. Add total_credits the same way with side = \'C\'.',
        'The difference is `SUM(CASE WHEN side = \'D\' THEN amount ELSE 0 END) - SUM(CASE WHEN side = \'C\' THEN amount ELSE 0 END)`.',
        'Keep only unbalanced groups with `HAVING SUM(CASE WHEN side = \'D\' THEN amount ELSE 0 END) <> SUM(CASE WHEN side = \'C\' THEN amount ELSE 0 END)`, placed after GROUP BY and before ORDER BY.',
      ],
      seedSql: LEDGER_SQL,
      starter: {
        sql: `-- One row per business transaction.
SELECT txn_id,
       SUM(CASE WHEN side = 'D' THEN amount ELSE 0 END) AS total_debits
       -- TODO 1: total_credits (the same idea, for side = 'C')
       -- TODO 2: difference = debits minus credits
FROM ledger_entries
GROUP BY txn_id
-- TODO 3: keep only the transactions where debits and credits differ
ORDER BY txn_id;
`,
      },
      solution: `SELECT txn_id,
       SUM(CASE WHEN side = 'D' THEN amount ELSE 0 END) AS total_debits,
       SUM(CASE WHEN side = 'C' THEN amount ELSE 0 END) AS total_credits,
       SUM(CASE WHEN side = 'D' THEN amount ELSE 0 END) - SUM(CASE WHEN side = 'C' THEN amount ELSE 0 END) AS difference
FROM ledger_entries
GROUP BY txn_id
HAVING SUM(CASE WHEN side = 'D' THEN amount ELSE 0 END) <> SUM(CASE WHEN side = 'C' THEN amount ELSE 0 END)
ORDER BY txn_id;`,
      ordered: true,
    },

    {
      id: 'fee-calculator',
      title: 'Fee Matrix: Implement It Exactly',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'matrices',
      blurb: 'Read a transfer fee matrix with bands, caps, limits and banker\'s rounding, and implement it to the cent.',
      instructions: `# Fee Matrix: Implement It Exactly

Pick **JavaScript or Python** with the language switcher; the task is the same.

Fees, taxes and interest are defined in **matrices**: tables, often a spreadsheet attached to the BRD, written by the
product or pricing team and signed off by finance. A matrix looks simple, but every cell hides several rules:

- **Bands**: "1,000.01 to 10,000.00". Are both ends included? Is there a gap or an overlap between bands?
- **Percentage or flat**, or both ("5.00 + 0.10%").
- **Minimum and maximum** (floor and cap).
- **Rounding**: to how many decimals, which method, and *when* (before or after the minimum and maximum are applied).
- **Limits**: amounts the channel refuses altogether.

A tester's best tool for a matrix is an **oracle**: a small, independent implementation of the matrix that tells you
the expected fee for any amount. That is what you will build.

## Banker's rounding

Most people round 2.5 up to 3. Banks often use **round half to even** (banker's rounding): when a value is exactly
halfway, round to the **even** neighbour. 2.5 becomes 2, 3.5 becomes 4, 300.5 cents becomes 300, 301.5 becomes 302.
Values not exactly halfway round normally (300.51 becomes 301). Over millions of transactions this avoids a
systematic upward drift.

Careful: Python's built-in \`round()\` already rounds half to even. JavaScript's \`Math.round()\` rounds half **up**
(\`Math.round(300.5)\` is 301), so in JavaScript you need your own helper.

## Money in cents

To avoid floating-point surprises, banks often handle amounts as whole numbers of the smallest unit (cents).
In this exercise every amount and fee is an **integer number of cents**: 1,000.00 is \`100000\`.

## The matrix

\`\`\`text
FEE-DOM-01  Outgoing domestic transfer fees (effective 1 January 2027)

Channel   Amount                    Fee
mobile    0.01 to 1,000.00          free
mobile    1,000.01 to 10,000.00     0.25% of the amount, minimum 3.00, maximum 15.00
branch    0.01 to 50,000.00         5.00 + 0.10% of the amount

Notes
N1  Percentages are rounded to whole cents with round-half-to-even BEFORE the
    minimum and maximum are applied.
N2  Mobile transfers above 10,000.00 and branch transfers above 50,000.00 are
    refused. Amounts below 0.01 are refused. Other channels are refused.
\`\`\`

**Plain sentences**

1. When a mobile transfer is between 0.01 and 1,000.00, the fee must be 0.
2. When a mobile transfer is between 1,000.01 and 10,000.00, the fee must be 0.25% of the amount rounded half-to-even to the cent, but never below 3.00 and never above 15.00.
3. When a branch transfer is between 0.01 and 50,000.00, the fee must be 5.00 plus 0.10% of the amount rounded half-to-even to the cent.
4. When the amount is below 0.01, above the channel limit, or the channel is unknown, the transfer must be refused.

**Worked numbers** (all in cents)

| Channel | Amount | Percentage part | After rounding | Fee |
|---|---|---|---|---|
| mobile | 100000 | free band | none | 0 |
| mobile | 100001 | 250.0025 | 250 | 300 (minimum) |
| mobile | 140200 | 350.5 | 350 (half to even) | 350 |
| mobile | 600200 | 1500.5 | 1500 | 1500 |
| mobile | 1000000 | 2500 | 2500 | 1500 (maximum) |
| branch | 100500 | 100.5 | 100 (half to even) | 600 |
| branch | 101500 | 101.5 | 102 (half to even) | 602 |

## Your task

Implement \`transferFee(amountCents, channel)\` (Python: \`transfer_fee(amount_cents, channel)\`):

- return the fee in cents, as an integer;
- return \`null\` (Python: \`None\`) when the transfer must be refused (rule 4).

The tests check every band edge, both rounding directions, the minimum and maximum, and every refusal. Look at the
**Tests** tab: each test is a test case you could have derived from the matrix yourself.`,
      hints: [
        'Start with the refusals: amount below 1, unknown channel, and above 1000000 (mobile) or 5000000 (branch) all return null / None.',
        'The percentage part in cents is `amountCents * 25 / 10000` for mobile and `amountCents * 10 / 10000` for branch. Round it half to even first, then apply the minimum 300 and maximum 1500 (mobile only).',
        'Half to even in JavaScript: `const f = Math.floor(x); const d = x - f; if (d > 0.5) return f + 1; if (d < 0.5) return f; return f % 2 === 0 ? f : f + 1;` In Python, `round(x)` already does it.',
      ],
      starter: {
        javascript: `// Fee for an outgoing domestic transfer, following matrix FEE-DOM-01.
// amountCents: integer number of cents. channel: 'mobile' or 'branch'.
// Returns the fee in cents, or null when the transfer must be refused.
function transferFee(amountCents, channel) {
  // TODO 1: refuse (return null) amounts below 1 cent and unknown channels
  // TODO 2: mobile: refuse above 1000000, free up to 100000,
  //         otherwise 0.25% rounded half to even, then minimum 300 and maximum 1500
  // TODO 3: branch: refuse above 5000000, otherwise 500 + 0.10% rounded half to even
  return 0;
}

module.exports = { transferFee };
`,
        python: `def transfer_fee(amount_cents, channel):
    """Fee for an outgoing domestic transfer, following matrix FEE-DOM-01.

    amount_cents: integer number of cents. channel: "mobile" or "branch".
    Returns the fee in cents, or None when the transfer must be refused.
    """
    # TODO 1: refuse (return None) amounts below 1 cent and unknown channels
    # TODO 2: mobile: refuse above 1000000, free up to 100000,
    #         otherwise 0.25% rounded half to even, then minimum 300 and maximum 1500
    # TODO 3: branch: refuse above 5000000, otherwise 500 + 0.10% rounded half to even
    return 0
`,
      },
      tests: {
        javascript: `const { transferFee } = require('./solution');

describe('mobile: free band', () => {
  test('0.01 is free', () => { expect(transferFee(1, 'mobile')).toBe(0); });
  test('1,000.00 (top of the free band) is free', () => { expect(transferFee(100000, 'mobile')).toBe(0); });
});

describe('mobile: percentage band', () => {
  test('1,000.01 pays the minimum 3.00', () => { expect(transferFee(100001, 'mobile')).toBe(300); });
  test('1,200.00 is exactly 3.00', () => { expect(transferFee(120000, 'mobile')).toBe(300); });
  test('1,202.00: 300.5 cents rounds half to even, down to 300', () => { expect(transferFee(120200, 'mobile')).toBe(300); });
  test('1,206.00: 301.5 cents rounds half to even, up to 302', () => { expect(transferFee(120600, 'mobile')).toBe(302); });
  test('1,402.00: 350.5 cents rounds half to even, down to 350', () => { expect(transferFee(140200, 'mobile')).toBe(350); });
  test('1,403.00: 350.75 cents rounds to 351', () => { expect(transferFee(140300, 'mobile')).toBe(351); });
  test('6,000.00 is exactly the 15.00 maximum', () => { expect(transferFee(600000, 'mobile')).toBe(1500); });
  test('6,002.00 is capped at 15.00', () => { expect(transferFee(600200, 'mobile')).toBe(1500); });
  test('10,000.00 (the limit) is capped at 15.00', () => { expect(transferFee(1000000, 'mobile')).toBe(1500); });
});

describe('branch', () => {
  test('0.01 pays the flat 5.00', () => { expect(transferFee(1, 'branch')).toBe(500); });
  test('1,005.00: 100.5 cents rounds half to even, down to 100', () => { expect(transferFee(100500, 'branch')).toBe(600); });
  test('1,015.00: 101.5 cents rounds half to even, up to 102', () => { expect(transferFee(101500, 'branch')).toBe(602); });
  test('50,000.00 (the limit) pays 55.00, no cap', () => { expect(transferFee(5000000, 'branch')).toBe(5500); });
});

describe('refusals', () => {
  test('mobile above 10,000.00 is refused', () => { expect(transferFee(1000001, 'mobile')).toBeNull(); });
  test('branch above 50,000.00 is refused', () => { expect(transferFee(5000001, 'branch')).toBeNull(); });
  test('0.00 is refused', () => { expect(transferFee(0, 'mobile')).toBeNull(); });
  test('a negative amount is refused', () => { expect(transferFee(-500, 'branch')).toBeNull(); });
  test('an unknown channel is refused', () => { expect(transferFee(5000, 'atm')).toBeNull(); });
});
`,
        python: `import pytest

from solution import transfer_fee

CASES = [
    # mobile: free band
    (1, "mobile", 0),
    (100000, "mobile", 0),
    # mobile: percentage band, rounding, minimum and maximum
    (100001, "mobile", 300),
    (120000, "mobile", 300),
    (120200, "mobile", 300),
    (120600, "mobile", 302),
    (140200, "mobile", 350),
    (140300, "mobile", 351),
    (600000, "mobile", 1500),
    (600200, "mobile", 1500),
    (1000000, "mobile", 1500),
    # branch
    (1, "branch", 500),
    (100500, "branch", 600),
    (101500, "branch", 602),
    (5000000, "branch", 5500),
]


@pytest.mark.parametrize("amount, channel, fee", CASES)
def test_fee(amount, channel, fee):
    assert transfer_fee(amount, channel) == fee


@pytest.mark.parametrize("amount, channel", [
    (1000001, "mobile"),
    (5000001, "branch"),
    (0, "mobile"),
    (-500, "branch"),
    (5000, "atm"),
])
def test_refused(amount, channel):
    assert transfer_fee(amount, channel) is None
`,
      },
      solution: {
        javascript: `// Round half to even (banker's rounding) to a whole number.
function roundHalfEven(x) {
  const f = Math.floor(x);
  const d = x - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}

// Fee for an outgoing domestic transfer, following matrix FEE-DOM-01.
function transferFee(amountCents, channel) {
  if (amountCents < 1) return null;
  if (channel === 'mobile') {
    if (amountCents > 1000000) return null;
    if (amountCents <= 100000) return 0;
    const pct = roundHalfEven((amountCents * 25) / 10000);
    return Math.min(1500, Math.max(300, pct));
  }
  if (channel === 'branch') {
    if (amountCents > 5000000) return null;
    return 500 + roundHalfEven((amountCents * 10) / 10000);
  }
  return null;
}

module.exports = { transferFee };
`,
        python: `def transfer_fee(amount_cents, channel):
    """Fee for an outgoing domestic transfer, following matrix FEE-DOM-01."""
    if amount_cents < 1:
        return None
    if channel == "mobile":
        if amount_cents > 1000000:
            return None
        if amount_cents <= 100000:
            return 0
        pct = round(amount_cents * 25 / 10000)  # round() is half to even
        return min(1500, max(300, pct))
    if channel == "branch":
        if amount_cents > 5000000:
            return None
        return 500 + round(amount_cents * 10 / 10000)
    return None
`,
      },
    },

    quiz({
      id: 'limits-and-fx',
      title: 'Limits, FX Spreads and Interest Tiers',
      difficulty: 'medium',
      concept: 'matrices',
      blurb: 'Read limit tables, FX rate rules and interest matrices, and pick the boundary values that matter.',
      instructions: `# Limits, FX Spreads and Interest Tiers

The fee matrix was one kind of table. Banks have several more, and each one hides boundaries.

## Limit tables

A limit table says how much a customer may move: **per transaction**, **per day**, **per month**, often different
per channel and customer segment. The numbers are the easy part. The questions are in the details:

- Is "daily" a **calendar day** (which time zone?) or a **rolling 24 hours**?
- Which transactions **count** towards the limit: completed only, or pending too? Do failed and reversed ones count?
- What happens when a customer changes segment in the middle of a day?

## FX rates and spreads

Banks publish a **mid-market rate** and convert at a worse rate for the customer. The difference is the **spread**,
the bank's margin. A spec must say: in which direction the spread is applied, to how many decimals the rate is
rounded, how the converted amount is rounded, and how long a quoted rate stays valid.

## Interest and tax tables

Interest can be **tiered** (each part of the balance earns its own rate) or **banded** (the whole balance earns the rate
of the band it falls in): the same table read the two ways gives very different results. A spec must also give the
**day count** (ACT/365, ACT/360), when interest is rounded (daily or at month end) and any **withholding tax**.

## Worked example

\`\`\`text
LIM-02  Outgoing transfer limits
Segment    Per transfer   Per day     Per month
Standard   5,000.00       10,000.00   30,000.00
Premium    20,000.00      50,000.00   150,000.00
Day = calendar day, Europe/Berlin. Daily and monthly limits count completed and
pending outgoing transfers. Failed and cancelled transfers do not count.

FX-01  Customer rate for EUR to USD = mid rate x (1 - 0.50%), rounded to 4 decimals.
       The USD amount is rounded to cents, half to even.
\`\`\`

**Plain sentences**

1. When a Standard customer sends more than 5,000.00 in one transfer, the system must refuse it.
2. When a Standard customer's completed and pending transfers today (Berlin time) plus this one exceed 10,000.00, the system must refuse it.
3. When a transfer has failed or was cancelled, it must not use up any of the limit.
4. When EUR is converted to USD, the customer must get the mid rate reduced by 0.50%, rounded to 4 decimals.

**Worked FX numbers**: mid rate 1.0850, so customer rate = 1.0850 x 0.995 = 1.079575, rounded to 1.0796.
1,000.00 EUR becomes 1,079.60 USD.

**Test ideas**

| Type | Test | Expected |
|---|---|---|
| Boundary | Standard, single transfer 5,000.00 and 5,000.01 | Accepted, refused |
| Boundary | 9,000.00 sent today, then 1,000.00 and then 0.01 more | Accepted, refused |
| Counting | 9,000.00 pending today, then 1,000.01 | Refused (pending counts) |
| Counting | 9,000.00 failed today, then 5,000.00 | Accepted (failed does not count) |
| Time | 10,000.00 sent at 23:59 Berlin, 100.00 at 00:00 | Second one accepted (new day) |
| FX | 1,000.00 EUR at mid 1.0850 | 1,079.60 USD |

## Your task

Answer the questions on the right. Get a pencil: some of them need a short calculation.`,
      hints: [
        'Write down what has already been used before deciding whether the next request fits the limit.',
        'For FX, first decide whether the spread makes the customer\'s rate better or worse than the mid rate.',
      ],
      questions: [
        {
          q: 'A customer has already withdrawn 700.00 today. Which new withdrawals must be **approved**? (select all that apply)',
          docTitle: 'ATM Limits Table',
          doc: `| Card type | Daily ATM limit | Day definition | Notes |
|---|---|---|---|
| Debit classic | 1,000.00 | Calendar day, UTC | Amounts in multiples of 20.00. Failed withdrawals do not count. |`,
          options: ['280.00', '300.00', '320.00', '310.00'],
          answer: [0, 1],
          why: '700.00 + 280.00 = 980.00 and 700.00 + 300.00 = 1,000.00 (exactly the limit) are both within the limit and multiples of 20.00. 320.00 would make 1,020.00, over the limit. 310.00 is not a multiple of 20.00, so it is refused even though it fits under the limit.',
          hint: 'Check two rules for each amount: the total for the day and the multiple of 20.00.',
        },
        {
          q: 'What is the best question for the analyst about this limit?',
          docTitle: 'Online Banking FSD, section 8',
          doc: `**FR-LIM-01** The daily transfer limit is 10,000.00 per customer.`,
          options: [
            '"Can Premium customers have a higher limit?"',
            '"Is the day a calendar day (in which time zone) or a rolling 24 hours, and do pending, failed and reversed transfers count towards it?"',
            '"Is 10,000.00 a good number?"',
            '"Which colour is the limit warning?"',
          ],
          answer: 1,
          why: 'The number is clear; the counting is not. A calendar day in Berlin and a rolling 24 hours give different answers at 00:01, and the status question decides whether a failed transfer "uses up" a customer\'s limit. Both answers turn directly into test cases.',
          hint: 'The number is clear. What decides which transfers are added up?',
        },
        {
          q: 'A customer sends 500.00 GBP to be paid out in EUR. How much EUR does the recipient get?',
          docTitle: 'FX Pricing Rules',
          doc: `**FX-04** Customer rate for GBP to EUR = mid rate x (1 - spread). Spread for retail customers: 1.00%. The rate is rounded to 4 decimals. The EUR amount is rounded to cents, half to even.

Mid rate today: 1 GBP = 1.1700 EUR`,
          options: ['585.00 EUR', '579.15 EUR', '590.85 EUR', '579.00 EUR'],
          answer: 1,
          why: 'Customer rate = 1.1700 x 0.99 = 1.1583 (already 4 decimals). 500.00 x 1.1583 = 579.15 EUR. 585.00 ignores the spread, 590.85 applies it in the customer\'s favour, and 579.00 rounds to whole euros instead of cents.',
          hint: 'Calculate the customer rate first, then multiply. The spread should never make the customer better off than the mid rate.',
        },
        {
          q: 'An amount must be rounded to cents, **half to even**. Which statements are correct? (select all that apply)',
          options: [
            '2.345 becomes 2.34',
            '2.355 becomes 2.36',
            '2.3451 becomes 2.35',
            '2.345 becomes 2.35, because 5 always rounds up',
            '2.365 becomes 2.36',
          ],
          answer: [0, 1, 2, 4],
          why: 'Exact halves go to the even cent: 2.345 to 2.34 (4 is even), 2.355 to 2.36, 2.365 to 2.36. 2.3451 is more than halfway, so it rounds up normally to 2.35. "5 always rounds up" is the school rule, not banker\'s rounding.',
          hint: 'Only exact halves are special. Look at the digit before the 5: is it even or odd?',
        },
        {
          q: 'An account holds 15,000.00 all day. What is one day\'s interest according to this matrix?',
          docTitle: 'Savings Interest Matrix',
          doc: `| Balance tier | Annual rate |
|---|---|
| 0.00 to 10,000.00 | 1.00% |
| Above 10,000.00 | 2.00% |

Interest is **tiered**: each part of the balance earns the rate of its tier. Day count ACT/365. Daily interest is rounded to cents, half to even.`,
          options: ['0.41', '0.55', '0.82', '1.64'],
          answer: 1,
          why: 'Tiered: 10,000.00 x 1.00% = 100.00 a year, plus 5,000.00 x 2.00% = 100.00 a year, together 200.00 / 365 = 0.5479..., rounded to 0.55. 0.82 is what you get by reading it as banded (the whole 15,000.00 at 2.00%), a classic misreading that the word "tiered" rules out.',
          hint: 'Split the balance into the part in each tier before applying the rates.',
        },
        {
          q: 'Which test cases follow from this note? (select all that apply)',
          docTitle: 'Limits Table LIM-02, note 1',
          doc: `Daily and monthly limits count **completed and pending** outgoing transfers. **Failed and cancelled** transfers do not count. Standard daily limit: 10,000.00.`,
          options: [
            '9,000.00 pending today, then a 1,000.01 transfer: refused',
            '9,000.00 failed today, then a 5,000.00 transfer: accepted',
            '9,000.00 cancelled today, then a 1,000.01 transfer: accepted',
            '9,000.00 completed today, then a 1,000.00 transfer: accepted',
            'Pending transfers are hidden from the transaction list',
          ],
          answer: [0, 1, 2, 3],
          why: 'Each status in the note gets a test: pending counts (refused at 10,000.01 in total), failed and cancelled do not count, and completed plus 1,000.00 is exactly on the limit, so accepted. Whether pending transfers are shown in the list is a different requirement.',
          hint: 'Make one test per status the note mentions, and check the arithmetic of each.',
        },
      ],
    }),

    quiz({
      id: 'sequence-diagrams',
      title: 'Sequence Diagrams: Where Can It Fail?',
      difficulty: 'medium',
      concept: 'architecture',
      blurb: 'Read architecture and sequence diagrams for failure points: timeouts, retries, Kafka and MQ queues.',
      instructions: `# Sequence Diagrams: Where Can It Fail?

Architects describe how systems talk to each other in **architecture diagrams** (boxes and arrows: which systems exist)
and **sequence diagrams** (who sends what to whom, in which order). They are often written as text, in PlantUML or
Mermaid, so you will see them in pull requests and wikis.

Developers read a sequence diagram top to bottom as the happy path. Testers read **every arrow** and ask:

| Question about an arrow | What it finds |
|---|---|
| What if the message never arrives? | Missing timeout handling |
| What if the answer arrives **after** the timeout? | Late answers that are ignored, or applied twice |
| What if it arrives twice? | Consumers that are not idempotent: double postings |
| What if messages arrive out of order? | "Completed" processed before "created" |
| What if the receiver is down? | Lost messages, stuck statuses |
| What does the user see at this moment? | "Success" shown while the work is still pending |

## Synchronous and asynchronous

A solid arrow with an answer (\`->>\` then \`-->>\`) is a call that waits for a reply. A message published to **Kafka**
or an **MQ** queue is asynchronous: the sender continues straight away and someone processes it later. Queues usually
promise **at-least-once** delivery, which means the same message can be delivered twice, so every consumer must be
idempotent. Messages that keep failing go to a **dead-letter queue (DLQ)**.

## Worked example

\`\`\`text
sequenceDiagram
  App->>Gateway: POST /payments (Idempotency-Key)
  Gateway->>Payments: create payment
  Payments->>CoreBanking: reserve funds (timeout 3 s)
  CoreBanking-->>Payments: reserved
  Payments->>Kafka: publish payment.created
  Payments-->>App: 202 Accepted, status PENDING
  Kafka->>Fraud: payment.created
  Fraud->>Kafka: publish fraud.decision (APPROVE or REJECT)
  Kafka->>Payments: fraud.decision
  Payments->>SepaGateway: send credit transfer (retry 3 times, 2 s apart)
  SepaGateway-->>Payments: ACK
  Payments->>Notifications: payment completed
\`\`\`

**Plain sentences**

1. When the payment is accepted, the app must show it as **pending**, not completed: the money has only been reserved.
2. When core banking does not answer within 3 seconds, the payment service must stop waiting (and then do what? not drawn).
3. When the fraud service rejects the payment, the reservation must be released (not drawn either: ask).
4. When the SEPA gateway does not acknowledge, the payment service must retry 3 times, 2 seconds apart (and then?).

**Failure table** (the tester's version of the diagram)

| Arrow | Failure | Expected | Question |
|---|---|---|---|
| reserve funds | No answer in 3 s | Payment failed, nothing reserved | What if "reserved" arrives at 3.5 s? |
| payment.created | Delivered twice to Fraud | One fraud decision | Is Fraud idempotent? |
| fraud.decision | REJECT | Reservation released, customer told | Not drawn: which status and message? |
| send credit transfer | 3 retries fail | Payment marked failed, funds released | Not drawn: alert to operations? |
| payment completed | Notifications down | Payment still completed | Is the notification retried later? |

## Your task

Answer the questions on the right. They use new diagrams from the same bank.`,
      hints: [
        'Walk the diagram arrow by arrow and ask "what if this one fails?"',
        'Queues can deliver the same message more than once. Ask what that does to the data.',
      ],
      questions: [
        {
          q: 'Which failure points in this diagram are worth a test? (select all that apply)',
          docTitle: 'Card Top-up: sequence diagram',
          doc: `\`\`\`text
sequenceDiagram
  App->>Wallet: top up 50.00 from card
  Wallet->>PaymentGateway: authorise card (timeout 5 s)
  PaymentGateway-->>Wallet: authorised
  Wallet->>Ledger: credit wallet 50.00
  Wallet-->>App: top-up successful
\`\`\``,
          options: [
            'The gateway does not answer within 5 seconds',
            'The gateway answers "authorised" after the 5-second timeout',
            'The card is authorised but the ledger credit fails: the customer is charged without getting the money',
            'The app shows "successful" before the ledger credit is confirmed',
            'The app icon is the wrong colour',
          ],
          answer: [0, 1, 2, 3],
          why: 'Every arrow with a timeout or a state change is a failure point: no answer, a late answer, a half-finished flow (card charged, wallet not credited) and a premature success message. The app icon has nothing to do with this flow.',
          hint: 'Go through the arrows one at a time and imagine each one failing or arriving late.',
        },
        {
          q: 'In the payments diagram from the lesson, the app receives `202 Accepted, status PENDING`. What must the app show the customer?',
          options: [
            '"Payment completed"',
            'A pending state ("Payment is being processed"), updated to completed or failed when the final status is known',
            'Nothing until the notification arrives',
            'An error, because 202 is not 200',
          ],
          answer: 1,
          why: '202 means "accepted for processing", not "done": fraud checks and the SEPA transfer still follow. Showing "completed" at this point would be wrong whenever fraud rejects the payment. The test: make fraud reject, and check that the app never showed "completed".',
          hint: 'At the moment of the 202, which steps in the diagram have not happened yet?',
        },
        {
          q: 'Kafka delivers `payment.created` twice to the fraud service (at-least-once delivery). Which test checks the right thing?',
          options: [
            'Publish the same message twice and check that only one fraud decision is published and the payment is processed once',
            'Check that Kafka never delivers a message twice',
            'Publish two different payments and check both are processed',
            'Restart Kafka and check it starts',
          ],
          answer: 0,
          why: 'Duplicates are allowed by the queue\'s guarantee, so the system must tolerate them. The test injects a duplicate on purpose and checks the outcome: one decision, one payment. Expecting Kafka never to duplicate is testing a promise Kafka does not make.',
          hint: 'Who must handle the duplicate: the queue or the consumer?',
        },
        {
          q: 'Core banking replies "reserved" after 3.5 seconds, but the payment service gave up waiting at 3 seconds. What is the best question for the architect?',
          options: [
            '"Can we raise the timeout to 10 seconds?"',
            '"After a timeout, what happens to a reservation that core banking makes anyway: who releases or reconciles it, and what status does the payment get?"',
            '"Why is core banking slow?"',
            '"Is 3 seconds in the diagram a typo?"',
          ],
          answer: 1,
          why: 'A timeout does not cancel the work on the other side. Without a rule, the customer\'s money stays reserved for a payment the app reported as failed. The question asks for the missing compensation rule, which becomes a test: delay core banking to 3.5 s, then check the reservation is released and the status is consistent.',
          hint: 'The timeout ends the waiting. Does it also end what core banking is doing?',
        },
        {
          q: 'Which tests follow from this note? (select all that apply)',
          docTitle: 'Payments architecture: messaging notes',
          doc: `**MSG-07** Messages on queue PAY.SETTLE that fail processing are retried. After **5 failed attempts** the message is moved to the dead-letter queue PAY.SETTLE.DLQ and an alert is sent to the operations team.`,
          options: [
            'A message that always fails ends up in PAY.SETTLE.DLQ after the 5th attempt, and the alert is sent',
            'A message that fails 4 times and then succeeds is processed once and does not go to the DLQ',
            'A message in the DLQ is not lost: it can be inspected and replayed',
            'A message that fails once is moved to the DLQ immediately',
            'The queue name is written in capital letters',
          ],
          answer: [0, 1, 2],
          why: 'The boundary is 5 attempts: test 5 failures (DLQ plus alert) and 4 failures then success (processed once, no DLQ). The point of a DLQ is that nothing is lost, so check the message can be found and replayed. Moving after one failure contradicts the note, and the capitals are irrelevant.',
          hint: 'Find the number in the note and test either side of it, then think about what the DLQ is for.',
        },
        {
          q: 'You want to know whether it is the mobile app or the API gateway that retries a failed payment call. Which document do you check first?',
          options: [
            'The BRD',
            'The sequence diagram and architecture notes for the payment flow (with the API contract for any retry headers)',
            'The wireframes',
            'The test data guideline',
          ],
          answer: 1,
          why: 'Retries, timeouts and which component does what are architecture decisions, so they belong in the sequence diagram and its notes. The BRD and wireframes do not go to that level, and the answer matters: retries in two places can multiply into duplicate payments.',
          hint: 'Which document shows each component and the messages between them?',
        },
      ],
    }),

    quiz({
      id: 'incident-regression',
      title: 'Incident Reports into Regression Tests',
      difficulty: 'medium',
      concept: 'incidents',
      blurb: 'Read a production incident report and a defect log, and turn them into regression tests that stop a repeat.',
      instructions: `# Incident Reports into Regression Tests

When something breaks in production, the operations or SRE team writes an **incident report** (also called a
postmortem). Bugs found earlier are in the **defect log** (Jira or similar). Both are gold for a tester: they describe
real failures, with real triggers, that already cost real money. Every incident should leave behind at least one
**regression test**, so it can never happen again unnoticed.

## The parts of an incident report, and what to take from each

| Section | What it says | What the tester takes |
|---|---|---|
| Summary and impact | What customers saw, how many, how much money | Priority of the regression tests |
| Timeline | What happened when, how it was detected | Detection gaps: how could a check have found it sooner? |
| Trigger | The exact conditions that set it off | The steps and data of the regression test |
| Root cause | The defect in the code or config | Related places with the same weakness |
| Fix | What was changed | What to verify, and what the fix could break |
| Action items | Follow-up work | Tests or monitors assigned to QA |

## Worked example

\`\`\`text
INC-2291  Customers charged twice for one card payment (Severity 1)
Impact    412 customers debited twice, total 38,940.00, on 14 Nov 2026.
Timeline  18:02 mobile network outage in one region begins.
          18:40 first customer complaint. 20:15 incident declared.
Trigger   Customer taps Pay, the request times out on a weak connection, the
          customer taps Pay again.
Root cause The app generated a NEW Idempotency-Key on every tap, so the server
          treated the second tap as a new payment.
Fix       One key per payment attempt, reused on every retry and tap. Pay button
          disabled after the first tap until a final answer arrives.
\`\`\`

**Plain sentences**

1. When the customer taps Pay more than once for the same payment, only one payment must be made.
2. When a request times out and is retried, the retry must reuse the same Idempotency-Key.
3. When Pay has been tapped, the button must stay disabled until a final answer arrives.

**Regression tests**

| Test | Expected |
|---|---|
| Throttle the network so the request times out, tap Pay twice | One debit in the ledger |
| Inspect both requests in a proxy | Same Idempotency-Key on both |
| Tap Pay twice very fast on a good connection | Button disabled after the first tap, one debit |
| Kill the app during the payment, reopen, pay again | No double debit (does a new attempt get a new key? ask) |
| Two **different** 20.00 payments to the same shop, one minute apart | **Both** go through |

The last test guards against **over-correction**: a fix that blocks duplicates too eagerly would refuse a customer's
second, genuine coffee. A fix can create a new bug, so the regression set tests both sides.

Also notice the **timeline**: 38 minutes from the start to the first complaint, and over 2 hours until the incident
was declared. A monitor that alerts on "same card, same amount, same merchant within 60 seconds" would have caught it in
minutes. Suggesting such checks is part of a senior tester's job.

## Your task

Answer the questions on the right.`,
      hints: [
        'Take the steps from the trigger and the checks from the impact.',
        'A good regression set also checks that the fix did not break the legitimate case.',
      ],
      questions: [
        {
          q: 'Which regression test best captures this incident?',
          docTitle: 'Incident INC-3107',
          doc: `**Summary** ATM withdrawals debited twice after a switch failover.

**Trigger** The primary ATM switch failed over to the secondary while withdrawals were in progress.

**Root cause** The secondary switch did not know about withdrawals started on the primary and replayed them.

**Fix** In-flight withdrawals are now shared between both switches; the secondary skips any withdrawal it finds in the shared store.`,
          options: [
            'Withdraw 100.00 on a normal day and check one debit',
            'Start several withdrawals, force a failover from primary to secondary while they are in progress, then check each withdrawal is debited exactly once',
            'Restart the secondary switch at night when no one uses ATMs',
            'Check the ATM screen says "Please take your cash"',
          ],
          answer: 1,
          why: 'A regression test reproduces the **trigger** (failover during in-flight withdrawals) and checks the **impact** (exactly one debit each). A normal withdrawal or a quiet-time restart never exercises the condition that caused the incident.',
          hint: 'Use the trigger as your test steps.',
        },
        {
          q: 'From INC-2291 (double-tapping Pay), which tests belong in the regression set? (select all that apply)',
          options: [
            'Weak network: tap Pay, let it time out, tap again: one debit',
            'Check in a proxy that the retry carries the same Idempotency-Key as the first request',
            'Fast double tap on a good network: the button is disabled after the first tap',
            'Two genuine payments of the same amount to the same merchant, a minute apart: both succeed',
            'Change the app\'s language to French',
          ],
          answer: [0, 1, 2, 3],
          why: 'The set covers the trigger (timeout and second tap), the root cause (key reuse), the second part of the fix (disabled button) and over-correction (genuine repeat payments must still work). The language setting is unrelated.',
          hint: 'Cover the trigger, the root cause, each part of the fix, and what the fix must not break.',
        },
        {
          q: 'After the fix for INC-2291 the server rejects a payment when the same card paid the same amount to the same merchant in the last 10 minutes. Which test is now the most important?',
          options: [
            'Pay once and check it works',
            'Pay for two coffees of 3.20 at the same café five minutes apart: both must be accepted',
            'Pay with an expired card',
            'Pay 0.01',
          ],
          answer: 1,
          why: 'This fix deduplicates by business data instead of by idempotency key, so it will also block genuine repeat payments. The test shows the over-correction directly. Your report should suggest the key-based fix described in the incident instead.',
          hint: 'What legitimate customer behaviour looks exactly like a duplicate to this new rule?',
        },
        {
          q: 'The defect log of the last 6 months for the fees module shows these closed bugs. Where should you add regression tests first?',
          docTitle: 'Defect log: module FEES',
          doc: `| Bug | Title | Root cause |
|---|---|---|
| FEE-101 | Fee 0.01 too high for 1,202.00 | Math.round used instead of half-to-even |
| FEE-117 | Branch fee 0.01 too high for 1,005.00 | Half-up rounding used in the branch formula |
| FEE-130 | Mobile fee for exactly 1,000.00 not free | Band check used less-than instead of less-or-equal |
| FEE-142 | Statement shows fee 2.5 instead of 2.50 | Display formatting |`,
          options: [
            'The statement layout, because it is the most recent bug',
            'Rounding at exact halves and band edges in the fee calculation, because three of four bugs come from there',
            'Nowhere: the bugs are closed',
            'The login screen',
          ],
          answer: 1,
          why: 'Defects cluster. Three of the four root causes are rounding or boundary mistakes in the calculation, so more tests on exact halves (x.5 cents) and on every band edge are the best use of time. Closed bugs still tell you where the code is fragile.',
          hint: 'Group the bugs by root cause, not by date.',
        },
        {
          q: 'In INC-2291, 38 minutes passed between the start of the problem and the first complaint, and 2 more hours until the incident was declared. What should QA propose?',
          options: [
            'Nothing: detection is the operations team\'s job',
            'A monitoring check or scheduled query that alerts when the same card is debited the same amount by the same merchant within 60 seconds, plus a test that the alert fires',
            'Ask customers to complain faster',
            'Remove the Pay button during network outages',
          ],
          answer: 1,
          why: 'The timeline shows a detection gap: customers found the problem, not the bank. A check on the data catches the next occurrence in minutes, and testing the alert itself makes sure it really fires. Testers who read timelines improve monitoring, not only test suites.',
          hint: 'Read the timeline: who noticed the problem first?',
        },
        {
          q: 'Which section of an incident report gives you the **steps** of your regression test?',
          options: ['Impact', 'Trigger', 'Action items', 'The list of people who attended the review'],
          answer: 1,
          why: 'The trigger describes the exact conditions that set the failure off: those are the steps and the data of the regression test. The impact tells you what to check and how important it is; the action items tell you who does what next.',
          hint: 'Which section describes the conditions that set the failure off?',
        },
      ],
    }),

    // ============================================================ Advanced
    {
      id: 'aml-alerts',
      title: 'Compliance Rules: Missing AML Alerts',
      kind: 'mongo',
      difficulty: 'hard',
      concept: 'compliance',
      blurb: 'Read AML monitoring rules, then query MongoDB for transactions that should have raised an alert but did not.',
      instructions: `# Compliance Rules: Missing AML Alerts

Banks are regulated, and the regulations reach the tester through **compliance documents** written by the compliance
team (for anti-money laundering, the MLRO: Money Laundering Reporting Officer):

| Document | What it requires | Example rule |
|---|---|---|
| AML transaction monitoring rules | Suspicious activity raises an alert for an analyst, or blocks the payment | Every completed payment of 10,000.00 or more raises an alert |
| KYC / customer due diligence | Know who the customer is before and while serving them | No account becomes ACTIVE before identity is verified; high-risk customers are reviewed yearly |
| Sanctions screening | Never pay a sanctioned person or country | A beneficiary matching the sanctions list is blocked before the debit |
| GDPR | Personal data is minimised, protected and deleted on time | Marketing data is deleted 30 days after the customer asks |
| Regulatory reporting | The central bank receives exact reports on time | Suspicious activity reports are filed within the legal deadline |

## How compliance rules differ from other requirements

- **Missing an alert is a regulatory breach**, not a cosmetic bug. Fines are large and personal for the officers.
- **Too many alerts** is also a defect: analysts drown and real cases are missed. So test both directions.
- Rules are **exact**: "10,000.00 or more" means 10,000.00 itself must alert. Off-by-one bugs here are expensive.
- Every alert must be **auditable**: which rule fired, for which transaction, when. A test checks the record, not just a screen.

## Worked example

\`\`\`text
AML-R03  Large transaction: every COMPLETED transaction of 10,000.00 EUR or more
         (any type, incoming or outgoing) must raise an alert with rule AML-R03.
AML-R05  High-risk country: every COMPLETED outgoing transfer (type transfer_out)
         to a country on the high-risk list must raise an alert with rule
         AML-R05, whatever the amount. High-risk list: IR, KP, MM.
         A transaction that matches both rules must raise both alerts.
\`\`\`

**Plain sentences**

1. When a transaction is completed and its amount is 10,000.00 or more, the system must create an AML-R03 alert for it.
2. When an outgoing transfer to IR, KP or MM is completed, the system must create an AML-R05 alert for it, for any amount.
3. When a transaction matches both rules, the system must create one alert for each rule.
4. When a transaction is failed or pending, these rules do not apply (yet).

**Questions for compliance**

- Pending transactions: does the alert come when they complete, and who checks that it does?
- Is the amount compared before or after currency conversion for transactions in other currencies?

**Test ideas**: 10,000.00 exactly (alert) and 9,999.99 (no alert); incoming 20,000.00 (R03 applies to any type);
an outgoing 1.00 to IR (R05 applies to any amount); an incoming transfer from IR (R05 does not apply); a 15,000.00
transfer to KP (two alerts); a failed 50,000.00 transfer (no alert).

## The data

This exercise has its own database with two collections:

| Collection | Example document |
|---|---|
| \`transactions\` | \`{ _id: 'T-01', customerId: 'C-01', type: 'cash_deposit', amount: 12000, currency: 'EUR', counterpartyCountry: 'DE', status: 'completed', bookedAt: '...' }\` |
| \`alerts\` | \`{ _id: 'AL-1', txnId: 'T-01', rule: 'AML-R03', status: 'open', createdAt: '...' }\` |

\`type\` is one of cash_deposit, transfer_out, transfer_in, card_payment. \`status\` is completed, pending or failed.
All amounts are in EUR.

## Your task

Return every transaction that **should** have an alert for a rule but **has no alert for that rule**, as an array of
\`{ txnId, missingRule }\`, sorted by txnId then missingRule. Example shape:

\`\`\`js
[ { txnId: 'T-..', missingRule: 'AML-R03' }, { txnId: 'T-..', missingRule: 'AML-R05' } ]
\`\`\`

An alert only counts if it has the **right rule**: an AML-R03 alert does not satisfy AML-R05.

The starter already loads the alerts and checks rule AML-R03. Fill in the two filters and add the loop for AML-R05.
When you are done, look at the result and name the bug behind each line (a boundary bug, a rule applied to the wrong
types, a "first match wins" bug...). Bonus thought: T-10 has an alert it should not have. Which rule did the system get wrong?`,
      hints: [
        'Rule AML-R03 filter: `{ status: \'completed\', amount: { $gte: 10000 } }`. $gte, not $gt: 10,000.00 itself must alert.',
        'Rule AML-R05 filter: `{ status: \'completed\', type: \'transfer_out\', counterpartyCountry: { $in: HIGH_RISK } }`.',
        'Copy the AML-R03 loop for r05 and use \'AML-R05\' in both places. The expected result has 5 entries.',
      ],
      seedMongo: AML_MONGO,
      starter: {
        mongodb: `const HIGH_RISK = ['IR', 'KP', 'MM'];

// Rule AML-R03: completed transactions of 10,000.00 or more (any type).
const r03 = await db.collection('transactions')
  .find({ /* TODO 1: the AML-R03 condition */ })
  .toArray();

// Rule AML-R05: completed outgoing transfers to a high-risk country (any amount).
const r05 = await db.collection('transactions')
  .find({ /* TODO 2: the AML-R05 condition */ })
  .toArray();

const alerts = await db.collection('alerts').find({}).toArray();
const hasAlert = (txnId, rule) => alerts.some((a) => a.txnId === txnId && a.rule === rule);

const missing = [];
for (const t of r03) {
  if (!hasAlert(t._id, 'AML-R03')) missing.push({ txnId: t._id, missingRule: 'AML-R03' });
}
// TODO 3: the same loop for r05 and rule 'AML-R05'

missing.sort((a, b) => a.txnId.localeCompare(b.txnId) || a.missingRule.localeCompare(b.missingRule));
return missing;
`,
      },
      solution: `const HIGH_RISK = ['IR', 'KP', 'MM'];
const r03 = await db.collection('transactions')
  .find({ status: 'completed', amount: { $gte: 10000 } })
  .toArray();
const r05 = await db.collection('transactions')
  .find({ status: 'completed', type: 'transfer_out', counterpartyCountry: { $in: HIGH_RISK } })
  .toArray();
const alerts = await db.collection('alerts').find({}).toArray();
const hasAlert = (txnId, rule) => alerts.some((a) => a.txnId === txnId && a.rule === rule);
const missing = [];
for (const t of r03) {
  if (!hasAlert(t._id, 'AML-R03')) missing.push({ txnId: t._id, missingRule: 'AML-R03' });
}
for (const t of r05) {
  if (!hasAlert(t._id, 'AML-R05')) missing.push({ txnId: t._id, missingRule: 'AML-R05' });
}
missing.sort((a, b) => a.txnId.localeCompare(b.txnId) || a.missingRule.localeCompare(b.missingRule));
return missing;`,
    },

    quiz({
      id: 'security-standards',
      title: 'Security Standards: OWASP and PCI-DSS',
      difficulty: 'hard',
      concept: 'security',
      blurb: 'Read a bank security standard: card number masking, session timeouts, maker-checker, RBAC and injection.',
      instructions: `# Security Standards: OWASP and PCI-DSS

Security requirements rarely appear in user stories. They live in **security standards** owned by the information
security team, and they apply to every feature, whether or not the story mentions them. Two external standards
shape most of them:

- **OWASP** (the Open Worldwide Application Security Project) publishes the **Top 10** web risks (broken access control,
  injection, authentication failures...) and the **ASVS**, a detailed list of verifiable security requirements.
- **PCI-DSS** (Payment Card Industry Data Security Standard) applies wherever card data is stored, processed or sent:
  protect the card number (**PAN**), never keep the CVV after authorisation, encrypt card data, restrict and log access.

The bank turns these into its own numbered rules. Your job is to find the rules that apply to the feature you test.

## Where the testable rules hide

| Topic | Typical rule | Typical tests |
|---|---|---|
| Data display | Mask card numbers, account numbers | Screens, exports, e-mails, **logs** |
| Sessions | Idle timeout, absolute timeout, logout ends the session on the server | Boundaries in time; replay an old token |
| Access control (RBAC) | Who may do what, segregation of duties | Call the API directly as a role that must not |
| Input handling | Parameterised queries, output encoding | Injection and script payloads in every input |
| Encryption | TLS in transit, encryption at rest | Protocol versions, plain text in files and logs |

Security tests are mostly **negative tests**: they check that something does *not* happen. And they must be run below
the user interface: a hidden button is not access control if the API still accepts the call.

## Worked example

\`\`\`text
SEC-04  The full PAN must never be displayed or logged. Screens, logs and exports
        show at most the first 6 and the last 4 digits.
SEC-07  An online banking session ends after 5 minutes without activity, and in
        any case 30 minutes after login. Logout must invalidate the session on
        the server, not only in the browser.
SEC-11  Payments above 50,000.00 created by a user with the Maker role must be
        approved by a different user with the Checker role before they are sent.
SEC-15  All database access uses parameterised queries. User input is never
        concatenated into SQL.
\`\`\`

**Plain sentences**

1. When a card number is shown, logged or exported, at most its first 6 and last 4 digits may be visible.
2. When a session has had no activity for 5 minutes, or 30 minutes have passed since login, the session must end.
3. When a user logs out, the server must reject any later request that uses the old session.
4. When a payment above 50,000.00 is created, it must not be sent until a **different** user with the Checker role approves it.
5. When a user types anything into any field, it must be treated as data, never as part of a SQL command.

**Test ideas**

| Rule | Test | Expected |
|---|---|---|
| SEC-04 | Search the application log after a card payment | No 16-digit PAN anywhere |
| SEC-07 | Idle 4 min 50 s, then click | Still logged in |
| SEC-07 | Idle 5 min 10 s, then click | Login screen |
| SEC-07 | Log out, replay the old session cookie with an API call | 401 |
| SEC-11 | Maker creates 60,000.00 and calls the approve API for it | Refused (403) |
| SEC-11 | Exactly 50,000.00 | No approval needed ("above") |
| SEC-15 | Type a quote character and SQL fragments into the payee search | Normal "no results", no SQL error |

## Your task

Answer the questions on the right.`,
      hints: [
        'Security rules are mostly about what must NOT happen. Check every option against the exact numbers in the rule.',
        'Access control is only real if it is enforced on the server. Hiding a button proves nothing.',
      ],
      questions: [
        {
          q: 'Which of these comply with SEC-04? (select all that apply)',
          docTitle: 'Bank Security Standard, SEC-04',
          doc: `**SEC-04** The full PAN must never be displayed or logged. Screens, logs and exports show at most the first 6 and the last 4 digits; all other digits are replaced by a mask character.`,
          options: [
            'Card screen: `411111******1111`',
            'Statement: `************1111`',
            'Customer service screen: `41111111****1111`',
            'Application log: `payment ok pan=4111111111111111`',
            'CSV export: `4111 11XX XXXX 1111`',
          ],
          answer: [0, 1, 4],
          why: 'First 6 and last 4 is the maximum allowed, so showing fewer digits (only the last 4) is fine too, and spaces do not matter. Showing the first 8 digits exceeds the rule, and a full PAN in a log is the most common real-world violation: always search logs in your tests.',
          hint: 'Count the visible digits at the start and at the end of each value.',
        },
        {
          q: 'Which test cases follow from SEC-07? (select all that apply)',
          docTitle: 'Bank Security Standard, SEC-07',
          doc: `**SEC-07** An online banking session ends after 5 minutes without activity, and in any case 30 minutes after login. Logout must invalidate the session on the server, not only in the browser.`,
          options: [
            'Idle for 4 minutes 50 seconds, then open the accounts page: still logged in',
            'Idle for 5 minutes 10 seconds, then open the accounts page: back to the login screen',
            'Stay active by clicking every minute: the session still ends 30 minutes after login',
            'Log out, then send an API request with the old session cookie: rejected with 401',
            'Stay active: the session lasts as long as the user keeps clicking',
          ],
          answer: [0, 1, 2, 3],
          why: 'The rule has three parts and each needs a test: the idle timeout (just inside and just outside 5 minutes), the absolute 30-minute limit that activity cannot extend, and server-side logout (replaying the old cookie). The last option contradicts the absolute timeout.',
          hint: 'The rule contains two different timeouts and one logout requirement.',
        },
        {
          q: 'Which test cases check SEC-11 properly? (select all that apply)',
          docTitle: 'Bank Security Standard, SEC-11',
          doc: `**SEC-11** Payments above 50,000.00 created by a user with the Maker role must be approved by a different user with the Checker role before they are sent.`,
          options: [
            'A Maker creates a 60,000.00 payment and tries to approve it: refused',
            'A user who has both the Maker and the Checker role creates a 60,000.00 payment and approves it: refused',
            'A Maker creates a payment of exactly 50,000.00: sent without approval',
            'A Maker creates 60,000.00, a different Checker approves it: sent',
            'A Maker creates 40,000.00: it waits for approval',
          ],
          answer: [0, 1, 2, 3],
          why: '"A different user" is the heart of segregation of duties, so the test with one user holding both roles is the one most often missed. "Above 50,000.00" makes exactly 50,000.00 the boundary that does not need approval. 40,000.00 is below the threshold, so it must not wait.',
          hint: 'Read "different user" and "above" very literally.',
        },
        {
          q: 'Which tests belong in the access control test set for this matrix? (select all that apply)',
          docTitle: 'Branch System: role matrix',
          doc: `| Action | Teller | Supervisor | Auditor |
|---|---|---|---|
| View accounts | Yes | Yes | Yes |
| Create payment | Yes | Yes | No |
| Approve payment | No | Yes | No |
| Change customer limits | No | Yes | No |`,
          options: [
            'Log in as a Teller and call the approve-payment API directly: 403',
            'Log in as an Auditor and call the create-payment API directly: 403',
            'Log in as a Supervisor and change a customer limit: allowed',
            'Checking that the Approve button is hidden for Tellers is enough on its own',
            'Log in as a Teller and call the change-limits API with a Supervisor\'s customer ID in the body: 403',
          ],
          answer: [0, 1, 2, 4],
          why: 'Every "No" cell is a negative test that must be run against the API, not just the screen, and every "Yes" needs a positive test so you know the denial is not just "everything is broken". A hidden button does not stop someone who sends the request directly: that is OWASP\'s number one risk, broken access control.',
          hint: 'Ask of each option: would it catch a server that forgot to check the role?',
        },
        {
          q: 'You test SEC-15 on the payee search field. Which test and expected result are right?',
          options: [
            'Type `Anna` and expect a list of payees',
            'Type `\' OR \'1\'=\'1` and expect a normal "no payees found" (or only your own payees whose name literally matches), no database error message and no other customer\'s data',
            'Type `\' OR \'1\'=\'1` and expect the app to crash, which proves the input reached the database',
            'Leave the field empty and expect all payees',
          ],
          answer: 1,
          why: 'With parameterised queries the payload is just an odd name to search for, so the result is an ordinary empty (or literal) match. A database error, a crash, or other customers\' payees would all show that input is being concatenated into SQL. A crash is a failed test, not a passed one.',
          hint: 'If the input is treated purely as data, what does a search for that strange text return?',
        },
        {
          q: 'The security chapter of an FSD says only: "Sensitive data must be encrypted." What is the best question for the security architect?',
          options: [
            '"Is encryption important?"',
            '"Which fields count as sensitive, must they be encrypted in transit, at rest or both (including backups and logs), and which TLS versions and algorithms are allowed?"',
            '"Can we skip encryption in the test environment?"',
            '"Who invented encryption?"',
          ],
          answer: 1,
          why: 'The sentence names no fields, no place (network, database, backups, logs) and no standard. The question asks for all three, which turns one untestable sentence into checks such as "the IBAN column is not readable in a database dump" and "TLS 1.0 connections are refused".',
          hint: 'A good question turns the sentence into something you can verify field by field.',
        },
      ],
    }),

    {
      id: 'eod-accrual',
      title: 'End-of-Day Batch: Check the Interest Accrual',
      kind: 'sql',
      difficulty: 'hard',
      concept: 'batch',
      blurb: 'Read an end-of-day batch schedule, then write SQL that finds wrong, missing and double interest accruals.',
      instructions: `# End-of-Day Batch: Check the Interest Accrual

Much of a bank's work does not happen when the customer taps a button. It happens at night, in the **end-of-day (EOD)
batch**: a chain of jobs that settles the day's transactions, accrues interest, produces reports and moves the bank to the
next **business date**. The batch schedule (a runbook or scheduler definition) is written by the batch operations team
and the developers of each job.

## Where the testable rules hide

- **Order and dependencies**: a job may only start when the jobs it depends on have finished successfully.
- **Cut-off**: transactions after the cut-off belong to the next business date, even if the calendar day is the same.
- **Business date versus calendar date**: on Saturday the business date may still be Friday's, or already Monday's.
- **Formulas**: interest, fees and charges computed by the batch, with their rounding.
- **Restartability**: a failed job is rerun. A rerun must not post anything twice.
- **Calendars**: weekends, holidays, month end, year end, leap years.

## Worked example

\`\`\`text
EOD schedule, retail savings (times Europe/Berlin)

Step  Time   Job          Depends on   Rule
1     22:00  CUTOFF       none         Transactions after 22:00:00 get the next business date
2     22:05  SETTLE       CUTOFF       Card transactions authorised 3 or more days ago are settled
3     22:30  ACCRUE_INT   SETTLE       For every ACTIVE savings account: daily interest =
                                       closing balance x annual rate / 365, rounded to cents.
                                       Closed accounts accrue nothing. One accrual per account
                                       per business date, even if the job is rerun.
4     23:00  LEDGER_ROLL  ACCRUE_INT   The business date moves to the next business day
\`\`\`

**Plain sentences**

1. When a transaction is made at 22:00:00 or later, it must get the next business date.
2. When SETTLE has not finished successfully, ACCRUE_INT must not start.
3. When ACCRUE_INT runs, each active account must get exactly one accrual for the business date, equal to balance x rate / 365 rounded to cents; closed accounts get none.
4. When ACCRUE_INT is rerun for the same business date, it must not create a second accrual.

**Questions for the batch team**

- In a leap year, is the divisor still 365 (the schedule says so, but some products use 366)?
- Saturday and Sunday: is interest accrued for each calendar day, or three days at once on Friday's run?

**Test ideas**

| Test | Expected |
|---|---|
| Payment at 21:59:59 and one at 22:00:00 | Today's and the next business date |
| Make SETTLE fail | ACCRUE_INT and LEDGER_ROLL do not start |
| Run ACCRUE_INT twice for the same date | One accrual per account |
| Account with balance 0.00 | Accrual 0.00, or none: both are fine |
| Closed account | No accrual |
| After the batch, compare every accrual with the formula | Query below |

The last test is the one a tester runs after every EOD: instead of checking three accounts by hand, compute what
**every** account should have received and compare it with what was booked.

## The data

This exercise has its own database:

| Table | Columns |
|---|---|
| \`savings_accounts\` | id, customer, status (active or closed), closing_balance, annual_rate (0.0200 means 2.00%) |
| \`interest_accruals\` | id, account_id, business_date, amount, job_run_id (EOD-1130-2 is a rerun) |

\`interest_accruals\` also contains rows from the previous business date, 2026-11-29.

## Your task

Check the accruals booked for business date **2026-11-30**. Return one row for every account where the expected accrual
differs from the total booked for that date, with the columns **account_id, expected_amount, booked_amount**, sorted by
account_id. Show 0.00 (not NULL) when nothing was booked.

- expected_amount: \`ROUND(closing_balance * annual_rate / 365, 2)\` for active accounts, \`0.00\` for closed ones.
- booked_amount: the sum of that account's accruals **for 2026-11-30 only**.

PostgreSQL's ROUND rounds halves away from zero, not half to even; none of today's values is exactly half a cent, so it
gives the right answer here. When you are done, name the bug behind each row of your result.`,
      hints: [
        'TODO 1: `CASE WHEN status = \'active\' THEN ROUND(closing_balance * annual_rate / 365, 2) ELSE 0.00 END AS expected_amount`.',
        'TODO 2: inside the booked CTE add `WHERE business_date = DATE \'2026-11-30\'` before GROUP BY. Without it, yesterday\'s rows are added in.',
        'TODO 3: `WHERE e.expected_amount <> COALESCE(b.booked_amount, 0.00)` before ORDER BY. The expected result has 5 rows.',
      ],
      seedSql: ACCRUAL_SQL,
      starter: {
        sql: `-- Interest accrual check for business date 2026-11-30.
WITH expected AS (
  -- TODO 1: closed accounts must accrue 0.00
  --         (CASE WHEN status = 'active' THEN ... ELSE 0.00 END)
  SELECT id AS account_id,
         ROUND(closing_balance * annual_rate / 365, 2) AS expected_amount
  FROM savings_accounts
),
booked AS (
  SELECT account_id, SUM(amount) AS booked_amount
  FROM interest_accruals
  -- TODO 2: only count the accruals of business date 2026-11-30
  GROUP BY account_id
)
SELECT e.account_id,
       e.expected_amount,
       COALESCE(b.booked_amount, 0.00) AS booked_amount
FROM expected e
LEFT JOIN booked b ON b.account_id = e.account_id
-- TODO 3: keep only the accounts where expected and booked differ
ORDER BY e.account_id;
`,
      },
      solution: `WITH expected AS (
  SELECT id AS account_id,
         CASE WHEN status = 'active' THEN ROUND(closing_balance * annual_rate / 365, 2) ELSE 0.00 END AS expected_amount
  FROM savings_accounts
),
booked AS (
  SELECT account_id, SUM(amount) AS booked_amount
  FROM interest_accruals
  WHERE business_date = DATE '2026-11-30'
  GROUP BY account_id
)
SELECT e.account_id,
       e.expected_amount,
       COALESCE(b.booked_amount, 0.00) AS booked_amount
FROM expected e
LEFT JOIN booked b ON b.account_id = e.account_id
WHERE e.expected_amount <> COALESCE(b.booked_amount, 0.00)
ORDER BY e.account_id;`,
      ordered: true,
    },

    quiz({
      id: 'spec-pack-capstone',
      title: 'Capstone: Review a Spec Pack',
      difficulty: 'hard',
      concept: 'capstone',
      blurb: 'Read a whole spec pack for one feature, find the gaps in its traceability matrix and review its test cases.',
      instructions: `# Capstone: Review a Spec Pack

On a real project a feature does not arrive as one document. It arrives as a **spec pack**: a BRD line, a user story,
a wireframe, an API contract, a limits table, a compliance rule and a batch schedule, each written by a different
person. The senior tester's job is to read them **together**: find where they contradict each other, where none of them
says anything, and whether the test cases really cover them.

## The traceability matrix

A **traceability matrix** lists every requirement and the test cases that cover it, with their latest result. Read it
row by row and ask:

- Does every requirement have at least one test? An empty row is a gap.
- Does every requirement have **negative and boundary** tests, not just one happy path?
- Does every enum value, every status, every role have a test?
- Is every test linked to a requirement? A test that traces to nothing may be testing something nobody asked for.

## Reviewing a test case

| Good test case | Weak test case |
|---|---|
| One clear objective | "Check that everything works" |
| Exact test data (amount, account, dates) | "Create a standing order" |
| Specific, observable expected result | "Works correctly" |
| Linked to a requirement ID | No link |
| Can run on its own | Depends on the previous test's leftovers |

## Worked example: the standing orders spec pack

\`\`\`text
BRD    BR-40   Customers can set up standing orders (repeating transfers) in the app.
STORY  SO-12   As a customer, I want a transfer to repeat automatically, so that I
               never pay my rent late.
       AC1  Given a valid IBAN, When I create a monthly standing order of 1.00 to
            10,000.00 starting tomorrow or later, Then it is saved as ACTIVE.
       AC2  Given an ACTIVE standing order, When its execution date comes, Then
            the transfer is made in that business date's EOD batch.
       AC3  Given an execution date on a weekend or holiday, Then the transfer is
            made on the next business day.
UI     Amount: 1.00 to 10,000.00, error "Enter an amount between 1.00 and 10,000.00".
API    POST /v1/standing-orders  required [iban, amount, frequency, startDate]
       frequency enum [WEEKLY, MONTHLY]
LIMITS LIM-02  Standard customers: at most 5,000.00 per transfer.
AML    AML-R03 Every completed payment of 10,000.00 or more raises an alert.
\`\`\`

**Reading the pack together**

1. AC1 and the UI allow standing orders up to 10,000.00, but LIM-02 limits Standard customers to 5,000.00 per transfer: a **conflict**. Is an 8,000.00 standing order refused when it is created, or does it fail every month when it runs?
2. The API allows WEEKLY, but the story only talks about monthly orders: a **gap** in the story, or an unwanted extra in the API.
3. AC2 says "its execution date comes", but no document says what happens on the 31st in a 30-day month: **nobody** specified it.
4. A 10,000.00 standing order from a Premium customer will trigger AML-R03 every month: the compliance rule applies even though the story never mentions it.

Each of these becomes either a question for the product owner or a test case, and usually both.

## Your task

Answer the questions on the right. They all use this spec pack.`,
      hints: [
        'Read the documents against each other: the same number or value may appear in two places with different rules.',
        'A matrix row with only one happy-path test is a gap too.',
      ],
      questions: [
        {
          q: 'Which gaps does this traceability matrix show? (select all that apply)',
          docTitle: 'Standing orders: traceability matrix',
          doc: `| Requirement | Test cases | Latest result |
|---|---|---|
| SO-12 AC1 | TC-01 create 500.00 monthly; TC-02 amount 10,000.01 refused | Pass |
| SO-12 AC2 | TC-03 executes on its date | Pass |
| SO-12 AC3 | none | not run |
| UI amount field | TC-02 | Pass |
| API frequency enum | TC-01 (MONTHLY) | Pass |
| AML-R03 | none | not run |`,
          options: [
            'AC3 (weekend and holiday execution) has no test at all',
            'AML-R03 has no test, although large standing orders will trigger it',
            'The API enum is only tested with MONTHLY: no test for WEEKLY or for an invalid value',
            'The lower amount boundary (0.99 refused, 1.00 accepted) is not tested',
            'AC2 is fully covered by TC-03, including a failed execution',
          ],
          answer: [0, 1, 2, 3],
          why: 'Two rows are empty (AC3, AML-R03), one enum has only one of its values tested and no invalid value, and the amount range is tested at the top only. TC-03 covers the happy path of AC2, but nothing covers an execution that fails (insufficient funds, limit exceeded), so AC2 is not fully covered either.',
          hint: 'Look for empty rows first, then for rows tested only on one side or with one value.',
        },
        {
          q: 'What is wrong with this test case? (select all that apply)',
          docTitle: 'Test case TC-07',
          doc: `**Title:** Standing order works
**Requirement:** none
**Precondition:** none
**Steps:** 1. Create a standing order. 2. Wait for it to run. 3. Check the statement, the notification and the AML alert.
**Expected result:** Works correctly.`,
          options: [
            'The expected result is not observable: "works correctly" cannot be passed or failed objectively',
            'There is no test data: amount, IBAN, frequency, start date and customer segment are missing',
            'It checks several unrelated things in one test, so a failure will not tell you what broke',
            'It is not linked to any requirement',
            'It has three steps, and test cases must have exactly one step',
          ],
          answer: [0, 1, 2, 3],
          why: 'TC-07 fails almost every review criterion: vague expected result, no data, several objectives (statement, notification and AML are different requirements and need separate tests) and no traceability. Three steps is perfectly fine: the number of steps is not a quality criterion.',
          hint: 'Go through the "good test case" table from the lesson one row at a time.',
        },
        {
          q: 'A Standard customer creates a standing order of 8,000.00. AC1 and the UI allow it; LIM-02 limits Standard customers to 5,000.00 per transfer. What is the best question for the product owner?',
          options: [
            '"Which document is right?"',
            '"Should creating a standing order check the customer\'s per-transfer limit? If a Standard customer enters 8,000.00, is it refused at creation with a message, or accepted and then refused at every execution, and what does the customer see then?"',
            '"Can we raise LIM-02 to 10,000.00?"',
            '"Is 8,000.00 a common amount?"',
          ],
          answer: 1,
          why: 'The question names the exact case, offers the two possible behaviours and asks what the customer sees, so the answer becomes a test straight away. "Which document is right?" invites a vague answer, and changing the limit is a business decision outside the question.',
          hint: 'A good question about a conflict names a concrete case and the possible behaviours.',
        },
        {
          q: 'A monthly standing order starts on 31 January. Where do you find what happens in February, April, June...?',
          options: [
            'In AC2 of the story',
            'In the API contract',
            'In the EOD batch schedule',
            'Nowhere in the pack: ask the product owner, and get the answer added as an acceptance criterion with its own tests',
          ],
          answer: 3,
          why: 'None of the documents covers months that are shorter than the start day. Typical answers are "last day of the month" or "1st of the next month", and each needs tests (30-day months, February, February in a leap year). Spotting what is missing from every document is the most valuable reading skill of all.',
          hint: 'Check each document in the pack for a word about month lengths.',
        },
        {
          q: 'A Premium customer has a monthly standing order of 10,000.00. Which test cases follow from AML-R03 ("every completed payment of 10,000.00 or more raises an alert")? (select all that apply)',
          options: [
            'The execution of a 10,000.00 standing order raises an AML-R03 alert',
            'A 9,999.99 standing order execution raises no alert',
            'An execution that fails for insufficient funds raises no alert, because only completed payments count',
            'Each monthly execution raises its own alert, not only the first one',
            'Creating the standing order (before any money moves) raises an alert',
          ],
          answer: [0, 1, 2, 3],
          why: 'The rule speaks about completed payments, so it applies to each execution: the boundary (10,000.00 and 9,999.99), the failed execution (no alert) and every repetition. Creating the order moves no money, so the rule does not apply to it. If compliance wants an alert at creation too, that is a new rule they must write down.',
          hint: 'The rule is about completed payments. When does a standing order produce one?',
        },
        {
          q: 'Two more documents arrive with the pack. Which reading is correct?',
          docTitle: 'Data protection and AML retention',
          doc: `**GDPR-07** When a customer closes their account and asks for erasure, their personal data must be deleted within 30 days, except data the bank is required by law to keep.

**AML-09** Records of transactions, including standing orders, must be kept for 5 years after the end of the customer relationship.`,
          options: [
            'Everything about the customer, including transaction records, must be deleted within 30 days',
            'Nothing can be deleted for 5 years',
            'Data not covered by a legal duty (for example marketing preferences) must be deleted within 30 days; transaction and standing order records must be kept for 5 years, and the tests check both sides',
            'The two rules contradict each other, so neither can be tested',
          ],
          answer: 2,
          why: 'GDPR-07 contains its own exception ("except data the bank is required by law to keep") and AML-09 is such a law. Read together, they give two tests: after an erasure request, marketing and other optional data are gone within 30 days, and the transaction history is still there (ideally with restricted access) for 5 years.',
          hint: 'Look for the exception inside GDPR-07 and ask which rule fills it.',
        },
      ],
    }),
  ],
};
