'use strict';
const { quiz } = require('../quiz');

/*
 * PocketBank: a mobile banking app for iOS and Android.
 * The learner tests it as a mobile QA engineer: plan (devices, risks, criteria),
 * design (mobile test cases, transfer-limit boundaries), execute (PostgreSQL ledger
 * and transfers, MongoDB sessions, push and crash logs) and report (bug reports,
 * release recommendation for the app stores).
 *
 * Planted data defects
 *   PostgreSQL
 *   - ACC-103 balance is 1155.00 but its transactions add up to 1105.00 (a refund counted twice)
 *   - transfers 1004 and 1005 share client_ref ios-a2: one double tap, two transfers, money taken twice
 *   - ACC-102 sent 600.00 + 550.00 = 1150.00 on 2026-11-14 with a 1000.00 daily limit
 *   MongoDB
 *   - device_sessions S-04 and S-06 have a loggedOutAt time but are still active
 *   - push_notifications N-03 and N-10 say "Money sent" for transfers that failed
 *   - app_events: 6 of 9 crashes are on Android 14 (TransferConfirm screen, rotation)
 */

// ------------------------------------------------------------------ PostgreSQL dataset
const seedSql = `
CREATE TABLE accounts (
  id text PRIMARY KEY,
  customer text NOT NULL,
  type text NOT NULL,
  currency text NOT NULL,
  balance numeric(10,2) NOT NULL
);
CREATE TABLE daily_limits (
  account_id text PRIMARY KEY REFERENCES accounts(id),
  max_per_day numeric(10,2) NOT NULL
);
CREATE TABLE transfers (
  id int PRIMARY KEY,
  from_account text NOT NULL REFERENCES accounts(id),
  payee text NOT NULL,
  amount numeric(10,2) NOT NULL,
  client_ref text NOT NULL,
  channel text NOT NULL,
  created_at timestamp NOT NULL,
  status text NOT NULL
);
CREATE TABLE transactions (
  id int PRIMARY KEY,
  account_id text NOT NULL REFERENCES accounts(id),
  posted_on date NOT NULL,
  amount numeric(10,2) NOT NULL,
  description text NOT NULL,
  transfer_id int REFERENCES transfers(id)
);

INSERT INTO accounts VALUES
  ('ACC-101', 'Maria Lopez', 'checking', 'EUR', 1396.71),
  ('ACC-102', 'Tom Becker', 'checking', 'EUR', 481.25),
  ('ACC-103', 'Aisha Khan', 'checking', 'EUR', 1155.00),
  ('ACC-104', 'Jonas Weber', 'checking', 'EUR', 1700.00),
  ('ACC-105', 'Lea Martin', 'checking', 'EUR', 1064.80);

INSERT INTO daily_limits VALUES
  ('ACC-101', 1000.00),
  ('ACC-102', 1000.00),
  ('ACC-103', 500.00),
  ('ACC-104', 2500.00),
  ('ACC-105', 1000.00);

INSERT INTO transfers VALUES
  (1001, 'ACC-101', 'Landlord GmbH', 750.00, 'ios-a1', 'ios', '2026-11-02 09:15:00', 'completed'),
  (1002, 'ACC-102', 'Anna Becker', 120.00, 'and-b1', 'android', '2026-11-03 18:40:00', 'completed'),
  (1003, 'ACC-104', 'Car Rental Ltd', 300.00, 'and-c1', 'android', '2026-11-05 12:00:00', 'failed'),
  (1004, 'ACC-101', 'Paul Meyer', 85.50, 'ios-a2', 'ios', '2026-11-10 20:05:11', 'completed'),
  (1005, 'ACC-101', 'Paul Meyer', 85.50, 'ios-a2', 'ios', '2026-11-10 20:05:13', 'completed'),
  (1006, 'ACC-102', 'Electro Store', 600.00, 'and-b2', 'android', '2026-11-14 10:20:00', 'completed'),
  (1007, 'ACC-102', 'Electro Store', 550.00, 'and-b3', 'android', '2026-11-14 10:31:00', 'completed'),
  (1008, 'ACC-103', 'Gym Club', 45.00, 'ios-k1', 'ios', '2026-11-15 07:30:00', 'completed'),
  (1009, 'ACC-105', 'Lea Savings', 400.00, 'and-l1', 'android', '2026-11-16 08:00:00', 'completed'),
  (1010, 'ACC-105', 'City Utilities', 600.00, 'and-l2', 'android', '2026-11-16 19:45:00', 'completed'),
  (1011, 'ACC-104', 'Car Rental Ltd', 300.00, 'and-c2', 'android', '2026-11-05 12:03:00', 'completed'),
  (1012, 'ACC-103', 'Mum', 400.00, 'ios-k2', 'ios', '2026-11-20 13:10:00', 'failed'),
  (1013, 'ACC-103', 'Mum', 400.00, 'ios-k3', 'ios', '2026-11-20 13:12:00', 'completed');

INSERT INTO transactions VALUES
  (1, 'ACC-101', '2026-11-01', 2400.00, 'Salary', NULL),
  (2, 'ACC-101', '2026-11-02', -750.00, 'Transfer to Landlord GmbH', 1001),
  (3, 'ACC-101', '2026-11-06', -62.30, 'Card: SuperMarket', NULL),
  (4, 'ACC-101', '2026-11-10', -85.50, 'Transfer to Paul Meyer', 1004),
  (5, 'ACC-101', '2026-11-10', -85.50, 'Transfer to Paul Meyer', 1005),
  (6, 'ACC-101', '2026-11-18', -19.99, 'Card: StreamFlix', NULL),
  (7, 'ACC-102', '2026-11-01', 1800.00, 'Salary', NULL),
  (8, 'ACC-102', '2026-11-03', -120.00, 'Transfer to Anna Becker', 1002),
  (9, 'ACC-102', '2026-11-14', -600.00, 'Transfer to Electro Store', 1006),
  (10, 'ACC-102', '2026-11-14', -550.00, 'Transfer to Electro Store', 1007),
  (11, 'ACC-102', '2026-11-21', -48.75, 'Card: Pharmacy', NULL),
  (12, 'ACC-103', '2026-11-01', 1500.00, 'Salary', NULL),
  (13, 'ACC-103', '2026-11-15', -45.00, 'Transfer to Gym Club', 1008),
  (14, 'ACC-103', '2026-11-20', -400.00, 'Transfer to Mum', 1013),
  (15, 'ACC-103', '2026-11-22', 50.00, 'Refund: Gym Club', NULL),
  (16, 'ACC-104', '2026-11-01', 3200.00, 'Salary', NULL),
  (17, 'ACC-104', '2026-11-05', -300.00, 'Transfer to Car Rental Ltd', 1011),
  (18, 'ACC-104', '2026-11-12', -1200.00, 'Standing order: Rent', NULL),
  (19, 'ACC-105', '2026-11-01', 2100.00, 'Salary', NULL),
  (20, 'ACC-105', '2026-11-16', -400.00, 'Transfer to Lea Savings', 1009),
  (21, 'ACC-105', '2026-11-16', -600.00, 'Transfer to City Utilities', 1010),
  (22, 'ACC-105', '2026-11-25', -35.20, 'Card: Bakery', NULL);
`;

const SQL_TABLES = `**PocketBank tables (PostgreSQL)**

| Table | Columns |
|---|---|
| \`accounts\` | id, customer, type, currency, balance (what the app shows on the home screen) |
| \`daily_limits\` | account_id, max_per_day (the most an account may send in one day) |
| \`transfers\` | id, from_account, payee, amount, client_ref (one id per tap on Send), channel (ios or android), created_at, status (completed or failed) |
| \`transactions\` | id, account_id, posted_on, amount (positive = money in, negative = money out), description, transfer_id |`;

// ------------------------------------------------------------------ MongoDB dataset
const session = (_id, customer, accountId, platform, os, device, loginMethod, startedAt, loggedOutAt, active) => ({
  _id, customer, accountId, platform, os, appVersion: '3.2.0', device, loginMethod, startedAt, loggedOutAt, active,
});
const push = (_id, accountId, type, transferId, transferStatus, platform, sentAt, title) => ({
  _id, accountId, type, transferId, transferStatus, platform, sentAt, title, opened: false,
});
const crash = (n, platform, os, device, screen, error, at) => ({
  _id: `E-${String(n).padStart(2, '0')}`, type: 'crash', platform, os, appVersion: '3.2.0', device, screen, error, at,
});
// App starts per OS: the app is used on every version, the crashes are not spread evenly.
const STARTS = [
  ['android', 'Android 14', 'Galaxy S23', 5], ['ios', 'iOS 18', 'iPhone 15', 5], ['ios', 'iOS 17', 'iPhone 13', 3],
  ['android', 'Android 13', 'Galaxy A14', 3], ['android', 'Android 15', 'Pixel 8', 2], ['android', 'Android 12', 'Redmi Note 10', 2],
  ['ios', 'iOS 16', 'iPhone SE', 1],
];
const starts = [];
for (const [platform, os, device, count] of STARTS) {
  for (let i = 0; i < count; i++) {
    const n = 10 + starts.length;
    starts.push({ _id: `E-${n}`, type: 'app_start', platform, os, appVersion: '3.2.0', device, screen: 'Launch', error: null, at: `2026-11-${String(10 + i).padStart(2, '0')}T08:${String(n).padStart(2, '0')}:00Z` });
  }
}

const seedMongo = {
  device_sessions: [
    session('S-01', 'Maria Lopez', 'ACC-101', 'ios', 'iOS 18', 'iPhone 15', 'face_id', '2026-11-10T19:58:00Z', '2026-11-10T20:12:00Z', false),
    session('S-02', 'Tom Becker', 'ACC-102', 'android', 'Android 14', 'Galaxy S23', 'fingerprint', '2026-11-14T10:15:00Z', '2026-11-14T10:40:00Z', false),
    session('S-03', 'Aisha Khan', 'ACC-103', 'ios', 'iOS 17', 'iPhone 13', 'pin', '2026-11-20T13:05:00Z', null, false),
    session('S-04', 'Jonas Weber', 'ACC-104', 'android', 'Android 14', 'Galaxy S23', 'pin', '2026-11-05T11:55:00Z', '2026-11-05T12:10:00Z', true),
    session('S-05', 'Lea Martin', 'ACC-105', 'android', 'Android 13', 'Galaxy A14', 'fingerprint', '2026-11-16T07:55:00Z', '2026-11-16T08:05:00Z', false),
    session('S-06', 'Maria Lopez', 'ACC-101', 'ios', 'iOS 18', 'iPhone 15', 'pin', '2026-11-18T09:00:00Z', '2026-11-18T09:03:00Z', true),
    session('S-07', 'Tom Becker', 'ACC-102', 'android', 'Android 15', 'Pixel 8', 'fingerprint', '2026-11-21T18:00:00Z', '2026-11-21T18:20:00Z', false),
    session('S-08', 'Aisha Khan', 'ACC-103', 'ios', 'iOS 16', 'iPhone SE', 'touch_id', '2026-11-22T08:30:00Z', null, true),
    session('S-09', 'Lea Martin', 'ACC-105', 'android', 'Android 12', 'Redmi Note 10', 'pin', '2026-11-25T12:00:00Z', '2026-11-25T12:30:00Z', false),
  ],
  push_notifications: [
    push('N-01', 'ACC-101', 'transfer_sent', 1001, 'completed', 'ios', '2026-11-02T09:15:04Z', 'Money sent: 750.00 EUR to Landlord GmbH'),
    push('N-02', 'ACC-102', 'transfer_sent', 1002, 'completed', 'android', '2026-11-03T18:40:03Z', 'Money sent: 120.00 EUR to Anna Becker'),
    push('N-03', 'ACC-104', 'transfer_sent', 1003, 'failed', 'android', '2026-11-05T12:00:05Z', 'Money sent: 300.00 EUR to Car Rental Ltd'),
    push('N-04', 'ACC-104', 'transfer_sent', 1011, 'completed', 'android', '2026-11-05T12:03:04Z', 'Money sent: 300.00 EUR to Car Rental Ltd'),
    push('N-05', 'ACC-101', 'transfer_sent', 1004, 'completed', 'ios', '2026-11-10T20:05:14Z', 'Money sent: 85.50 EUR to Paul Meyer'),
    push('N-06', 'ACC-101', 'transfer_sent', 1005, 'completed', 'ios', '2026-11-10T20:05:16Z', 'Money sent: 85.50 EUR to Paul Meyer'),
    push('N-07', 'ACC-102', 'transfer_sent', 1006, 'completed', 'android', '2026-11-14T10:20:03Z', 'Money sent: 600.00 EUR to Electro Store'),
    push('N-08', 'ACC-102', 'transfer_sent', 1007, 'completed', 'android', '2026-11-14T10:31:03Z', 'Money sent: 550.00 EUR to Electro Store'),
    push('N-09', 'ACC-103', 'transfer_failed', 1012, 'failed', 'ios', '2026-11-20T13:10:06Z', 'Transfer failed: 400.00 EUR to Mum'),
    push('N-10', 'ACC-103', 'transfer_sent', 1012, 'failed', 'ios', '2026-11-20T13:10:07Z', 'Money sent: 400.00 EUR to Mum'),
    push('N-11', 'ACC-103', 'transfer_sent', 1013, 'completed', 'ios', '2026-11-20T13:12:04Z', 'Money sent: 400.00 EUR to Mum'),
    push('N-12', 'ACC-105', 'security_alert', null, null, 'android', '2026-11-25T12:00:02Z', 'New login on Redmi Note 10'),
  ],
  app_events: [
    crash(1, 'android', 'Android 14', 'Galaxy S23', 'TransferConfirm', 'java.lang.IllegalStateException', '2026-11-12T10:02:00Z'),
    crash(2, 'android', 'Android 14', 'Pixel 7', 'TransferConfirm', 'java.lang.IllegalStateException', '2026-11-13T17:44:00Z'),
    crash(3, 'android', 'Android 14', 'Galaxy S22', 'TransferConfirm', 'java.lang.IllegalStateException', '2026-11-14T09:12:00Z'),
    crash(4, 'android', 'Android 14', 'OnePlus 11', 'TransferConfirm', 'java.lang.IllegalStateException', '2026-11-17T21:30:00Z'),
    crash(5, 'android', 'Android 14', 'Galaxy S23', 'TransferConfirm', 'java.lang.IllegalStateException', '2026-11-19T12:05:00Z'),
    crash(6, 'android', 'Android 14', 'Pixel 7', 'TransferConfirm', 'java.lang.IllegalStateException', '2026-11-23T08:51:00Z'),
    crash(7, 'ios', 'iOS 18', 'iPhone 15', 'PushOpen', 'EXC_BAD_ACCESS', '2026-11-21T08:14:52Z'),
    crash(8, 'ios', 'iOS 18', 'iPhone 14', 'PushOpen', 'EXC_BAD_ACCESS', '2026-11-24T19:02:10Z'),
    crash(9, 'android', 'Android 13', 'Galaxy A14', 'Login', 'java.lang.OutOfMemoryError', '2026-11-16T07:56:00Z'),
    ...starts,
  ],
};

const MONGO_COLLECTIONS = `**PocketBank collections (MongoDB)**

| Collection | Example document |
|---|---|
| \`device_sessions\` | \`{ _id: 'S-01', customer, accountId: 'ACC-101', platform: 'ios', os: 'iOS 18', appVersion: '3.2.0', device: 'iPhone 15', loginMethod: 'face_id', startedAt, loggedOutAt: '2026-11-10T20:12:00Z', active: false }\` |
| \`push_notifications\` | \`{ _id: 'N-01', accountId, type: 'transfer_sent', transferId: 1001, transferStatus: 'completed', platform, sentAt, title, opened }\` |
| \`app_events\` | \`{ _id: 'E-01', type: 'crash', platform: 'android', os: 'Android 14', appVersion: '3.2.0', device, screen: 'TransferConfirm', error, at }\` |`;

// ------------------------------------------------------------------ helpers
const step = (stage, def, artifact) => ({ ...quiz({ difficulty: 'easy', ...def, concept: stage }), stage, artifact });

// ------------------------------------------------------------------ instant-transfer fee (implement)
const feeJs = {
  starter: `// PocketBank fee matrix: an instant transfer costs 0.5% of the amount,
// at least 20 cents and at most 500 cents (5.00 EUR).
// All money is in CENTS (whole numbers): 41.00 EUR is 4100.
// The fee is rounded with BANKER'S ROUNDING (round half to even):
//   20.4 -> 20    20.6 -> 21    20.5 -> 20 (20 is even)    21.5 -> 22 (22 is even)

function roundHalfEven(x) {
  const down = Math.floor(x); // 20.5 -> 20
  const rest = x - down;      // 20.5 -> 0.5
  if (rest < 0.5) return down;
  if (rest > 0.5) return down + 1;
  // TODO 1: rest is exactly 0.5. Return down if down is even, otherwise down + 1.
  //         Tip: a number is even when  down % 2 === 0
  return down + 1;
}

function instantFee(amountCents) {
  const raw = (amountCents * 0.5) / 100; // 0.5% of the amount, e.g. 4100 -> 20.5
  // TODO 2: round raw with roundHalfEven(...)
  let fee = raw;
  // TODO 3: the fee must be at least 20 and at most 500
  //         Tip: Math.max(20, fee) and Math.min(500, fee)
  return fee;
}

// This line lets the tests use your functions. Leave it as it is.
module.exports = { instantFee, roundHalfEven };
`,
  solution: `function roundHalfEven(x) {
  const down = Math.floor(x);
  const rest = x - down;
  if (rest < 0.5) return down;
  if (rest > 0.5) return down + 1;
  return down % 2 === 0 ? down : down + 1;
}

function instantFee(amountCents) {
  const raw = (amountCents * 0.5) / 100;
  let fee = roundHalfEven(raw);
  fee = Math.min(500, Math.max(20, fee));
  return fee;
}

module.exports = { instantFee, roundHalfEven };
`,
  tests: `const { instantFee, roundHalfEven } = require('./solution');

describe("banker's rounding", () => {
  test('2.4 rounds down to 2', () => { expect(roundHalfEven(2.4)).toBe(2); });
  test('2.6 rounds up to 3', () => { expect(roundHalfEven(2.6)).toBe(3); });
  test('2.5 rounds to the even 2', () => { expect(roundHalfEven(2.5)).toBe(2); });
  test('3.5 rounds to the even 4', () => { expect(roundHalfEven(3.5)).toBe(4); });
});

describe('instant transfer fee in cents', () => {
  test('50.00 EUR: 0.5% is exactly 25 cents', () => { expect(instantFee(5000)).toBe(25); });
  test('42.20 EUR: 21.1 cents rounds to 21', () => { expect(instantFee(4220)).toBe(21); });
  test('43.80 EUR: 21.9 cents rounds to 22', () => { expect(instantFee(4380)).toBe(22); });
  test("41.00 EUR: 20.5 cents is a tie, banker's rounding gives 20", () => { expect(instantFee(4100)).toBe(20); });
  test("43.00 EUR: 21.5 cents is a tie, banker's rounding gives 22", () => { expect(instantFee(4300)).toBe(22); });
  test("69.00 EUR: 34.5 cents is a tie, banker's rounding gives 34", () => { expect(instantFee(6900)).toBe(34); });
});

describe('minimum and maximum fee', () => {
  test('10.00 EUR: 5 cents is raised to the minimum of 20', () => { expect(instantFee(1000)).toBe(20); });
  test('40.00 EUR: exactly 20 cents, on the minimum', () => { expect(instantFee(4000)).toBe(20); });
  test('1000.00 EUR: exactly 500 cents, on the maximum', () => { expect(instantFee(100000)).toBe(500); });
  test('2000.00 EUR: 1000 cents is capped at the maximum of 500', () => { expect(instantFee(200000)).toBe(500); });
});
`,
};

const feePy = {
  starter: `# PocketBank fee matrix: an instant transfer costs 0.5% of the amount,
# at least 20 cents and at most 500 cents (5.00 EUR).
# All money is in CENTS (whole numbers): 41.00 EUR is 4100.
# The fee is rounded with BANKER'S ROUNDING (round half to even):
#   20.4 -> 20    20.6 -> 21    20.5 -> 20 (20 is even)    21.5 -> 22 (22 is even)
# Good news: Python's built-in round() already does banker's rounding.
#   round(20.5) == 20    round(21.5) == 22


def instant_fee(amount_cents):
    raw = amount_cents * 0.5 / 100  # 0.5% of the amount, e.g. 4100 -> 20.5
    # TODO 1: round raw to whole cents with round(...)
    fee = raw
    # TODO 2: the fee must be at least 20 and at most 500
    #         Tip: max(20, fee) and min(500, fee)
    return fee
`,
  solution: `def instant_fee(amount_cents):
    raw = amount_cents * 0.5 / 100
    fee = round(raw)
    fee = min(500, max(20, fee))
    return fee
`,
  tests: `from solution import instant_fee


def test_exact_fee():
    assert instant_fee(5000) == 25


def test_rounds_down_below_half():
    assert instant_fee(4220) == 21


def test_rounds_up_above_half():
    assert instant_fee(4380) == 22


def test_tie_rounds_to_even_20():
    assert instant_fee(4100) == 20


def test_tie_rounds_to_even_22():
    assert instant_fee(4300) == 22


def test_tie_rounds_to_even_34():
    assert instant_fee(6900) == 34


def test_fee_is_whole_cents():
    assert isinstance(instant_fee(4100), int)


def test_minimum_applies():
    assert instant_fee(1000) == 20


def test_exactly_minimum():
    assert instant_fee(4000) == 20


def test_exactly_maximum():
    assert instant_fee(100000) == 500


def test_maximum_applies():
    assert instant_fee(200000) == 500
`,
};

// ------------------------------------------------------------------ crash logs (quiz)
const IOS_CRASH = `Incident Identifier: 6F2A91C4-3B7E-4D21-9A0C-55E1B2C7D901
Hardware Model:      iPhone15,4  (iPhone 15)
Process:             PocketBank [4127]
Identifier:          com.pocketbank.app
Version:             3.2.0 (3200)
OS Version:          iPhone OS 18.1 (22B83)
Date/Time:           2026-11-21 08:14:52 +0100

Exception Type:    EXC_BAD_ACCESS (SIGSEGV)
Exception Subtype: KERN_INVALID_ADDRESS at 0x0000000000000010
Triggered by Thread: 0

Thread 0 Crashed:
0  PocketBank    0x0000000102a4c8e0  TransactionDetailViewController.render(transaction:) + 112
1  PocketBank    0x0000000102a4b210  PushRouter.open(notification:) + 388
2  PocketBank    0x0000000102a31f44  AppDelegate.userNotificationCenter(_:didReceive:withCompletionHandler:) + 96
3  UIKitCore     0x00000001a8f1c2d0  -[UIApplication _handleNotificationResponse:] + 220
4  libdispatch   0x00000001b0e2a1c4  _dispatch_call_block_and_release + 32

Thread 1:
0  libsystem_kernel  0x00000001d4c1a2b8  mach_msg2_trap + 8
1  PocketBank        0x0000000102a77110  SessionRefresher.waitForToken() + 52`;

const ANDROID_CRASH = `11-23 08:51:02.114  1503  1530 I ActivityTaskManager: Config changes=480 {orientation=landscape screenSize=2340x1080}
11-23 08:51:02.391  8812  8812 E AndroidRuntime: FATAL EXCEPTION: main
11-23 08:51:02.391  8812  8812 E AndroidRuntime: Process: com.pocketbank.app, PID: 8812
11-23 08:51:02.391  8812  8812 E AndroidRuntime: java.lang.IllegalStateException: amountField read before the view was created
11-23 08:51:02.391  8812  8812 E AndroidRuntime:   at com.pocketbank.transfer.TransferConfirmFragment.onViewStateRestored(TransferConfirmFragment.kt:88)
11-23 08:51:02.391  8812  8812 E AndroidRuntime:   at androidx.fragment.app.Fragment.restoreViewState(Fragment.java:612)
11-23 08:51:02.391  8812  8812 E AndroidRuntime:   at android.app.Activity.performCreate(Activity.java:8595)
11-23 08:51:02.392  8812  8812 I Build: Pixel 7, Android 14 (API 34), app 3.2.0 (3200)`;

// ------------------------------------------------------------------ source documents
// Short excerpts reused in quiz questions (doc + docTitle) and in the full documents below.
const BRD_TRANSFERS = `**4.2 Person-to-person (P2P) transfers**

| Rule | Requirement |
|---|---|
| BR-4.2.1 | The sender shall be a customer whose KYC status is VERIFIED. |
| BR-4.2.2 | A single transfer shall be between 0.01 EUR and 2,000.00 EUR. |
| BR-4.2.3 | The sum of completed transfers per account per calendar day shall not exceed the account's daily limit (default 1,000.00 EUR). |
| BR-4.2.4 | Before sending, the app shall show a confirmation screen with payee, masked IBAN, amount and fee. |
| BR-4.2.5 | Each tap on Send shall create at most one transfer, even when the request is retried. |
| BR-4.2.6 | The customer shall be notified of the outcome promptly. |`;

const BRD_ATM = `**4.3 Failed ATM cash dispense**

| Rule | Requirement |
|---|---|
| BR-4.3.1 | If the ATM reports that no cash was dispensed, the debit shall be reversed automatically within 24 hours. |
| BR-4.3.2 | The reversal shall appear in the transaction history as "ATM reversal" with the original amount. |
| BR-4.3.3 | The customer shall receive a push notification when the reversal is posted. |`;

const STORY_BIOMETRIC = `**PB-112 Biometric login**
As a customer, I want to log in with Face ID, Touch ID or my fingerprint, so that I do not have to type my PIN.

**Acceptance criteria**
1. Given biometrics are enabled, when the scan matches, then the home screen opens.
2. Given biometrics are enabled, when the scan fails 3 times, then the app asks for the 6-digit PIN.
3. Given a new fingerprint or face was added to the phone, when the app starts, then biometric login is switched off until the PIN is entered.
4. Given 5 wrong PINs in a row, then login is locked for 30 minutes.`;

const STORY_P2P = `**PB-118 Send money to a saved payee**
As a customer, I want to send money to a saved payee, so that I can pay friends from my phone.

**Acceptance criteria**
1. Given a verified account and a saved payee, when I enter 25.00 and confirm, then the transfer is completed and my balance drops by 25.00 plus the fee.
2. Given I tap Send twice, then only one transfer is created.
3. Given the transfer fails, then I see "Transfer failed" and no money leaves my account.`;

const WIREFRAME = `**Screen T-2 "Amount", annotations for release 3.2**

| Ref | Element | Annotation |
|---|---|---|
| A1 | Amount field | Numeric keypad with a decimal key. At most 2 decimals. Accepts 0.01 to 2,000.00. |
| A2 | Error text under the amount | Empty: "Enter an amount". Below 0.01: "Enter at least 0.01 EUR". Above 2,000.00: "The maximum per transfer is 2,000.00 EUR". Above what is left today: "You can send up to {remaining} EUR today". |
| A3 | Send button | Disabled until amount and payee are valid. Disabled again right after the first tap, until the server answers. |
| A4 | Fee line | Instant transfers show "Fee: 0.20 EUR" (value from the fee matrix) before confirming. |
| A5 | Accessibility | Touch targets at least 44 x 44 pt on iOS and 48 x 48 dp on Android. Screen reader label "Amount in euros". Text scales to 200% without clipping. Errors are announced by the screen reader. |
| A6 | Rotation | Portrait and landscape supported. Entered values are kept when the phone is rotated. |`;

const API_CONTRACT = `\`\`\`yaml
openapi: 3.0.3
info: { title: PocketBank Transfers API, version: 3.2.0 }
paths:
  /transfers:
    post:
      summary: Create a P2P transfer
      parameters:
        - in: header
          name: Idempotency-Key
          required: true
          description: >
            One UUID per tap on Send, stored as transfers.client_ref.
            A retry with the same key within 24 hours returns the original
            transfer and never creates a second one.
          schema: { type: string }
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [fromAccount, payeeIban, amount, currency]
              properties:
                fromAccount: { type: string, example: ACC-101 }
                payeeIban:   { type: string, example: DE89370400440532013000 }
                amount:      { type: string, pattern: '^[0-9]+[.][0-9]{2}$', example: '85.50' }
                currency:    { type: string, enum: [EUR] }
                instant:     { type: boolean, default: false }
      responses:
        '201': { description: Transfer created. The payment gateway was called exactly once. }
        '200': { description: Idempotency-Key already used. The original transfer is returned. }
        '400': { description: Invalid amount, currency or IBAN. }
        '401': { description: Session expired or logged out. }
        '403': { description: KYC status is not VERIFIED. }
        '409': { description: Idempotency-Key reused with a different body. }
        '422': { description: Single, daily or monthly limit exceeded. }
        '504': { description: Payment gateway gave no answer within 10 s. Status stays PENDING. The app must retry with the SAME key. }
\`\`\``;

const DATA_DICTIONARY = `**PocketBank core data dictionary (excerpt, v7)**

| Field | Type | Rule |
|---|---|---|
| accounts.balance | numeric(10,2) | Must equal the sum of transactions.amount for the account, to the exact cent. |
| accounts.kyc_status | text | VERIFIED, PENDING, EXPIRED or REJECTED. |
| transactions.amount | numeric(10,2) | Positive = credit (money in), negative = debit (money out). Never 0. |
| transactions.transfer_id | int | Set for postings of a transfer. At most one debit per transfer. |
| transfers.client_ref | text | The Idempotency-Key sent by the app. Unique among completed transfers. |
| transfers.status | text | PENDING, COMPLETED or FAILED. Every change writes a row to audit_log (who, when, old value, new value). |
| daily_limits.max_per_day | numeric(10,2) | Limit for completed transfers per calendar day (Europe/Berlin). |
| ledger_entries | table | Double entry: for every posting date, total debits equal total credits to the exact decimal. |`;

const SEQUENCE = `\`\`\`text
Transfer happy path and timeouts (release 3.2)

 1. App              -> API Gateway        POST /transfers  (Idempotency-Key K)
 2. API Gateway      -> Transfer service   create transfer, status PENDING, store K
 3. Transfer service -> Core banking       debit request (timeout 10 s)
 4a. Core banking answers OK              -> status COMPLETED
 4b. no answer in 10 s                    -> retry with the same K after 2 s, then 4 s (max 2 retries)
                                             still no answer -> stays PENDING, settled by the 22:00 batch
 4c. Core banking rejects                 -> status FAILED
 5. Transfer service -> Kafka topic transfers.events
                        one event per status change: TransferCompleted or TransferFailed
 6. Notification service consumes transfers.events
        TransferCompleted -> push "Money sent"
        TransferFailed    -> push "Transfer failed"
        (no push is sent while a transfer is PENDING)
 7. API Gateway      -> App                201 with the transfer status
\`\`\``;

const COMPLIANCE = `**Compliance rulebook, mobile channel (excerpt)**

| Rule | Requirement |
|---|---|
| AML-07 | Structuring: 3 or more transfers or cash deposits by one customer between 900.00 and 999.99 EUR within 24 hours shall raise an AML alert for review. |
| AML-08 | A single transfer of 10,000.00 EUR or more shall be blocked until a compliance officer approves it. |
| AML-11 | AML alerts shall never be shown to the customer (no tipping off). |
| KYC-02 | A customer whose KYC status is not VERIFIED (PENDING, EXPIRED or REJECTED) shall not send transfers. Logging in and viewing the balance remain possible. |
| KYC-05 | When an ID document expires, the KYC status becomes EXPIRED at the next end-of-day batch. |`;

const SECURITY = `**Mobile security standard (excerpts based on OWASP MASVS and PCI DSS)**

| Control | Requirement |
|---|---|
| SEC-3.1 | Card numbers (PAN) shall be masked everywhere: at most the first 6 and the last 4 digits are visible (535110******1234). |
| SEC-3.4 | No PAN, PIN or session token in app logs, crash reports or push notification text. |
| SEC-4.2 | A session expires after 5 minutes without activity; the app returns to the login screen. |
| SEC-4.3 | Logout shall invalidate the session on the server. Any later call with the old token returns 401. |
| SEC-4.5 | Balances and card numbers shall be hidden in the app switcher snapshot. |
| SEC-5.1 | Role-based access (RBAC): support agents may view transactions but never create transfers. Only the account owner may. |`;

const FEE_MATRIX = `**Fees, limits and interest (valid from 1 December 2026)**

| Item | Standard account | Premium account | Notes |
|---|---|---|---|
| SEPA transfer | free | free | Arrives next business day |
| Instant transfer fee | 0.5% of the amount, min 0.20, max 5.00 EUR | free | Rounded to the cent with banker's rounding (half to even) |
| Single transfer limit | 2,000.00 | 5,000.00 | Per transfer |
| Daily transfer limit | 1,000.00 | 2,500.00 | Completed transfers per calendar day. Customers may lower it in Settings. |
| Monthly transfer limit | 10,000.00 | 25,000.00 | Calendar month |
| Savings interest | 2.10% a year | 2.60% a year | Accrued daily as balance x rate / 365, banker's rounding, paid on the last day of the month |`;

const EOD_BATCH = `**End-of-day batch schedule (times Europe/Berlin)**

| Time | Job | What it does | Rerun rule |
|---|---|---|---|
| 22:00 | SETTLE_PENDING | Asks core banking for the result of every PENDING transfer and sets COMPLETED or FAILED | Safe to rerun |
| 22:30 | ATM_REVERSALS | Reverses failed ATM dispenses reported during the day | Skips reversals already posted |
| 23:00 | ACCRUE_INTEREST | Adds one day of interest to every savings account | Exactly once per day: a rerun must not add interest twice |
| 23:30 | APPLY_REFUNDS | Posts merchant refunds to the ledger and updates balances | Must be idempotent: checks the refund id before posting |
| 23:45 | ROLL_LEDGER_DATE | Closes the business day. Postings after this get the next date | Once per day |
| 00:15 | RECONCILE | Compares every balance with the sum of its postings and reports mismatches to operations | Safe to rerun |

Operations log, 2026-11-22: APPLY_REFUNDS stopped at 23:41 and was restarted manually at 23:52.`;

const INCIDENT = `**INC-2026-0412: Customers charged twice for one payment**

| Field | Value |
|---|---|
| Severity | SEV-2 |
| When | 2026-08-19, 18:02 to 19:40 CEST |
| Impact | 37 customers debited twice, 4,812.40 EUR refunded |
| Fixed in | App 3.1.4 (hotfix) |

**Timeline**
- 18:02 A mobile network outage starts in the Munich area.
- 18:05 First customer call: "I paid once and was charged twice."
- 18:40 Logs show pairs of identical transfers 3 to 20 seconds apart with DIFFERENT Idempotency-Keys.
- 19:40 Hotfix 3.1.4 released, duplicates refunded.

**Root cause**
The request timed out, the Pay button became active again and customers tapped it a second time. The app created a
new Idempotency-Key for the second tap instead of reusing the key of the pending payment, so the server saw two
different payments.

**Action items**
1. App: keep the Send button disabled and reuse the key while a payment is pending (done in 3.1.4).
2. QA: regression test "double tap Pay while the network drops" on iOS and Android, every release (open).
3. Monitoring: alert on two completed transfers with the same payee and amount within 60 seconds (open).`;

const TEST_DATA = `**Test data management guideline (QA-GL-04)**

| Rule | Guideline |
|---|---|
| TD-1 | Never use real customer data in test environments. Use synthetic profiles or masked copies (names, IBANs, phone numbers and emails replaced). |
| TD-2 | Cards: only the payment provider's published test card numbers (for example 4111 1111 1111 1111). |
| TD-3 | Each test account is documented with its starting balance, limits and KYC status. |
| TD-4 | Test data is reset before every test cycle. A test must not depend on data left behind by another test. |
| TD-5 | Bug reports refer to test accounts by id (ACC-101), never by a real person's details. |`;

const DOCS = [
  {
    id: 'brd-transfers', type: 'BRD', title: 'P2P transfers and failed ATM dispense (BRD sections 4.2 and 4.3)',
    md: `${BRD_TRANSFERS}\n\n${BRD_ATM}`,
    plain: [
      'When the sender\'s KYC status is not VERIFIED, the app must refuse the transfer.',
      'When the amount is below 0.01 or above 2000.00 EUR, the app must reject it.',
      'When the completed transfers of one account on one day would add up to more than its daily limit, the app must reject the new transfer.',
      'Before money moves, the app must show payee, masked IBAN, amount and fee for confirmation.',
      'When Send is tapped twice or the request is retried, the system must still create only one transfer.',
      'When a transfer finishes, the customer must be told whether it worked (open question: how fast is "promptly", and by push or in-app?).',
      'When an ATM reports that no cash came out, the debit must be reversed within 24 hours, shown as "ATM reversal" and announced by push.',
    ],
    tests: [
      'Transfer 0.01 and 2000.00: accepted. Transfer 0.00 and 2000.01: rejected',
      'Send exactly the daily limit in one day: accepted; one cent more: rejected',
      'Transfer from an account with KYC PENDING: refused',
      'Double tap Send on a slow network: one transfer only',
      'Confirmation screen shows payee, masked IBAN, amount and fee',
      'Failed ATM dispense: reversal appears within 24 hours with the same amount, push received',
      'Ask the analyst: which time zone defines the calendar day, and what does "promptly" mean in seconds?',
    ],
    unlockedBy: 'plan-read-docs',
  },
  {
    id: 'stories', type: 'User story', title: 'User stories PB-112 (biometric login) and PB-118 (send money)',
    md: `${STORY_BIOMETRIC}\n\n${STORY_P2P}`,
    plain: [
      'When the face or fingerprint matches, the app must open the home screen.',
      'When the biometric scan fails 3 times, the app must fall back to the 6-digit PIN.',
      'When a new fingerprint or face is added to the phone, the app must switch biometric login off until the PIN is entered.',
      'When 5 wrong PINs are entered in a row, the app must lock login for 30 minutes.',
      'When a verified customer sends 25.00, the balance must drop by exactly 25.00 plus the fee.',
      'When Send is tapped twice, only one transfer may be created.',
      'When a transfer fails, the app must say "Transfer failed" and no money may leave the account.',
    ],
    tests: [
      'Biometric match: home screen opens',
      '2 failed scans: still biometric; 3rd failed scan: PIN screen',
      'Add a new fingerprint in phone settings: biometric login disabled until PIN',
      '4 wrong PINs then the right one: logged in; 5 wrong PINs: locked for 30 minutes',
      'Send 25.00 instant: balance drops by 25.20 (25.00 + 0.20 minimum fee)',
      'Make a transfer fail: "Transfer failed" shown, balance unchanged',
    ],
    unlockedBy: 'plan-read-docs',
  },
  {
    id: 'test-data', type: 'Test data guideline', title: 'Test data management guideline QA-GL-04',
    md: TEST_DATA,
    plain: [
      'When testing, we must never use real customers\' data: only synthetic or masked profiles.',
      'When a test needs a card, it must use the payment provider\'s published test card numbers.',
      'Every test account must be documented with its balance, limits and KYC status.',
      'Before each test cycle the test data must be reset, and no test may rely on another test\'s leftovers.',
      'Bug reports must name test accounts by id, never real people.',
    ],
    tests: [
      'Entry check: the five PocketBank test accounts exist with the documented balances, limits and KYC status',
      'Review bug reports and screenshots: no real names, IBANs or card numbers',
      'Run the suite twice in a row after a reset: same results',
    ],
    unlockedBy: 'plan-criteria',
  },
  {
    id: 'wireframe-amount', type: 'Wireframe', title: 'Screen T-2 "Amount", wireframe annotations',
    md: WIREFRAME,
    plain: [
      'When the amount has more than 2 decimals or is outside 0.01 to 2000.00, the app must show the matching error text.',
      'When the amount is above what is left of today\'s limit, the app must say how much can still be sent.',
      'When Send has been tapped once, the button must stay disabled until the server answers.',
      'When the transfer is instant, the fee must be shown before confirming.',
      'When a screen reader or large text is used, every control must be labelled, big enough to tap and never clipped.',
      'When the phone is rotated, the entered values must be kept.',
    ],
    tests: [
      'Empty amount: "Enter an amount"',
      'Amount 0.00: "Enter at least 0.01 EUR"; 2000.01: "The maximum per transfer is 2,000.00 EUR"',
      'Amount with 3 decimals (10.005): cannot be typed or is rejected',
      '600.00 already sent today, type 450.00: "You can send up to 400.00 EUR today"',
      'Tap Send twice fast: the second tap does nothing',
      'TalkBack and VoiceOver read "Amount in euros" and announce errors',
      'Text size 200%: nothing clipped; rotate with values entered: values kept',
    ],
    unlockedBy: 'design-cases',
  },
  {
    id: 'compliance', type: 'Compliance', title: 'Compliance rulebook: AML and KYC (mobile channel)',
    md: COMPLIANCE,
    plain: [
      'When one customer makes 3 or more transfers or deposits between 900.00 and 999.99 EUR within 24 hours, the system must raise an AML alert.',
      'When a single transfer is 10,000.00 EUR or more, the system must block it until compliance approves.',
      'When an AML alert is raised, the customer must not see any sign of it.',
      'When the customer\'s KYC status is not VERIFIED, the system must refuse transfers but still allow login and viewing the balance.',
      'When an ID document expires, the next end-of-day batch must set the KYC status to EXPIRED.',
    ],
    tests: [
      '3 transfers of 950.00 within 24 hours: AML alert raised, customer sees nothing',
      '2 transfers of 950.00: no alert; 3 transfers of 899.99: no alert (boundaries of the band)',
      '3 transfers of 950.00 spread over 25 hours: no alert (time window boundary)',
      'Transfer of 9,999.99 vs 10,000.00 on a premium account: blocked only at 10,000.00',
      'KYC PENDING customer: can log in and see the balance, transfer refused with 403',
    ],
    unlockedBy: 'design-cases',
  },
  {
    id: 'fee-matrix', type: 'Fee matrix', title: 'Fees, limits and interest matrix',
    md: FEE_MATRIX,
    plain: [
      'When a standard customer sends an instant transfer, the fee must be 0.5% of the amount, never below 0.20 and never above 5.00 EUR.',
      'When the fee lands exactly on half a cent, it must be rounded to the even cent (banker\'s rounding).',
      'When a transfer would break the single, daily or monthly limit of the account type, it must be rejected.',
      'When a customer lowers the daily limit in Settings, the lower limit must apply.',
      'Every day, savings interest must be accrued as balance x rate / 365 with banker\'s rounding, and paid at month end.',
    ],
    tests: [
      'Instant 10.00: fee 0.20 (minimum). Instant 1,000.00: fee 5.00 (maximum)',
      'Instant 41.00: raw fee 0.205, banker\'s rounding gives 0.20 (not 0.21)',
      'Instant 43.00: raw fee 0.215 gives 0.22',
      'Premium account instant transfer: no fee',
      'Monthly limit: 10,000.00 in a month accepted, 10,000.01 rejected',
      'Customer lowers the daily limit to 500.00: a 501.00 transfer is rejected',
    ],
    unlockedBy: 'design-fees',
  },
  {
    id: 'data-dictionary', type: 'Data dictionary', title: 'Core data dictionary v7 (accounts, transactions, ledger)',
    md: DATA_DICTIONARY,
    plain: [
      'The balance of every account must always equal the sum of its transactions, to the cent.',
      'A transaction amount must be positive for money in, negative for money out, and never 0.',
      'Each transfer may have at most one debit posting.',
      'Each Idempotency-Key (client_ref) may belong to only one completed transfer.',
      'Every status change of a transfer must be written to the audit log with who, when, old and new value.',
      'For every posting date, total debits must equal total credits exactly.',
    ],
    tests: [
      'SQL: balance minus sum of transactions is 0 for every account',
      'SQL: no transaction with amount 0',
      'SQL: no client_ref used by two completed transfers',
      'SQL: no transfer with two debit postings',
      'Change a transfer from PENDING to FAILED: one audit_log row with old and new status',
    ],
    unlockedBy: 'exec-ledger',
  },
  {
    id: 'eod-batch', type: 'Batch schedule', title: 'End-of-day batch schedule',
    md: EOD_BATCH,
    plain: [
      'Every night at 22:00, every PENDING transfer must be settled to COMPLETED or FAILED.',
      'Failed ATM dispenses must be reversed by the 22:30 job, never twice.',
      'Interest must be added exactly once per day, even if the job is rerun.',
      'A refund must be posted once, even if the refund job is rerun.',
      'After 23:45, new postings must carry the next business date.',
      'Every night, each balance must be compared with its postings and mismatches reported.',
    ],
    tests: [
      'Rerun APPLY_REFUNDS after a crash: each refund posted once, balances unchanged by the rerun',
      'Rerun ACCRUE_INTEREST: no double interest',
      'Make a transfer at 23:50: posted with the next business date',
      'Leave a transfer PENDING: COMPLETED or FAILED after the 22:00 run, and the right push is sent',
    ],
    unlockedBy: 'exec-ledger',
  },
  {
    id: 'api-transfers', type: 'API contract', title: 'Transfers API: POST /transfers (OpenAPI 3)',
    md: API_CONTRACT,
    plain: [
      'Every request to create a transfer must carry an Idempotency-Key.',
      'When the same key arrives again within 24 hours, the server must return the original transfer (200) and must not create or charge a second one.',
      'When the same key arrives with a different body, the server must answer 409.',
      'When the amount is not a string with exactly 2 decimals, or the IBAN is invalid, the server must answer 400.',
      'When the session is expired or logged out, the server must answer 401; when KYC is not verified, 403; when a limit is exceeded, 422.',
      'When the payment gateway does not answer within 10 seconds, the server must answer 504, keep the transfer PENDING, and the app must retry with the same key.',
    ],
    tests: [
      'POST twice with the same key: 201 then 200, one transfer in the database',
      'Same key, different amount: 409',
      'Amount "85.5" or "85.505": 400',
      'Old token after logout: 401',
      'Over the daily limit: 422',
      'Gateway timeout: 504, transfer PENDING, retry with the same key does not duplicate it',
    ],
    unlockedBy: 'exec-transfers',
  },
  {
    id: 'security', type: 'Security', title: 'Mobile security standard (OWASP MASVS and PCI DSS excerpts)',
    md: SECURITY,
    plain: [
      'Card numbers must never be shown in full: at most the first 6 and last 4 digits.',
      'Logs, crash reports and push texts must never contain a card number, PIN or token.',
      'After 5 minutes without activity, the app must return to the login screen.',
      'When the customer logs out, the server must kill the session, so the old token gets 401.',
      'The app switcher snapshot must not show balances or card numbers.',
      'Support agents may look at transactions but must never be able to create a transfer.',
    ],
    tests: [
      'Card screen shows 535110******1234',
      'Search crash reports and logs for PAN, PIN or token patterns: none found',
      'Idle 4:59: still logged in; idle 5:00: login screen',
      'Log out, then replay the old token: 401; MongoDB session has active false',
      'Open the app switcher on the home screen: balance hidden',
      'Support agent role calls POST /transfers: 403',
    ],
    unlockedBy: 'exec-sessions-push',
  },
  {
    id: 'sequence-transfer', type: 'Sequence diagram', title: 'Transfer sequence: app, API, core banking, Kafka, push',
    md: SEQUENCE,
    plain: [
      'When the app sends a transfer, the server must store it as PENDING with its Idempotency-Key before calling core banking.',
      'When core banking does not answer in 10 seconds, the transfer service must retry at most twice with the same key, then leave the transfer PENDING for the 22:00 batch.',
      'Every status change must publish exactly one event to Kafka.',
      'Only a TransferCompleted event may trigger "Money sent"; TransferFailed must trigger "Transfer failed"; PENDING sends no push.',
    ],
    tests: [
      'Core banking slow (12 s): two retries with the same key, one debit only',
      'Core banking down: transfer stays PENDING, no push, settled by the batch',
      'Failed transfer: exactly one "Transfer failed" push and no "Money sent"',
      'MongoDB: no transfer_sent notification whose transferStatus is failed',
    ],
    unlockedBy: 'exec-sessions-push',
  },
  {
    id: 'incident-double-pay', type: 'Incident report', title: 'Incident INC-2026-0412: charged twice for one payment',
    md: INCIDENT,
    plain: [
      'When the network dropped, the Pay button came back and a second tap created a second payment.',
      'The root cause was the app creating a new Idempotency-Key for the retry instead of reusing the pending one.',
      'From 3.1.4 the app must keep Send disabled and reuse the key while a payment is pending.',
      'QA must run a double-tap-during-network-drop regression test on iOS and Android in every release.',
    ],
    tests: [
      'Regression: throttle the network, tap Pay, drop the network, tap Pay again: one transfer',
      'Check the database: duplicate transfers share a client_ref (server-side bug) or have different ones (app-side bug)',
      'Monitoring: two completed transfers with the same payee and amount within 60 s raise an alert',
    ],
    unlockedBy: 'report-bugs',
  },
];

module.exports = {
  id: 'mobile-bank',
  type: 'project',
  kindLabel: 'Mobile UI',
  level: 'Beginner',
  title: 'PocketBank',
  logo: 'icon:smartphone',
  color: '#2E8C70',
  langs: ['quiz', 'sql', 'mongodb', 'javascript', 'python'],
  blurb: 'Test a mobile banking app on iOS and Android: devices, interruptions, money transfers, push and crashes.',
  about: `You join the PocketBank team as the QA engineer for **release 3.2.0** of their mobile banking app
on iOS and Android. The app moves real money, runs on dozens of phones and is used on trains, in lifts
and during phone calls. Your job is to decide whether 3.2.0 is ready for the App Store and Google Play.

You will follow the real QA workflow:

| Stage | What you do |
|---|---|
| Plan | Read the bank's documents, agree on scope and mobile risks, choose the devices and OS versions, set entry and exit criteria |
| Design | Write mobile test cases (gestures, rotation, calls, offline, push, font size, limits) and code the instant-transfer fee with banker's rounding |
| Execute | Check the money data in PostgreSQL, the sessions, push and crash logs in MongoDB, and read real crash logs |
| Report | Write mobile bug reports, set severity and priority, and recommend go or no-go for the stores |

Like a real bank QA engineer you work from **source documents**: a BRD, user stories, wireframe annotations,
an API contract, a data dictionary, a sequence diagram, compliance and security rules, a fee matrix, the
end-of-day batch schedule, an incident report and the test data guideline. You learn to turn each rule into a
plain sentence and then into tests. They are on the **Documents** tab.

No mobile or banking experience is needed: every step starts with a short lesson.`,
  product: {
    name: 'PocketBank',
    tagline: 'Your bank account in your pocket.',
    platform: 'Mobile app (iOS 16+ and Android 12+)',
    description: `PocketBank is the mobile app of a small online bank. Customers log in with a **6-digit PIN**
or with **Face ID, Touch ID or a fingerprint**, see their **balance** and **transaction history**, and send
**transfers** to people and companies.

Every transfer is checked against two limits: at most **2000.00 EUR per transfer** and a **daily limit**
per account (usually 1000.00 EUR). The app sends a **push notification** when money is sent or received and
works in **offline mode**: the last balance stays visible without a network, and new transfers wait until the
phone is back online.

Version 3.2.0 adds the new transfer confirmation screen, opening a transaction straight from a push
notification, and support for iOS 18 and Android 15.`,
    features: [
      'Login with a 6-digit PIN, Face ID, Touch ID or fingerprint (5 wrong PINs lock the login)',
      'Balance and transaction history, pull to refresh',
      'Transfers with a 2000.00 EUR single limit and a daily limit per account',
      'Push notifications for money sent, money received and security alerts',
      'Offline mode: last known balance, transfers wait for the network',
      'Supports iOS 16 to 18 and Android 12 to 15, phones only',
    ],
    userStories: [
      {
        as: 'a customer', want: 'to log in with my fingerprint or face', so: 'I do not have to type my PIN on the bus',
        acceptance: ['If biometrics fail 3 times, the app asks for the PIN', 'After 5 wrong PINs the login is locked for 30 minutes', 'Logging out ends the session on the server'],
      },
      {
        as: 'a customer', want: 'to send money to a payee', so: 'I can pay my rent from my phone',
        acceptance: ['A transfer above 2000.00 EUR is rejected', 'The total sent per day never exceeds the daily limit', 'Tapping Send twice creates only one transfer'],
      },
      {
        as: 'a customer', want: 'a push notification when money is sent', so: 'I know the payment went through',
        acceptance: ['"Money sent" is only sent for completed transfers', 'A failed transfer sends "Transfer failed"', 'Tapping the notification opens the transaction after login'],
      },
      {
        as: 'a customer on a train', want: 'the app to keep working when my connection drops', so: 'I never lose or double a payment',
        acceptance: ['The last balance stays visible offline', 'A transfer made offline is sent exactly once after reconnecting'],
      },
    ],
  },
  data: {
    tables: ['accounts', 'daily_limits', 'transfers', 'transactions'],
    collections: ['device_sessions', 'push_notifications', 'app_events'],
  },
  docs: DOCS,
  concepts: [
    { id: 'plan', title: 'Test planning', blurb: 'Read the source documents, mobile risks, device and OS matrix, entry and exit criteria.' },
    { id: 'design', title: 'Test design', blurb: 'Mobile test cases from wireframes and rules, instant fee with banker\'s rounding.' },
    { id: 'execute', title: 'Test execution', blurb: 'Check money data in PostgreSQL, sessions, push and crashes in MongoDB.' },
    { id: 'report', title: 'Reporting', blurb: 'Mobile bug reports, severity vs priority, store release recommendation.' },
  ],
  exercises: [
    // ================================================================== PLAN
    step('plan', {
      id: 'plan-read-docs',
      title: 'Read the Documents, Find the Risks',
      blurb: 'Turn bank documents into plain rules, open questions and test ideas, then rank the mobile risks.',
      instructions: `# Read the Documents, Find the Risks

Welcome to PocketBank! Before anyone taps a single button, a QA engineer **reads**. Banks write a lot down:
business requirements (BRD), user stories, API contracts, compliance rules. Every "shall" in them is a
promise to the customer, and every promise needs a test. The full set is on the **Documents** tab.

## The reading method (4 steps)

| Step | What you do | Example on BR-4.2.2: "A single transfer shall be between 0.01 EUR and 2,000.00 EUR." |
|---|---|---|
| 1. Skim | Mark the **actors**, the words **shall / must**, the **numbers**, the **conditions** (if, when, unless) and the **outcomes** | Actor: the sender. Numbers: 0.01 and 2,000.00. Outcome: allowed or not |
| 2. Rewrite | Turn the rule into one plain sentence: "When ..., the system must ..." | When the amount is below 0.01 or above 2,000.00, the app must reject the transfer |
| 3. Question | List what is **ambiguous or missing** and the question you would ask the analyst | Is 2,000.00 itself allowed? ("between" can mean either.) What error text is shown? |
| 4. Derive tests | Positive, negative and **boundary** test ideas | 0.01 and 2,000.00 accepted; 0.00 and 2,000.01 rejected; 500.00 accepted |

Words like "promptly", "fast", "user-friendly" or "as usual" are warning signs: nobody can test them until
someone turns them into a number.

## What makes mobile risky
The documents tell you **what** must work. Mobile tells you **where** it breaks:

| Mobile risk | Concrete PocketBank example |
|---|---|
| Device and OS fragmentation | The new transfer screen works on Android 15 but crashes on Android 14 |
| Interruptions | A phone call arrives right after tapping Send. Is the transfer sent once, twice or never? |
| Network changes | The train enters a tunnel: Wi-Fi to 4G to no network, then back |
| Battery and background | Power saving mode stops the app before the transfer is confirmed |
| Permissions | The customer refused notifications or Face ID: the app must still work |
| Security of money movement | A session that stays active after logout lets a thief use a stolen phone |

**Risk = likelihood x impact.** Money taken twice is high impact and, with people double tapping on slow
networks, likely too. A misaligned icon in Settings is low on both. Test the big risks first and deepest.

Write down what is **out of scope** as well: for 3.2.0 that is the web portal, tablets and the back office.

## Your task
Answer the questions. Some show an excerpt of a real PocketBank document. When you pass, the BRD and the user
stories unlock their plain-language translation and test ideas on the Documents tab, and the **Scope and risks**
section of the living test plan is filled in.`,
      hints: [
        'A plain sentence keeps every number and condition of the rule; it only changes the words.',
        'An ambiguity is something two careful readers could understand differently. Look for vague words and missing numbers.',
        'Boundary tests sit on and right next to each number in the rule.',
      ],
      questions: [
        {
          q: 'Step 1 of the method is skimming. What do you mark while skimming a requirement? Select all that apply.',
          options: [
            'Who acts (customer, app, ATM, server)',
            'The words "shall" and "must"',
            'Numbers and limits',
            'Conditions (if, when, even when) and outcomes',
            'The font and colours of the document',
          ],
          answer: [0, 1, 2, 3],
          why: 'Actors, obligations, numbers, conditions and outcomes are the parts of a rule that become test steps and expected results. Layout is not.',
        },
        {
          q: 'Which plain sentence correctly restates **BR-4.2.3**?',
          doc: BRD_TRANSFERS,
          docTitle: 'BRD section 4.2: P2P transfers',
          options: [
            'The app must never allow a single transfer above 1,000.00 EUR.',
            'When the completed transfers of one account on one day would add up to more than its daily limit, the app must reject the new transfer.',
            'A customer may send at most 1,000.00 EUR per week.',
            'Failed transfers also count towards the daily limit.',
          ],
          answer: 1,
          why: 'The rule is about the daily total of completed transfers per account, compared with that account\'s own limit (1,000.00 is only the default).',
          hint: 'Read the rule word by word: per what, counted over what period, and which transfers count?',
        },
        {
          q: 'Step 3: which questions would you send the business analyst about **BR-4.2.3** and **BR-4.2.6**? Select all that apply.',
          doc: BRD_TRANSFERS,
          docTitle: 'BRD section 4.2: P2P transfers',
          options: [
            '"Promptly" means within how many seconds?',
            'Notified how: push, in-app message or both? And what if the customer refused push notifications?',
            'Which time zone defines the "calendar day" (a customer travelling abroad sends money at 23:30)?',
            'What colour should the Send button be?',
          ],
          answer: [0, 1, 2],
          why: 'Each of these could be read two ways and changes the expected result of a test. The button colour is not part of these rules.',
        },
        {
          q: 'Step 2: rewrite **BR-4.3.1** as "When ..., the system must ...". Which version is right?',
          doc: BRD_ATM,
          docTitle: 'BRD section 4.3: Failed ATM cash dispense',
          options: [
            'When the customer complains about an ATM, the bank must call them back.',
            'When the ATM reports that no cash came out, the system must reverse the debit automatically within 24 hours.',
            'When an ATM is out of service, the app must hide it on the map.',
            'The ATM must always dispense cash within 24 hours.',
          ],
          answer: 1,
          why: 'The trigger is the ATM\'s report, the outcome is an automatic reversal, and the number (24 hours) is kept. That sentence gives you a test straight away.',
        },
        {
          q: 'Step 4: which test ideas come from acceptance criterion 2 of PB-112? Select all that apply.',
          doc: STORY_BIOMETRIC,
          docTitle: 'User story PB-112: Biometric login',
          options: [
            'A matching scan opens the home screen (positive)',
            '2 failed scans: the app still offers biometrics (just below the boundary)',
            '3 failed scans: the PIN screen appears (on the boundary)',
            'Type 10 wrong PINs and expect the home screen',
          ],
          answer: [0, 1, 2],
          why: 'One positive case plus both sides of the "3 failures" boundary. Ten wrong PINs must lock the login (criterion 4), not open the app.',
        },
        {
          q: 'Which of these are risks that are **specific to mobile** apps (or much bigger on mobile)? Select all that apply.',
          options: [
            'An incoming phone call interrupts a transfer',
            'The network switches from Wi-Fi to 4G in the middle of a request',
            'Android power saving mode kills the app in the background',
            'The customer refused the notification permission',
            'The team uses Git for version control',
          ],
          answer: [0, 1, 2, 3],
          why: 'Calls, network changes, battery management and permissions all come from the phone itself. How the team stores code is not a product risk.',
          hint: 'Look for things that happen to the phone, not to the development team.',
        },
        {
          q: 'Which risk should get the **most** testing time in PocketBank 3.2.0?',
          options: [
            'The About screen shows the wrong year',
            'A double tap on Send creates two transfers and takes the money twice',
            'The app icon looks slightly blurry on one old phone',
            'The dark mode colours of the Settings screen are a bit too grey',
          ],
          answer: 1,
          why: 'Taking money twice is likely (people double tap all the time on a slow network) and has a huge impact: real money and trust are lost. BR-4.2.5 even makes it a written rule.',
          hint: 'Multiply likelihood by impact. Which one hurts a customer\'s wallet?',
        },
      ],
    }, {
      section: 'Scope and risks',
      md: `**Release under test:** PocketBank 3.2.0 for iOS and Android (phones).

**In scope:** login with PIN and biometrics, balance and transaction history, transfers, fees and limits,
push notifications, offline mode, the new transfer confirmation screen, iOS 18 and Android 15 support.

**Out of scope:** the web banking portal, tablets, the bank's back office, load testing of the backend.

| Risk | Example | Impact | Likelihood | How we test it |
|---|---|---|---|---|
| Money moved twice or lost | Double tap on Send, call during a transfer (BR-4.2.5) | High | High | Interruption and network cases, transfer data checks |
| Limits not enforced | More than the daily limit sent in one day (BR-4.2.3) | High | Medium | Boundary value cases, daily limit query |
| Session not ended | Stolen phone still logged in after logout | High | Medium | Logout case, session log check |
| Device and OS fragmentation | Crash on one Android version | High | High | Device matrix, crash log analysis |
| Wrong or missing push | "Money sent" for a failed transfer | Medium | Medium | Push cases, notification log check |
| Accessibility | Balance cut off with large fonts | Medium | Medium | Largest font size case |

**Open questions for the analyst**
1. BR-4.2.3: which time zone defines the calendar day?
2. BR-4.2.6: "promptly" means within how many seconds, and by push, in-app message or both?
3. BR-4.2.2: is exactly 2,000.00 allowed? (The wireframe says yes; the BRD says "between".)`,
    }),
    step('plan', {
      id: 'plan-devices',
      title: 'Device and OS Coverage Matrix',
      blurb: 'Choose a small set of phones and OS versions that covers most customers.',
      instructions: `# Device and OS Coverage Matrix

There are thousands of Android phone models and several iOS versions in use. You cannot test on all of them,
so you choose a **coverage matrix**: a short list of devices and OS versions that together represent
most of your customers and the riskiest combinations.

## How to choose devices
1. **Use analytics**: which devices and OS versions do *your* customers actually use?
2. **Cover the extremes**: the **oldest supported** OS version, the **newest** one, a **small screen** and a **low-end** phone.
3. **Mix manufacturers** on Android: Samsung, Google and Xiaomi each change Android in their own way
   (for example aggressive battery saving).

PocketBank's analytics for last month:

| Platform | OS version | Share of customers |
|---|---|---|
| iOS | 18 | 24% |
| iOS | 17 | 14% |
| iOS | 16 (oldest supported) | 4% |
| Android | 14 | 27% |
| Android | 15 | 11% |
| Android | 13 | 13% |
| Android | 12 (oldest supported) | 7% |

## Emulators or real phones?
Emulators and simulators are fast and free, which makes them great for layouts and quick checks.
Some things need a **real device**: biometrics, real push notifications, phone calls, battery behaviour,
the camera and real network handovers.

## Your task
Answer the questions. When you pass, the **Device coverage** matrix is added to the test plan.`,
      hints: [
        'Start from the analytics table: which versions have the biggest share of customers?',
        'Boundaries apply to OS versions too: the oldest supported version is where old code paths live.',
        'Ask yourself: can a simulator receive a real phone call or scan a real fingerprint?',
      ],
      questions: [
        {
          q: 'Why does a QA team use a coverage matrix instead of testing every phone on the market?',
          options: [
            'Because only iPhones need testing',
            'Because testing every device is impossible; a well-chosen set covers most customers and the riskiest combinations',
            'Because emulators find every bug',
            'Because the app store tests all devices for you',
          ],
          answer: 1,
          why: 'There are far too many devices. A matrix based on real usage and extremes gives the most confidence for the time spent.',
        },
        {
          q: 'Using the analytics table, which **two** OS versions must be in the matrix because they have the most customers?',
          options: ['iOS 16 and Android 12', 'iOS 18 and Android 14', 'iOS 17 and Android 15', 'Android 13 and Android 15'],
          answer: 1,
          why: 'iOS 18 (24%) and Android 14 (27%) together cover more than half of all customers.',
          hint: 'Compare the share column.',
        },
        {
          q: 'iOS 16 has only 4% of customers. Why is it still in the matrix?',
          options: [
            'It is the oldest supported version: a boundary where old code paths and missing APIs cause bugs',
            'Because Apple requires it',
            'It should not be: drop everything under 10%',
            'Because it is the newest version',
          ],
          answer: 0,
          why: 'The oldest supported OS version is a boundary value. If the app claims to support iOS 16, someone has to check it works there.',
        },
        {
          q: 'Which tests really need a **physical phone** rather than an emulator or simulator? Select all that apply.',
          options: [
            'Logging in with a real fingerprint or Face ID',
            'An incoming phone call during a transfer',
            'Battery saver killing the app in the background',
            'Checking that a label is spelled correctly',
          ],
          answer: [0, 1, 2],
          why: 'Biometrics, real calls and battery management depend on real hardware and the manufacturer\'s software. A spelling check works anywhere.',
        },
      ],
    }, {
      section: 'Device coverage',
      md: `Chosen from last month's analytics (covers about 90% of customers) plus the extremes.

| Device | OS | Why it is in the matrix | Networks |
|---|---|---|---|
| iPhone 15 | iOS 18 | Most used iOS version, Face ID | Wi-Fi, 4G, offline |
| iPhone 13 | iOS 17 | Second iOS version | Wi-Fi, 4G |
| iPhone SE (2nd gen) | iOS 16 | Oldest supported iOS, small 4.7 inch screen, Touch ID | Wi-Fi, offline |
| Samsung Galaxy S23 | Android 14 | Most used Android version, Samsung skin | Wi-Fi, 4G, offline |
| Google Pixel 8 | Android 15 | Newest Android, plain Android | Wi-Fi, 4G |
| Samsung Galaxy A14 | Android 13 | Low-end phone with little memory | Wi-Fi, 3G |
| Xiaomi Redmi Note 10 | Android 12 | Oldest supported Android, aggressive battery saver | Wi-Fi, 4G |

Real devices: all seven, for biometrics, calls, push and battery cases. Emulators and simulators: extra layout checks.`,
    }),
    step('plan', {
      id: 'plan-criteria',
      title: 'Entry and Exit Criteria',
      blurb: 'Agree when testing can start and when the app is good enough for the stores.',
      instructions: `# Entry and Exit Criteria

Two simple lists stop endless arguments later:

- **Entry criteria**: what must be true before testing can **start**.
- **Exit criteria**: what must be true before testing is **finished** and the release can go to the stores.

Good criteria are **measurable**. "The app feels stable" is an opinion; "crash-free sessions are at least
99.5% in the beta" is a number anybody can check.

| Type | PocketBank example |
|---|---|
| Entry | Build 3.2.0 is installed on all matrix devices (TestFlight for iOS, internal track for Android) |
| Entry | Test accounts with known balances and limits exist in the test backend |
| Exit | Every High priority test case has been executed |
| Exit | No open Critical or Major bugs |
| Exit | Crash-free sessions of at least 99.5% |

## Mobile twist: you cannot take a release back
A website can be fixed in minutes. A mobile release goes through **store review** and then sits on customers'
phones until they update. That is why mobile exit criteria are usually strict.

## Test data is an entry criterion too
A bank never tests with real customers' money or identities. The bank's **test data guideline** (QA-GL-04 on
the Documents tab) says which data you may use. Read it with the same method as the BRD: each rule becomes
"When ..., we must ..." and a check before testing starts.

## Your task
Answer the questions. When you pass, the **Entry and exit criteria** section is added to the test plan and the
test data guideline unlocks its plain-language translation.`,
      hints: [
        'Entry is about being ready to test; exit is about being ready to release.',
        'Measurable means you could answer it with a number or a clear yes or no.',
        'For test data, ask: could this value belong to a real person or a real card?',
      ],
      questions: [
        {
          q: 'A teammate wants to copy last week\'s production database to the test backend "to get realistic balances". Which rules of the guideline does that break, and what should you do?',
          doc: TEST_DATA,
          docTitle: 'Test data management guideline QA-GL-04',
          options: [
            'Nothing is broken: production data is the most realistic',
            'TD-1: real customer data may not be used. Use synthetic profiles or a masked copy with names, IBANs, phones and emails replaced',
            'TD-2 only: the card numbers must be deleted, everything else may stay',
            'TD-4: the data must be reset, so copy it again every day',
          ],
          answer: 1,
          why: 'Real customer data in a test system is a privacy and security breach. Synthetic or properly masked data gives realistic balances without exposing anyone.',
        },
        {
          q: 'Which of these is an **entry** criterion?',
          options: [
            'No open Critical bugs',
            'The 3.2.0 build is installed on every device in the matrix and test accounts exist',
            'The release notes are published in the App Store',
            'Crash-free sessions are above 99.5%',
          ],
          answer: 1,
          why: 'You cannot start testing without a build on the devices and test data. The others are about finishing.',
        },
        {
          q: 'Which exit criterion is **measurable**?',
          options: [
            'The app is good enough',
            'The testers feel confident',
            'Crash-free sessions are at least 99.5% and no Critical or Major bug is open',
            'Most things work',
          ],
          answer: 2,
          why: 'A percentage and a count of open bugs can be checked by anyone; feelings cannot.',
        },
        {
          q: 'Testing ends with one open **Critical** bug: money can be taken twice. The exit criteria say "no open Critical or Major bugs". What does that mean?',
          options: [
            'The exit criteria are met, ship it',
            'The exit criteria are not met: QA recommends not releasing until it is fixed and retested',
            'Delete the bug so the criteria are met',
            'Lower the severity to Minor',
          ],
          answer: 1,
          why: 'Exit criteria exist exactly for this moment. Changing the bug to make the numbers look good hides a real risk from customers.',
        },
        {
          q: 'Why are exit criteria for mobile releases often **stricter** than for websites?',
          options: [
            'Phones are slower',
            'A release goes through store review and stays on customers\' phones until they update, so a bad release cannot be fixed instantly',
            'Mobile testers are stricter people',
            'Stores forbid bug fixes',
          ],
          answer: 1,
          why: 'Store review takes time and customers update slowly, so a broken version keeps hurting people for days or weeks.',
        },
      ],
    }, {
      section: 'Entry and exit criteria',
      md: `**Entry criteria**
- Build 3.2.0 (3200) installed on all seven matrix devices (TestFlight and the Google Play internal track)
- Test backend running with the five synthetic test accounts, their balances, daily limits and KYC status (QA-GL-04)
- Only published test card numbers; no real customer data anywhere in the test environment
- Crash reporting and push notifications enabled in the test build

**Exit criteria**
- 100% of High priority test cases executed
- No open Critical or Major bugs (Minor bugs allowed if the product owner accepts them)
- Crash-free sessions of at least 99.5% in the beta
- Money data checks clean: balances match history, no duplicate transfers, limits respected

**Suspension:** testing stops if a build cannot be installed or a crash blocks login on any matrix device.`,
    }),

    // ================================================================== DESIGN
    step('design', {
      id: 'design-cases',
      title: 'Mobile Test Cases',
      blurb: 'Gestures, rotation, calls, offline, push, font size and limits.',
      instructions: `# Mobile Test Cases

A test case describes **one** check: the starting state, the steps and the expected result.
On mobile you test the normal flows **plus** everything the phone can do to your app.

| Mobile technique | What you do | What you expect in PocketBank |
|---|---|---|
| Gestures | Pull to refresh, swipe to delete a payee, double tap | Balance refreshes; delete asks for confirmation; a double tap does not act twice |
| Rotation | Turn the phone while a form is filled in | No crash, the entered amount and payee are kept |
| Interruption | Receive a call, an alarm or a low battery warning mid-flow | The app resumes on the same screen, nothing is sent twice |
| Offline then reconnect | Airplane mode after tapping Send, then back online | The transfer is sent exactly once and its status is correct |
| Push tap | Tap a notification while the app is closed | Login first, then the right transaction opens |
| Accessibility font size | Set the largest system font | Amounts and buttons are readable, nothing is cut off |

## Boundary values
Limits are where bugs hide. For a daily limit of **1000.00** you test **just below, on and just above** it:
999.99 (accepted), 1000.00 (accepted), 1000.01 (rejected). Money has two decimals, so "just above" is one cent.

## Test cases from documents
Two more documents feed this step (Documents tab):

- **Wireframe annotations** for the Amount screen: every annotation (an error text, a disabled button, a
  minimum touch size) is an expected result waiting to be written down.
- The **compliance rulebook** (AML and KYC). AML rules catch money laundering; a typical one targets
  **structuring**: splitting money into several amounts just under a threshold so no single one looks suspicious.
  A band like "900.00 to 999.99" has two boundaries **and** a time window: test all three.

Use the reading method from the first step: plain sentence, open questions, then positive, negative and boundary tests.

## Your task
Answer the questions. When you pass, 18 test cases appear on the **test-case board**.`,
      hints: [
        'For each technique, ask: what should the customer see, and what must never happen to their money?',
        'A boundary needs values on both sides of the limit and the limit itself; a time window is a boundary too.',
        'A notification can contain private data: think about what must happen before the transaction is shown.',
      ],
      questions: [
        {
          q: 'Annotation **A2**: which test case and expected result does it give you?',
          doc: WIREFRAME,
          docTitle: 'Screen T-2 "Amount", wireframe annotations',
          options: [
            'Type 2000.01: the error "The maximum per transfer is 2,000.00 EUR" appears under the amount and Send stays disabled',
            'Type 2000.01: the app crashes',
            'Type 2000.01: any error text is fine as long as something red appears',
            'Type 500.00: the error "Enter an amount" appears',
          ],
          answer: 0,
          why: 'The annotation gives the exact text, and A3 adds that Send stays disabled. An expected result should be that precise.',
        },
        {
          q: 'Which test ideas does **AML-07** lead to? Select all that apply.',
          doc: COMPLIANCE,
          docTitle: 'Compliance rulebook: AML and KYC',
          options: [
            '3 transfers of 950.00 within 24 hours: an AML alert is raised and the customer sees nothing',
            '2 transfers of 950.00 within 24 hours: no alert (one below the count boundary)',
            '3 transfers of 899.99 within 24 hours: no alert (just below the band)',
            '3 transfers of 950.00 within 24 hours: the app shows "Suspicious activity detected" to the customer',
          ],
          answer: [0, 1, 2],
          why: 'A positive case plus the boundaries of the count and the amount band. Showing the alert to the customer would break AML-11 (no tipping off).',
          hint: 'Read AML-11 too: who may see an alert?',
        },
        {
          q: 'A customer\'s ID document expired yesterday, so their KYC status is EXPIRED. Using **KYC-02**, what is the expected result when they open the app?',
          doc: COMPLIANCE,
          docTitle: 'Compliance rulebook: AML and KYC',
          options: [
            'Login is blocked completely',
            'They can log in and see the balance, but a transfer is refused',
            'Everything works as usual until the end of the month',
            'The account is closed',
          ],
          answer: 1,
          why: 'KYC-02 only stops transfers; logging in and viewing the balance remain possible. Both halves of the rule need a test.',
        },
        {
          q: 'You rotate the phone on the transfer confirmation screen. What is the **expected result**?',
          options: [
            'The app restarts on the home screen',
            'The screen redraws in landscape, the amount and payee are still filled in and nothing crashes',
            'The transfer is sent automatically',
            'Rotation is not worth testing in a banking app',
          ],
          answer: 1,
          why: 'Rotation destroys and recreates the screen on Android. Losing the data or crashing is a classic mobile bug.',
        },
        {
          q: 'You tap Send, switch on airplane mode straight away, wait 30 seconds and switch it off. What should happen?',
          options: [
            'The transfer is sent exactly once and its status (pending, then completed) is shown correctly',
            'The transfer is sent twice to be safe',
            'The app crashes, which is fine because the network was off',
            'The money leaves the account but no transfer is recorded',
          ],
          answer: 0,
          why: 'Exactly once is the rule for money: a retry after reconnecting must not create a second transfer, and the customer must see the real status.',
        },
        {
          q: 'The daily limit is 1000.00 EUR and nothing has been sent today. Which set of amounts tests the limit boundary best?',
          options: ['10.00, 500.00, 900.00', '999.99, 1000.00, 1000.01', '1000.00 only', '5000.00, 10000.00'],
          answer: 1,
          why: 'Just below, on and just above the limit. If the developer wrote >= instead of >, only 1000.00 reveals it.',
          hint: 'Boundary value analysis looks at the edges, not the middle.',
        },
        {
          q: 'A "Money received" notification is tapped while PocketBank is closed. What is the correct expected result?',
          options: [
            'The transaction opens immediately without any login',
            'The app asks for the PIN or biometrics, then opens that transaction\'s details',
            'The app opens the home screen and ignores the notification',
            'Nothing happens',
          ],
          answer: 1,
          why: 'The deep link must still respect security: log in first, then go straight to the transaction the notification was about.',
        },
        {
          q: 'The phone is set to the **largest system font size**. What do you check? Select all that apply.',
          options: [
            'The balance is fully visible and not cut off',
            'Buttons like Send can still be read and tapped',
            'The amount field still accepts input',
            'The font size setting is ignored by the app so the layout never changes',
          ],
          answer: [0, 1, 2],
          why: 'People with low vision rely on large fonts. The app should adapt to them, not ignore the setting.',
        },
      ],
    }, {
      testCases: [
        { id: 'TC-01', title: 'Log in with the correct 6-digit PIN', priority: 'High', type: 'Functional' },
        { id: 'TC-02', title: 'Five wrong PINs lock the login for 30 minutes', priority: 'High', type: 'Security' },
        { id: 'TC-03', title: 'Log in with Face ID or fingerprint, fall back to PIN when it fails', priority: 'High', type: 'Functional' },
        { id: 'TC-04', title: 'Balance equals the sum of the transaction history', priority: 'High', type: 'Functional' },
        { id: 'TC-05', title: 'Daily limit: 1000.00 in one day is accepted, one cent more is rejected', priority: 'High', type: 'Functional' },
        { id: 'TC-06', title: 'Double tap on Send creates only one transfer', priority: 'High', type: 'Functional' },
        { id: 'TC-07', title: 'Incoming call during a transfer: sent once, app resumes on the same screen', priority: 'High', type: 'Interruption' },
        { id: 'TC-08', title: 'Offline right after Send, then reconnect: transfer sent exactly once', priority: 'High', type: 'Network' },
        { id: 'TC-09', title: 'Rotate the transfer confirmation screen: data kept, no crash', priority: 'Medium', type: 'Usability' },
        { id: 'TC-10', title: 'Tap a push notification with the app closed: login, then transaction details', priority: 'Medium', type: 'Functional' },
        { id: 'TC-11', title: '"Money sent" push only for completed transfers', priority: 'High', type: 'Functional' },
        { id: 'TC-12', title: 'Largest system font: balance and buttons readable, nothing cut off', priority: 'Medium', type: 'Accessibility' },
        { id: 'TC-13', title: 'Logout ends the session on the server', priority: 'High', type: 'Security' },
        { id: 'TC-14', title: 'Low battery warning and power saving mode during a transfer', priority: 'Low', type: 'Interruption' },
        { id: 'TC-15', title: 'Pull to refresh the balance; swipe to delete a payee asks for confirmation', priority: 'Medium', type: 'Usability' },
        { id: 'TC-16', title: 'Smoke test on every device in the matrix (install, launch, log in)', priority: 'High', type: 'Compatibility' },
        { id: 'TC-17', title: 'Amount field: 0.01 and 2000.00 accepted; empty, 0.00 and 2000.01 show the wireframe error texts', priority: 'High', type: 'Functional' },
        { id: 'TC-18', title: 'AML-07: 3 transfers between 900.00 and 999.99 in 24 hours raise a hidden alert', priority: 'High', type: 'Compliance' },
      ],
    }),
    {
      id: 'design-fees',
      title: "Instant Transfer Fee with Banker's Rounding",
      kind: 'implement',
      stage: 'design',
      concept: 'design',
      difficulty: 'easy',
      blurb: 'Read the fee matrix, then code the fee rule and its boundary tests pass.',
      instructions: `# Instant Transfer Fee with Banker's Rounding

Rules from documents often turn into **automated checks**. Here you read one line of the bank's **fee matrix**
(Documents tab) and code it. The tests, already written for you, are the boundary values a QA engineer
derives from that line.

## Read the rule first
> Instant transfer fee (standard account): 0.5% of the amount, min 0.20, max 5.00 EUR.
> Rounded to the cent with banker's rounding (half to even).

Plain sentence: **when a standard customer sends an instant transfer, the fee must be 0.5% of the amount,
rounded to the cent half-to-even, and never below 0.20 or above 5.00 EUR.**

## Why cents?
Computers store numbers like 0.1 inexactly, so banks calculate money in **whole cents**:
41.00 EUR is \`4100\`, and a fee of 0.20 EUR is \`20\`.

## What is banker's rounding?
Normal school rounding always sends .5 up. Banks process millions of fees, so always rounding up would
quietly overcharge customers. **Banker's rounding** sends an exact .5 to the nearest **even** number,
so half the ties go up and half go down.

| Raw fee (cents) | School rounding | Banker's rounding |
|---|---|---|
| 20.4 | 20 | 20 |
| 20.6 | 21 | 21 |
| 20.5 | 21 | **20** (20 is even) |
| 21.5 | 22 | **22** (22 is even) |

## Examples
| Amount | amountCents | 0.5% (raw) | Rounded | After min and max | Fee |
|---|---|---|---|---|---|
| 50.00 EUR | 5000 | 25 | 25 | 25 | 0.25 EUR |
| 41.00 EUR | 4100 | 20.5 | 20 | 20 | 0.20 EUR |
| 10.00 EUR | 1000 | 5 | 5 | 20 (minimum) | 0.20 EUR |
| 2000.00 EUR | 200000 | 1000 | 1000 | 500 (maximum) | 5.00 EUR |

## Your task
Pick JavaScript or Python and fill in the TODOs, then press **Run tests**.
- **JavaScript** has no banker's rounding built in: finish \`roundHalfEven\` (TODO 1), use it (TODO 2), apply min and max (TODO 3).
- **Python**'s \`round()\` already rounds half to even: use it (TODO 1) and apply min and max (TODO 2).

Open the **Tests** tab to see every boundary that is checked.`,
      hints: [
        'Run the tests first: the failing names tell you which part is missing (rounding, minimum or maximum).',
        'For the limits, first raise the fee to at least 20, then lower it to at most 500: min(500, max(20, fee)).',
        'JavaScript TODO 1: `return down % 2 === 0 ? down : down + 1;`. Python TODO 1: `fee = round(raw)`.',
      ],
      starter: { javascript: feeJs.starter, python: feePy.starter },
      tests: { javascript: feeJs.tests, python: feePy.tests },
      solution: { javascript: feeJs.solution, python: feePy.solution },
      artifact: {
        testCases: [
          { id: 'TC-19', title: 'Instant fee is 0.5%, at least 0.20 and at most 5.00 EUR (10.00, 40.00, 1000.00, 2000.00)', priority: 'High', type: 'Functional' },
          { id: 'TC-20', title: "Half-cent fees use banker's rounding (41.00 gives 0.20, 43.00 gives 0.22)", priority: 'Medium', type: 'Functional' },
        ],
      },
    },

    // ================================================================== EXECUTE
    {
      id: 'exec-ledger',
      title: 'Does the Balance Add Up?',
      kind: 'sql',
      stage: 'execute',
      concept: 'execute',
      difficulty: 'easy',
      blurb: 'Compare each account balance with the sum of its transactions.',
      instructions: `# Does the Balance Add Up?

The home screen shows a **balance**. The history screen shows the **transactions**. They must agree:
the balance must equal the sum of every transaction (money in is positive, money out is negative).
Testing the screens on a phone only shows one customer at a time; a query checks **every account at once**.

## Start from the data dictionary
Database checks come from the **data dictionary** (Documents tab). Read its rule with the method you know:

> accounts.balance, numeric(10,2): Must equal the sum of transactions.amount for the account, to the exact cent.

| Method step | Result |
|---|---|
| Plain sentence | For every account, the balance must equal the sum of its transactions, to the cent |
| Ambiguity to ask about | Do pending transfers count? (Here: no, only posted transactions) |
| Test idea | A query comparing the two numbers for every account: it must return no rows |

The **end-of-day batch schedule** explains how a mismatch can appear: the 23:30 APPLY_REFUNDS job updates the
ledger and the balance, and it "must be idempotent", meaning a rerun must not post anything twice. The operations
log says it was restarted on 2026-11-22. Keep that in mind when you look at your result.

## Example
| Account | Transactions | Sum | Balance shown | Verdict |
|---|---|---|---|---|
| Example A | +100.00, -30.00 | 70.00 | 70.00 | OK |
| Example B | +100.00, -30.00 | 70.00 | 120.00 | Bug: 50.00 appeared from nowhere |

## The SQL you need
- \`JOIN\` puts each transaction next to its account.
- \`GROUP BY\` makes one row per account, and \`SUM(t.amount)\` adds up its transactions.
- \`HAVING\` filters **groups** (WHERE cannot use SUM). \`<>\` means "is not equal to".

\`\`\`sql
HAVING a.balance <> SUM(t.amount)
\`\`\`

## Your task
The starter query already lists every account with its balance and the sum of its transactions.
Add a \`HAVING\` line so that **only accounts whose balance does not match** are returned.

Expected columns: **id, balance, ledger_total**, sorted by id. This is test case **TC-04**.

${SQL_TABLES}`,
      hints: [
        'Run the starter first: you get all 5 accounts. Look for the row where the two numbers differ.',
        'HAVING goes after GROUP BY and before ORDER BY.',
        'The missing line is `HAVING a.balance <> SUM(t.amount)`.',
      ],
      seedSql,
      starter: {
        sql: `-- One row per account: the balance the app shows, and what its transactions add up to.
SELECT a.id,
       a.balance,
       SUM(t.amount) AS ledger_total
FROM accounts a
JOIN transactions t ON t.account_id = a.id
GROUP BY a.id, a.balance
-- TODO: keep only the accounts where balance is NOT equal to SUM(t.amount)

ORDER BY a.id;
`,
      },
      solution: `SELECT a.id, a.balance, SUM(t.amount) AS ledger_total
FROM accounts a
JOIN transactions t ON t.account_id = a.id
GROUP BY a.id, a.balance
HAVING a.balance <> SUM(t.amount)
ORDER BY a.id;`,
      ordered: true,
      artifact: {
        results: [{ id: 'TC-04', status: 'fail', bug: 'BUG-1' }],
        bugs: [{
          id: 'BUG-1',
          title: 'Balance of ACC-103 is 50.00 higher than its transaction history',
          severity: 'Critical',
          priority: 'High',
          steps: ['Log in as Aisha Khan (ACC-103)', 'Read the balance on the home screen', 'Add up every transaction on the history screen'],
          expected: 'Balance 1105.00, equal to the sum of the transactions',
          actual: 'Balance 1155.00: the 50.00 Gym Club refund of 2026-11-22 was added to the balance twice (APPLY_REFUNDS was rerun that night, so the job is not idempotent)',
        }],
      },
    },
    {
      id: 'exec-transfers',
      title: 'Daily Transfer Audit',
      kind: 'sql',
      stage: 'execute',
      concept: 'execute',
      difficulty: 'easy',
      blurb: 'Find double-tapped transfers and days over the daily limit.',
      instructions: `# Daily Transfer Audit

Two of the riskiest mobile money bugs leave clear traces in the \`transfers\` table:

| Bug | Trace in the data |
|---|---|
| A double tap (or a retry after a network drop) sent the same transfer twice | Two transfers with the **same client_ref**. The app creates one client_ref per tap on Send, so a retry must reuse it and the server must refuse the second copy. |
| The daily limit was not enforced | The **completed** transfers of one account on one day add up to **more than** \`max_per_day\` |

## What the documents promise
The **API contract** for \`POST /transfers\` (Documents tab) says about the \`Idempotency-Key\` header, which the
server stores as \`transfers.client_ref\`:

> One UUID per tap on Send. A retry with the same key within 24 hours returns the original transfer and never creates a second one.

Plain sentence: **when the same key arrives twice, the server must answer 200 with the first transfer and must not
create or charge a second one.** So two completed transfers with the same \`client_ref\` prove a **server-side** bug,
whatever the app did. BRD rule BR-4.2.3 and the fee matrix add the second rule: completed transfers per account
per calendar day must not exceed the daily limit.

## One audit row per account per day
\`created_at::date\` turns a timestamp like \`2026-11-14 10:20:00\` into the day \`2026-11-14\`.
Grouping by account and day gives one row per account per day, with:

- \`COUNT(*)\`: how many transfers were recorded
- \`COUNT(DISTINCT t.client_ref)\`: how many different taps on Send they came from
- \`SUM(t.amount)\`: how much was sent

If \`COUNT(*)\` is bigger than \`COUNT(DISTINCT t.client_ref)\`, some tap was recorded twice.

## Watch the details
- **Failed** transfers did not move money, so they do not count towards the limit.
- Exactly **on** the limit is allowed. Use \`>\`, not \`>=\`.

## Your task
Complete the starter query (two TODOs) so it returns only the **suspicious days**: days with a duplicated
client_ref **or** a total above the daily limit. Combine the two conditions with \`OR\`.

Expected columns: **from_account, day, transfers, requests, total, max_per_day**, sorted by account and day.
This covers test cases **TC-05** and **TC-06**.

${SQL_TABLES}`,
      hints: [
        'TODO 1 is a WHERE line: `WHERE t.status = \'completed\'`. It goes before GROUP BY.',
        'TODO 2 is a HAVING line with two conditions joined by OR: one compares COUNT(*) with COUNT(DISTINCT t.client_ref), the other compares SUM(t.amount) with d.max_per_day.',
        'Lea Martin (ACC-105) sent exactly 1000.00 on 2026-11-16. That is allowed: if she appears in your result, check your > sign.',
      ],
      seedSql,
      starter: {
        sql: `-- Daily transfer audit: one row per account per day.
SELECT t.from_account,
       t.created_at::date AS day,
       COUNT(*) AS transfers,
       COUNT(DISTINCT t.client_ref) AS requests,
       SUM(t.amount) AS total,
       d.max_per_day
FROM transfers t
JOIN daily_limits d ON d.account_id = t.from_account
-- TODO 1: count only transfers whose status is 'completed'

GROUP BY t.from_account, t.created_at::date, d.max_per_day
-- TODO 2: keep only suspicious days:
--         more transfers than requests  OR  a total above max_per_day

ORDER BY t.from_account, day;
`,
      },
      solution: `SELECT t.from_account,
       t.created_at::date AS day,
       COUNT(*) AS transfers,
       COUNT(DISTINCT t.client_ref) AS requests,
       SUM(t.amount) AS total,
       d.max_per_day
FROM transfers t
JOIN daily_limits d ON d.account_id = t.from_account
WHERE t.status = 'completed'
GROUP BY t.from_account, t.created_at::date, d.max_per_day
HAVING COUNT(*) > COUNT(DISTINCT t.client_ref) OR SUM(t.amount) > d.max_per_day
ORDER BY t.from_account, day;`,
      ordered: true,
      artifact: {
        results: [
          { id: 'TC-05', status: 'fail', bug: 'BUG-3' },
          { id: 'TC-06', status: 'fail', bug: 'BUG-2' },
          { id: 'TC-17', status: 'pass' },
        ],
        bugs: [
          {
            id: 'BUG-2',
            title: 'Double tap on Send creates two transfers and takes the money twice (iOS)',
            severity: 'Critical',
            priority: 'High',
            steps: ['Log in as Maria Lopez (ACC-101) on iPhone 15, iOS 18, app 3.2.0, slow 3G', 'Send 85.50 to Paul Meyer', 'Tap Send twice quickly'],
            expected: 'One transfer: the API contract says a repeated Idempotency-Key (client_ref ios-a2) returns the original transfer with 200',
            actual: 'Transfers 1004 and 1005 both completed with client_ref ios-a2; 171.00 left the account',
          },
          {
            id: 'BUG-3',
            title: 'Daily limit not enforced: ACC-102 sent 1150.00 with a 1000.00 limit',
            severity: 'Major',
            priority: 'High',
            steps: ['Log in as Tom Becker (ACC-102) on Galaxy S23, Android 14, app 3.2.0', 'Send 600.00 to Electro Store', 'On the same day send 550.00 to Electro Store'],
            expected: 'The second transfer is rejected with "Daily limit reached"',
            actual: 'Both transfers completed (1006 and 1007), 1150.00 sent in one day',
          },
        ],
      },
    },
    {
      id: 'exec-sessions-push',
      title: 'Logged Out but Still In, and Wrong Pushes',
      kind: 'mongo',
      stage: 'execute',
      concept: 'execute',
      difficulty: 'easy',
      blurb: 'Find sessions alive after logout and "Money sent" pushes for failed transfers.',
      instructions: `# Logged Out but Still In, and Wrong Pushes

The app's server logs every **login session** and every **push notification** in MongoDB.
Two quick \`find()\` checks tell you whether two important promises are kept.

## Check 1: logout must end the session
When a customer logs out, the server must set \`loggedOutAt\` **and** \`active: false\`. A session that has a
\`loggedOutAt\` time but is still \`active: true\` means an old token keeps working: anyone holding the phone
(or the token) can still move money.

| Session | loggedOutAt | active | Verdict |
|---|---|---|---|
| Example 1 | '2026-11-10T20:12:00Z' | false | OK: logged out |
| Example 2 | null | true | OK: currently logged in |
| Example 3 | '2026-11-05T12:10:00Z' | true | Bug: logged out but still active |

The rule comes from the **security standard** (Documents tab):

> SEC-4.3: Logout shall invalidate the session on the server. Any later call with the old token returns 401.

Plain sentence: **when the customer logs out, the server must end the session, so the old token stops working.**
Logging out in the app is not enough: the server side is what protects a stolen phone.

## Check 2: "Money sent" only when money was sent
A push of type \`'transfer_sent'\` tells the customer their payment worked. If its \`transferStatus\` is
\`'failed'\`, the customer believes a rent payment went through when it did not.
(A \`'transfer_failed'\` push for a failed transfer is correct.)

The **sequence diagram** (Documents tab) shows who sends which push:

\`\`\`text
6. Notification service consumes transfers.events
       TransferCompleted -> push "Money sent"
       TransferFailed    -> push "Transfer failed"
       (no push is sent while a transfer is PENDING)
\`\`\`

Plain sentence: **only a completed transfer may trigger "Money sent"; a failed one must trigger "Transfer failed".**

## Filters you need
\`\`\`js
{ field: value }                    // equals
{ field: { $ne: null } }            // is not null
{ a: 1, b: 2 }                      // both conditions must be true (AND)
\`\`\`

## Your task
Fill in the two empty filters in the starter code:
1. \`zombieSessions\`: sessions where \`active\` is \`true\` **and** \`loggedOutAt\` is not \`null\`.
2. \`wrongPushes\`: notifications where \`type\` is \`'transfer_sent'\` **and** \`transferStatus\` is \`'failed'\`.

Keep the projections and sorting as they are. This covers test cases **TC-11** and **TC-13**.

${MONGO_COLLECTIONS}`,
      hints: [
        'Run the starter first: with empty filters {} you get every document. Then narrow them down.',
        'Filter 1 has two fields: `{ active: true, loggedOutAt: { $ne: null } }`.',
        'Filter 2 also needs two fields: with only transferStatus you would also catch N-09, which is a correct "Transfer failed" push.',
      ],
      seedMongo,
      starter: {
        mongodb: `// Check 1: sessions that are still active after the customer logged out.
const zombieSessions = await db.collection('device_sessions')
  .find({ /* TODO: active is true AND loggedOutAt is not null */ })
  .project({ _id: 1, platform: 1, os: 1, loggedOutAt: 1 })
  .sort({ _id: 1 })
  .toArray();

// Check 2: "Money sent" notifications for transfers that failed.
const wrongPushes = await db.collection('push_notifications')
  .find({ /* TODO: type is 'transfer_sent' AND transferStatus is 'failed' */ })
  .project({ _id: 1, transferId: 1, type: 1, transferStatus: 1 })
  .sort({ _id: 1 })
  .toArray();

return { zombieSessions, wrongPushes };
`,
      },
      solution: `const zombieSessions = await db.collection('device_sessions')
  .find({ active: true, loggedOutAt: { $ne: null } })
  .project({ _id: 1, platform: 1, os: 1, loggedOutAt: 1 })
  .sort({ _id: 1 })
  .toArray();
const wrongPushes = await db.collection('push_notifications')
  .find({ type: 'transfer_sent', transferStatus: 'failed' })
  .project({ _id: 1, transferId: 1, type: 1, transferStatus: 1 })
  .sort({ _id: 1 })
  .toArray();
return { zombieSessions, wrongPushes };`,
      ordered: true,
      artifact: {
        results: [
          { id: 'TC-01', status: 'pass' },
          { id: 'TC-03', status: 'pass' },
          { id: 'TC-11', status: 'fail', bug: 'BUG-5' },
          { id: 'TC-13', status: 'fail', bug: 'BUG-4' },
        ],
        bugs: [
          {
            id: 'BUG-4',
            title: 'Session stays active on the server after logout (iOS and Android)',
            severity: 'Major',
            priority: 'High',
            steps: ['Log in on Galaxy S23, Android 14, app 3.2.0', 'Tap Log out', 'Call the balance API with the old session token'],
            expected: 'The session is ended: active false, the old token is rejected',
            actual: 'Sessions S-04 (Android 14) and S-06 (iOS 18) have loggedOutAt set but are still active',
          },
          {
            id: 'BUG-5',
            title: '"Money sent" push notification sent for failed transfers',
            severity: 'Major',
            priority: 'High',
            steps: ['Log in as Jonas Weber (ACC-104), app 3.2.0', 'Send 300.00 to a payee while the transfer is made to fail', 'Watch the notifications'],
            expected: 'Only a "Transfer failed" push',
            actual: 'N-03 (transfer 1003) and N-10 (transfer 1012) say "Money sent" although both transfers failed',
          },
        ],
      },
    },
    {
      id: 'exec-crashes',
      title: 'Where Does the App Crash?',
      kind: 'mongo',
      stage: 'execute',
      concept: 'execute',
      difficulty: 'easy',
      blurb: 'Count crashes per OS version with an aggregation pipeline.',
      instructions: `# Where Does the App Crash?

Crash reporting tools (like Firebase Crashlytics) collect every crash from customers' phones. A single crash
tells you little; **grouping** them tells you where the problem is. If most crashes come from one OS version,
you have found a fragmentation bug.

## The aggregation pipeline
An aggregation is a list of **stages**. Documents flow through them like water through filters:

| Stage | What it does | Example |
|---|---|---|
| \`$match\` | keeps only matching documents (like find) | \`{ $match: { type: 'crash' } }\` |
| \`$group\` | one output document per value of \`_id\`, with counters | \`{ $group: { _id: '$os', crashes: { $sum: 1 } } }\` |
| \`$sort\` | orders the results; \`-1\` means highest first | \`{ $sort: { crashes: -1 } }\` |

\`'$os'\` (with a dollar sign) means "the value of the os field". \`{ $sum: 1 }\` adds 1 per document, so it counts.

## Your task
The \`app_events\` collection holds app starts **and** crashes. The starter pipeline already groups by OS,
but it counts every event. Fix it:

1. TODO 1: make \`$match\` keep only events whose \`type\` is \`'crash'\`.
2. TODO 2: add a \`$sort\` stage so the OS with the **most crashes comes first**.

Expected result: documents like \`{ _id: 'Android 14', crashes: 6 }\`, highest first.
This covers test cases **TC-09** and **TC-16**.

${MONGO_COLLECTIONS}`,
      hints: [
        'Run the starter: you see every OS, but the numbers include app starts. The filter belongs in $match.',
        "TODO 1: `{ $match: { type: 'crash' } }`.",
        'TODO 2: add `{ $sort: { crashes: -1 } }` as the last stage (remember the comma after the $group stage).',
      ],
      seedMongo,
      starter: {
        mongodb: `return db.collection('app_events').aggregate([
  // Stage 1. TODO 1: keep only crash events, e.g. { $match: { type: ... } }
  { $match: {} },
  // Stage 2: one result per OS version, counting the events.
  { $group: { _id: '$os', crashes: { $sum: 1 } } },
  // Stage 3. TODO 2: sort by crashes, highest first.
]).toArray();
`,
      },
      solution: `return db.collection('app_events').aggregate([
  { $match: { type: 'crash' } },
  { $group: { _id: '$os', crashes: { $sum: 1 } } },
  { $sort: { crashes: -1 } },
]).toArray();`,
      ordered: true,
      artifact: {
        results: [
          { id: 'TC-09', status: 'fail', bug: 'BUG-6' },
          { id: 'TC-16', status: 'pass' },
        ],
        bugs: [{
          id: 'BUG-6',
          title: 'Android 14: app crashes on the transfer confirmation screen when the phone is rotated',
          severity: 'Critical',
          priority: 'High',
          steps: ['Galaxy S23 or Pixel 7, Android 14, app 3.2.0, Wi-Fi', 'Start a transfer and open the confirmation screen', 'Rotate the phone to landscape'],
          expected: 'The screen redraws in landscape with the amount and payee kept',
          actual: 'The app crashes (IllegalStateException in TransferConfirmFragment). 6 of 9 crashes in 3.2.0 are on Android 14, on 4 different phone models',
        }],
      },
    },
    step('execute', {
      id: 'exec-crash-log',
      title: 'Reading a Crash Log',
      blurb: 'Find the device, the trigger and the guilty line in iOS and Android crash logs.',
      instructions: `# Reading a Crash Log

A crash log looks scary, but you only need four things from it to write a great bug report:

| What to find | Where it is in an iOS crash report | Where it is in Android logcat |
|---|---|---|
| Device, OS and app version | The header: Hardware Model, OS Version, Version | The Build line, or the crash tool's device panel |
| What kind of crash | Exception Type (for example EXC_BAD_ACCESS: the app used memory it should not) | The exception name after FATAL EXCEPTION |
| Where it crashed | The **Crashed** thread; the **first frame from the app's own code** (PocketBank, com.pocketbank) | The first "at com.pocketbank..." line |
| What the user did | Frames lower in the stack and lines just before the crash | Lines just before FATAL EXCEPTION |

A **stack trace** is read from the top: frame 0 is where the app was when it crashed, the frames below show
how it got there. System frames (UIKitCore, androidx, android.app) are rarely the culprit: look for the
app's own code.

## Your task
Answer the questions about the two crash logs below. Your teammates also finished the manual session in the
device lab, the AML check with the compliance team and the CI run of the fee unit tests; their results are
added to the board when you pass.`,
      hints: [
        'Read the header first: device, OS and app version are right there.',
        'Only one thread is marked "Crashed". Inside it, find the first line that belongs to PocketBank.',
        'In the Android log, look at the line just before FATAL EXCEPTION: what changed on the phone?',
      ],
      questions: [
        {
          q: 'On which device, OS and app version did this iOS crash happen?',
          code: IOS_CRASH,
          codeLang: 'text',
          options: [
            'iPhone 15, iOS 18.1, PocketBank 3.2.0 (3200)',
            'iPhone 13, iOS 17, PocketBank 3.1.0',
            'iPhone 15, iOS 22B83, PocketBank 4127',
            'Unknown: a crash log never contains this',
          ],
          answer: 0,
          why: 'Hardware Model, OS Version and Version in the header. 22B83 is the OS build number and 4127 is the process id, not versions.',
        },
        {
          q: 'In the same log, which line should the developers look at **first**?',
          code: IOS_CRASH,
          codeLang: 'text',
          options: [
            'Thread 1, frame 1: SessionRefresher.waitForToken()',
            'Thread 0, frame 0: TransactionDetailViewController.render(transaction:)',
            'Thread 0, frame 4: _dispatch_call_block_and_release',
            'The Incident Identifier',
          ],
          answer: 1,
          why: 'Thread 0 is the one that crashed, and frame 0 is the first (topmost) frame from PocketBank\'s own code. Thread 1 was only waiting.',
          hint: 'Find the thread marked "Crashed", then the topmost frame that belongs to PocketBank.',
        },
        {
          q: 'What was the customer doing when the iOS app crashed?',
          code: IOS_CRASH,
          codeLang: 'text',
          options: [
            'Logging in with Face ID',
            'Rotating the phone',
            'Opening the app by tapping a push notification, which tried to show a transaction',
            'Typing an amount',
          ],
          answer: 2,
          why: 'Reading upwards from frame 2: the notification was tapped (didReceive), the PushRouter opened it, and showing the transaction crashed. That is test case TC-10.',
        },
        {
          q: 'What triggered this Android crash?',
          code: ANDROID_CRASH,
          codeLang: 'text',
          options: [
            'The phone ran out of memory',
            'The screen was rotated to landscape, so the transfer confirmation screen was recreated and crashed while restoring its data',
            'The network dropped',
            'The user typed a wrong PIN',
          ],
          answer: 1,
          why: 'The line before the crash shows a configuration change to orientation=landscape. Android recreates the screen, and onViewStateRestored in TransferConfirmFragment crashes: that is BUG-6.',
        },
        {
          q: 'What belongs in the bug report for the iOS crash? Select all that apply.',
          options: [
            'The full crash log attached as a file',
            'Device model, OS version and app version with build number',
            'Steps to reproduce and how often it happens (for example 3 of 3 tries)',
            'The customer\'s PIN so developers can log in as them',
          ],
          answer: [0, 1, 2],
          why: 'Logs, environment and reproducible steps let developers fix it fast. A customer\'s PIN must never be shared: use a test account instead.',
        },
      ],
    }, {
      results: [
        { id: 'TC-02', status: 'pass' },
        { id: 'TC-07', status: 'pass' },
        { id: 'TC-08', status: 'pass' },
        { id: 'TC-10', status: 'fail', bug: 'BUG-7' },
        { id: 'TC-12', status: 'fail', bug: 'BUG-8' },
        { id: 'TC-14', status: 'pass' },
        { id: 'TC-15', status: 'pass' },
        { id: 'TC-18', status: 'pass' },
        { id: 'TC-19', status: 'pass' },
        { id: 'TC-20', status: 'pass' },
      ],
      bugs: [
        {
          id: 'BUG-7',
          title: 'iOS 18: app crashes when opened from a push notification',
          severity: 'Major',
          priority: 'High',
          steps: ['iPhone 15, iOS 18.1, app 3.2.0 (3200), 4G', 'Close PocketBank completely', 'Send money to the test account to get a "Money received" push', 'Tap the notification'],
          expected: 'Login with Face ID, then the transaction details open',
          actual: 'The app crashes (EXC_BAD_ACCESS in TransactionDetailViewController.render). 3 of 3 tries, crash log attached',
        },
        {
          id: 'BUG-8',
          title: 'Largest font size: balance on the home screen is cut off',
          severity: 'Minor',
          priority: 'Medium',
          steps: ['iPhone SE, iOS 16, app 3.2.0', 'Settings, Accessibility, Larger Text: largest size', 'Open PocketBank and log in'],
          expected: 'The whole balance is visible, wrapping or shrinking if needed',
          actual: 'The balance shows "1 064.8..." and the last digits are cut off',
        },
      ],
    }),

    // ================================================================== REPORT
    step('report', {
      id: 'report-bugs',
      title: 'Mobile Bug Reports, Severity and Priority',
      blurb: 'Write bug reports developers can act on and rank them correctly.',
      instructions: `# Mobile Bug Reports, Severity and Priority

A bug report is only useful if a developer can **reproduce** it. On mobile that means describing the
**environment** precisely, because the same steps may work on one phone and crash on another.

## What a mobile bug report contains

| Field | PocketBank example |
|---|---|
| Title | Android 14: app crashes when rotating the transfer confirmation screen |
| Device and OS | Pixel 7, Android 14 |
| App version and build | 3.2.0 (3200) |
| Network | Wi-Fi (or 4G, 3G, offline) |
| Steps | 1. Start a transfer 2. Open the confirmation screen 3. Rotate to landscape |
| Expected and actual | Screen redraws with data kept / app crashes |
| Frequency | 5 of 5 tries |
| Attachments | Screen recording (video), crash log, screenshot |

A short **screen recording** is gold on mobile: it shows the gestures, the timing and the exact screen.

## Severity vs priority
- **Severity**: how bad the impact is for the user or the business (Critical, Major, Minor, Trivial).
- **Priority**: how soon it must be fixed (High, Medium, Low). Usually decided with the product owner.

They often match, but not always:

| Bug | Severity | Priority | Why |
|---|---|---|---|
| Money taken twice on double tap | Critical | High | Real money lost, happens often |
| Bank name misspelled on the login screen | Trivial | High | Harmless, but every customer and the store reviewers see it |
| Crash in a hidden developer menu | Major | Low | Severe, but almost nobody can reach it |

## Learn from past incidents
Production **incident reports** (Documents tab) are some of the best reading a tester can do: they describe a
bug that already hurt customers, its root cause and the regression tests that were promised. Before you report
BUG-2, read INC-2026-0412 and compare its root cause with what you found in the data.

## Your task
Answer the questions. When you pass, the **Defects** section of the final report is written and the incident
report unlocks its plain-language translation.`,
      hints: [
        'A good title says where, what and under which condition, in one line.',
        'Severity is about impact; priority is about urgency. Read the table again for a bug where they differ.',
        'For the incident: in 0412 the two transfers had DIFFERENT keys. What did your audit query show for 1004 and 1005?',
      ],
      questions: [
        {
          q: 'In INC-2026-0412 the duplicates had different Idempotency-Keys. In 3.2.0, transfers 1004 and 1005 share client_ref **ios-a2**. What does that tell you?',
          doc: INCIDENT,
          docTitle: 'Incident INC-2026-0412: charged twice for one payment',
          options: [
            'It is exactly the same bug as 0412, so just reopen the incident',
            'This time the app reused the key correctly, but the server created a second transfer anyway: a new, server-side idempotency bug. Report it with both transfer ids and mention 0412',
            'Nothing: the same key means it is the same transfer',
            'The data is wrong, so there is no bug',
          ],
          answer: 1,
          why: 'Same symptom, different root cause. The contract says a repeated key must return the original transfer, so the server broke it. Linking the old incident shows the business it is a repeat risk.',
          hint: 'Compare the root cause in the incident with what the shared client_ref proves.',
        },
        {
          q: 'Which is the best bug title?',
          options: [
            'App broken!!!',
            'Crash',
            'Android 14: app crashes when rotating the transfer confirmation screen',
            'Please fix the transfer thing, it does not work for me',
          ],
          answer: 2,
          why: 'It says the platform, what happens and the trigger. A developer knows where to look before opening the report.',
        },
        {
          q: 'Which details are **essential** in a mobile bug report? Select all that apply.',
          options: [
            'Device model and OS version',
            'App version with build number',
            'Network type (Wi-Fi, 4G, offline)',
            'Steps, expected and actual result, plus a screen recording',
            'The tester\'s favourite phone brand',
          ],
          answer: [0, 1, 2, 3],
          why: 'Mobile bugs often depend on the device, OS, build and network. Without them a developer may never reproduce the problem.',
        },
        {
          q: 'The bank\'s name is misspelled on the login screen. Nothing else is wrong. What is the most realistic rating?',
          options: [
            'Severity Critical, priority Low',
            'Severity Trivial, priority High',
            'Severity Major, priority Low',
            'It is not a bug',
          ],
          answer: 1,
          why: 'Nobody is harmed, so the severity is trivial, but every customer and the store reviewers see it, so it should be fixed before release.',
          hint: 'Separate the two questions: how much harm does it do, and how soon does the business want it gone?',
        },
        {
          q: 'BUG-2: a double tap on Send takes the money twice. How do you rate it?',
          options: [
            'Severity Minor, priority Low: customers can call the bank',
            'Severity Critical, priority High',
            'Severity Trivial, priority High',
            'Severity Major, priority Low',
          ],
          answer: 1,
          why: 'Customers lose real money and a double tap on a slow network is common: highest impact and most urgent.',
        },
        {
          q: 'Why is a short **screen recording** so valuable in a mobile bug report?',
          options: [
            'It shows the exact gestures, timing and screens, which are hard to describe in words',
            'It replaces the steps to reproduce completely',
            'Stores require one',
            'It makes the report longer',
          ],
          answer: 0,
          why: 'A double tap, a rotation at the wrong moment or a notification tap are much clearer on video. Keep the written steps too.',
        },
      ],
    }, {
      section: 'Defects',
      md: `8 bugs found in PocketBank 3.2.0: 3 Critical, 4 Major, 1 Minor.

| Bug | Title | Severity | Priority | Found by |
|---|---|---|---|---|
| BUG-1 | Balance of ACC-103 is 50.00 higher than its history | Critical | High | Ledger query (PostgreSQL) |
| BUG-2 | Double tap on Send takes the money twice | Critical | High | Daily transfer audit (PostgreSQL) |
| BUG-3 | Daily limit not enforced (1150.00 of 1000.00) | Major | High | Daily transfer audit (PostgreSQL) |
| BUG-4 | Session stays active after logout | Major | High | Session log (MongoDB) |
| BUG-5 | "Money sent" push for failed transfers | Major | High | Notification log (MongoDB) |
| BUG-6 | Android 14 crash when rotating the transfer confirmation screen | Critical | High | Crash analytics (MongoDB) and logcat |
| BUG-7 | iOS 18 crash when opened from a push notification | Major | High | iOS crash report |
| BUG-8 | Balance cut off with the largest font size | Minor | Medium | Manual accessibility check |

**Example report, BUG-6**
- **Environment:** Pixel 7 and Galaxy S23, Android 14, PocketBank 3.2.0 (3200), Wi-Fi
- **Steps:** 1. Start a transfer of 20.00 to any payee 2. Open the confirmation screen 3. Rotate to landscape
- **Expected:** the screen redraws in landscape with amount and payee kept
- **Actual:** the app crashes with IllegalStateException in TransferConfirmFragment.onViewStateRestored
- **Frequency:** 5 of 5 tries on Android 14, 0 of 5 on Android 13 and 15
- **Attachments:** screen recording, logcat extract, crash analytics link

**Related incident:** BUG-2 repeats the symptom of INC-2026-0412 (charged twice), but with a new root cause:
the app reused the Idempotency-Key and the server still created a second transfer. The regression test promised
in 0412 (double tap Pay while the network drops) is now part of TC-06 and must run every release.`,
    }),
    step('report', {
      id: 'report-summary',
      title: 'Test Summary and Store Release Decision',
      blurb: 'Sum up the results and recommend go or no-go for the App Store and Google Play.',
      instructions: `# Test Summary and Store Release Decision

The last job of a test cycle is the **test summary report**: a one-page answer to "can we release?".
Managers read it in two minutes, so it leads with numbers and a clear recommendation.

## What goes into it
| Part | PocketBank 3.2.0 |
|---|---|
| Scope tested | 20 test cases from 12 source documents, 7 devices, money data in PostgreSQL, logs in MongoDB |
| Results | 12 passed, 8 failed |
| Bugs | 8 open: 3 Critical, 4 Major, 1 Minor |
| Exit criteria | Not met: Critical and Major bugs are open, crash-free sessions are below 99.5% |
| Recommendation | Go, no-go, or go with conditions |

## Releasing to the stores
- **App Store review** and **Google Play review** take time, and customers update slowly.
- A **staged (phased) rollout** releases to a small percentage of users first (for example 5%), so a bad
  crash hurts few people and the rollout can be paused.
- A staged rollout reduces the damage of **unknown** problems. It is not a way to ship **known** Critical bugs.

QA **recommends**; the product owner **decides**. Your recommendation must be honest and backed by data.

## Your task
Answer the questions. When you pass, the **Summary and recommendation** section completes the final report.`,
      hints: [
        'Compare the results with the exit criteria you agreed during planning.',
        'A staged rollout limits risk you do not know about; it does not fix risk you already know about.',
      ],
      questions: [
        {
          q: 'With 3 Critical and 4 Major bugs open, including money taken twice, what should QA recommend for 3.2.0?',
          options: [
            'Go: release to 100% of users today',
            'No-go: fix BUG-1 to BUG-7, retest them on the matrix devices, then release with a staged rollout',
            'Go, because the deadline is today',
            'No-go forever: cancel the release',
          ],
          answer: 1,
          why: 'The exit criteria are not met. A clear plan (fix, retest, staged rollout) is more useful than a plain "no".',
        },
        {
          q: 'What does a **staged rollout** do?',
          options: [
            'Releases the update to a small percentage of users first, so it can be paused if problems appear',
            'Releases to iOS and Android on different days only',
            'Skips the store review',
            'Automatically fixes crashes',
          ],
          answer: 0,
          why: 'Both stores support it: start with a few percent, watch crash-free sessions and reviews, then increase.',
        },
        {
          q: 'Which numbers belong in the summary? Select all that apply.',
          options: [
            'Test cases executed, passed and failed',
            'Open bugs by severity',
            'Crash-free sessions compared with the 99.5% target',
            'How many coffees the team drank',
          ],
          answer: [0, 1, 2],
          why: 'These show coverage, open risk and stability against the agreed exit criteria.',
        },
        {
          q: 'Who makes the final release decision?',
          options: [
            'The QA engineer alone',
            'The product owner (or release manager), using QA\'s recommendation and data',
            'The app store reviewers',
            'Whoever finishes work first',
          ],
          answer: 1,
          why: 'QA gives an honest, data-backed recommendation; the business owner accepts or rejects the risk.',
        },
      ],
    }, {
      section: 'Summary and recommendation',
      md: `**Release:** PocketBank 3.2.0 (3200) for iOS and Android

| Metric | Result |
|---|---|
| Test cases executed | 20 of 20 (100%) |
| Passed | 12 |
| Failed | 8 |
| Open bugs | 8 (3 Critical, 4 Major, 1 Minor) |
| Devices covered | 7 real devices, iOS 16 to 18, Android 12 to 15 |
| Crashes in beta | 9, of which 6 on Android 14 (below the 99.5% crash-free target) |

**Exit criteria:** not met.

**Recommendation: No-go** for the App Store and Google Play.
1. Fix BUG-1 to BUG-7 (money, limits, sessions, push and both crashes).
2. Correct the ACC-103 balance and refund the duplicate 85.50 to ACC-101.
3. Retest the failed cases on all matrix devices and rerun the database checks.
4. Release with a staged rollout (5%, then 20%, then 100%), watching crash-free sessions at each step.
5. Make APPLY_REFUNDS idempotent before the next batch run, so BUG-1 cannot happen again.

**Still open with the analyst:** the time zone of the "calendar day" (BR-4.2.3) and what "promptly" means for
notifications (BR-4.2.6).

BUG-8 (large font) may ship if the product owner accepts it, with a fix planned for 3.2.1.`,
    }),
  ],
};
