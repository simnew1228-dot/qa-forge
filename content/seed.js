'use strict';
/**
 * The QA sample dataset used by the SQL and MongoDB tracks and playgrounds.
 * It contains a few deliberate data-quality problems for learners to find:
 *   - a duplicate user email that differs only by case (users 1 and 8)
 *   - two orders whose stored total does not match their line items (108, 110)
 *   - two test cases that have never been executed (11, 12)
 *   - (MongoDB only) test runs that point at test cases that do not exist
 */

const users = [
  [1, 'Alice Nguyen', 'alice@qaforge.dev', 'qa', '2024-01-15', 'web'],
  [2, 'Bao Tran', 'bao@qaforge.dev', 'dev', '2024-02-01', 'web'],
  [3, 'Chloe Martin', 'chloe@qaforge.dev', 'qa', '2024-03-10', 'mobile'],
  [4, 'Dmitri Ivanov', 'dmitri@qaforge.dev', 'dev', '2024-03-22', 'api'],
  [5, 'Emma Wilson', 'emma@qaforge.dev', 'pm', '2024-04-05', 'web'],
  [6, 'Farhan Ali', 'farhan@qaforge.dev', 'qa', '2024-05-18', 'api'],
  [7, 'Grace Kim', 'grace@qaforge.dev', 'dev', '2024-06-30', 'mobile'],
  [8, 'Alice N.', 'ALICE@qaforge.dev', 'qa', '2024-07-02', 'web'],
];

const products = [
  [1, 'Rubber Duck', 'debugging', '7.50', 120],
  [2, 'Bug Spray', 'debugging', '4.99', 0],
  [3, 'Works On My Machine Mug', 'office', '12.00', 35],
  [4, 'Sticker Pack', 'office', '3.25', 500],
  [5, 'Mechanical Keyboard', 'hardware', '89.99', 12],
  [6, 'Test Plan Notebook', 'office', '9.95', 60],
  [7, 'USB Debug Cable', 'hardware', '15.00', 25],
  [8, 'Coffee Beans 1kg', 'office', '24.50', 8],
];

// [id, user_id, created_on, status, stored_total]
const orders = [
  [101, 1, '2024-08-01', 'delivered', '24.75'],
  [102, 2, '2024-08-03', 'delivered', '89.99'],
  [103, 3, '2024-08-05', 'shipped', '31.90'],
  [104, 1, '2024-08-09', 'cancelled', '19.96'],
  [105, 5, '2024-08-12', 'delivered', '32.00'],
  [106, 6, '2024-08-15', 'pending', '30.00'],
  [107, 7, '2024-08-20', 'shipped', '44.50'],
  [108, 2, '2024-08-22', 'delivered', '19.45'], // wrong: items add up to 17.45
  [109, 4, '2024-08-25', 'pending', '104.99'],
  [110, 8, '2024-08-28', 'delivered', '24.50'], // wrong: items add up to 24.00
];

// [order_id, product_id, quantity, unit_price]
const orderItems = [
  [101, 1, 2, '7.50'], [101, 4, 3, '3.25'],
  [102, 5, 1, '89.99'],
  [103, 3, 1, '12.00'], [103, 6, 2, '9.95'],
  [104, 2, 4, '4.99'],
  [105, 8, 1, '24.50'], [105, 1, 1, '7.50'],
  [106, 7, 2, '15.00'],
  [107, 4, 10, '3.25'], [107, 3, 1, '12.00'],
  [108, 6, 1, '9.95'], [108, 1, 1, '7.50'],
  [109, 5, 1, '89.99'], [109, 7, 1, '15.00'],
  [110, 3, 2, '12.00'],
];

// [id, title, module, priority, automated]
const testCases = [
  [1, 'Login with valid credentials', 'auth', 'P1', true],
  [2, 'Login with wrong password shows error', 'auth', 'P1', true],
  [3, 'Password reset email is sent', 'auth', 'P2', false],
  [4, 'Search is case-insensitive', 'search', 'P2', true],
  [5, 'Search with no results shows message', 'search', 'P3', false],
  [6, 'Add item to cart updates badge', 'cart', 'P1', true],
  [7, 'Cart total respects quantity', 'cart', 'P1', true],
  [8, 'Remove item from cart', 'cart', 'P2', false],
  [9, 'Checkout with empty form shows validation', 'checkout', 'P1', true],
  [10, 'Order confirmation shows order number', 'checkout', 'P1', false],
  [11, 'Apply discount coupon', 'checkout', 'P2', false],
  [12, 'Profile page loads under 2 seconds', 'performance', 'P3', false],
];

// [id, test_case_id, run_date, result, duration_ms]
const testRuns = [
  [1, 1, '2024-09-01', 'pass', 820], [2, 2, '2024-09-01', 'pass', 640], [3, 4, '2024-09-01', 'fail', 1210],
  [4, 6, '2024-09-01', 'pass', 930], [5, 7, '2024-09-01', 'fail', 1100], [6, 9, '2024-09-01', 'pass', 700],
  [7, 1, '2024-09-02', 'pass', 790], [8, 2, '2024-09-02', 'fail', 655], [9, 4, '2024-09-02', 'pass', 1180],
  [10, 6, '2024-09-02', 'pass', 905], [11, 7, '2024-09-02', 'fail', 1150], [12, 9, '2024-09-02', 'blocked', 0],
  [13, 3, '2024-09-03', 'pass', 2300], [14, 5, '2024-09-03', 'pass', 1500], [15, 8, '2024-09-03', 'fail', 1700],
  [16, 10, '2024-09-03', 'pass', 2100], [17, 1, '2024-09-04', 'pass', 805], [18, 2, '2024-09-04', 'pass', 610],
  [19, 4, '2024-09-04', 'pass', 1190], [20, 6, '2024-09-04', 'fail', 990], [21, 7, '2024-09-04', 'pass', 1120],
  [22, 9, '2024-09-04', 'pass', 690], [23, 10, '2024-09-05', 'fail', 2250], [24, 3, '2024-09-05', 'pass', 2280],
  [25, 1, '2024-09-05', 'pass', 810], [26, 7, '2024-09-05', 'pass', 1105], [27, 8, '2024-09-05', 'pass', 1650],
  [28, 5, '2024-09-05', 'blocked', 0], [29, 2, '2024-09-06', 'pass', 630], [30, 6, '2024-09-06', 'pass', 915],
];

// [id, title, severity, status, module, reported_by, created_on, resolved_on, priority_score, tags]
const bugs = [
  [1, 'Login button unresponsive on Safari', 'critical', 'open', 'auth', 1, '2024-09-02', null, 9, ['ui', 'safari']],
  [2, 'Cart total ignores quantity', 'critical', 'in_progress', 'cart', 3, '2024-09-01', null, 10, ['cart', 'calculation']],
  [3, 'Typo on checkout page', 'trivial', 'open', 'checkout', 6, '2024-09-03', null, 2, ['ui', 'copy']],
  [4, 'Search is case-sensitive', 'major', 'resolved', 'search', 1, '2024-08-28', '2024-09-04', 7, ['search']],
  [5, 'Password reset email never arrives', 'major', 'open', 'auth', 3, '2024-09-05', null, 8, ['email']],
  [6, 'Order number missing in confirmation', 'major', 'open', 'checkout', 6, '2024-09-03', null, 7, ['ui', 'checkout']],
  [7, 'Profile picture upload fails for PNG over 5MB', 'minor', 'closed', 'profile', 1, '2024-08-15', '2024-08-20', 4, ['upload']],
  [8, 'Coupon code accepted twice', 'critical', 'resolved', 'checkout', 3, '2024-08-30', '2024-09-02', 9, ['security', 'checkout']],
  [9, 'Dark mode text unreadable on settings', 'minor', 'open', 'settings', 6, '2024-09-06', null, 3, ['ui', 'accessibility']],
  [10, 'API returns 500 for empty search', 'major', 'in_progress', 'search', 1, '2024-09-04', null, 6, ['api']],
  [11, 'Session expires after 1 minute', 'critical', 'open', 'auth', 6, '2024-09-06', null, 10, ['security', 'session']],
  [12, 'Footer links point to staging', 'trivial', 'resolved', 'general', 3, '2024-08-20', '2024-08-21', 1, ['links']],
  [13, 'Keyboard shortcut conflicts with browser', 'minor', 'open', 'general', 1, '2024-09-07', null, 3, ['ui', 'accessibility']],
  [14, 'Checkout accepts empty form', 'critical', 'open', 'checkout', 3, '2024-09-07', null, 9, ['validation', 'checkout']],
  [15, 'Wrong currency symbol for EUR', 'minor', 'resolved', 'cart', 6, '2024-08-25', '2024-08-29', 4, ['i18n', 'cart']],
];

// ------------------------------------------------------------------ SQL
const q = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') return String(v);
  return `'${String(v).replace(/'/g, "''")}'`;
};
const insert = (table, cols, rows) => `INSERT INTO ${table} (${cols.join(', ')}) VALUES\n${rows.map((r) => `  (${r.map(q).join(', ')})`).join(',\n')};`;

const sql = [
  `CREATE TABLE users (id int PRIMARY KEY, name text NOT NULL, email text NOT NULL, role text NOT NULL, joined_on date NOT NULL);`,
  `CREATE TABLE products (id int PRIMARY KEY, name text NOT NULL, category text NOT NULL, price numeric(8,2) NOT NULL, stock int NOT NULL);`,
  `CREATE TABLE orders (id int PRIMARY KEY, user_id int NOT NULL REFERENCES users(id), created_on date NOT NULL, status text NOT NULL, total numeric(10,2) NOT NULL);`,
  `CREATE TABLE order_items (order_id int NOT NULL REFERENCES orders(id), product_id int NOT NULL REFERENCES products(id), quantity int NOT NULL, unit_price numeric(8,2) NOT NULL, PRIMARY KEY (order_id, product_id));`,
  `CREATE TABLE test_cases (id int PRIMARY KEY, title text NOT NULL, module text NOT NULL, priority text NOT NULL, automated boolean NOT NULL);`,
  `CREATE TABLE test_runs (id int PRIMARY KEY, test_case_id int NOT NULL REFERENCES test_cases(id), run_date date NOT NULL, result text NOT NULL, duration_ms int NOT NULL);`,
  `CREATE TABLE bugs (id int PRIMARY KEY, title text NOT NULL, severity text NOT NULL, status text NOT NULL, module text NOT NULL, reported_by int NOT NULL REFERENCES users(id), created_on date NOT NULL, resolved_on date, priority_score int NOT NULL);`,
  insert('users', ['id', 'name', 'email', 'role', 'joined_on'], users.map((u) => u.slice(0, 5))),
  insert('products', ['id', 'name', 'category', 'price', 'stock'], products),
  insert('orders', ['id', 'user_id', 'created_on', 'status', 'total'], orders),
  insert('order_items', ['order_id', 'product_id', 'quantity', 'unit_price'], orderItems),
  insert('test_cases', ['id', 'title', 'module', 'priority', 'automated'], testCases),
  insert('test_runs', ['id', 'test_case_id', 'run_date', 'result', 'duration_ms'], testRuns),
  insert('bugs', ['id', 'title', 'severity', 'status', 'module', 'reported_by', 'created_on', 'resolved_on', 'priority_score'], bugs.map((b) => b.slice(0, 9))),
].join('\n');

// ------------------------------------------------------------------ MongoDB
const userById = Object.fromEntries(users.map((u) => [u[0], u]));
const mongo = {
  users: users.map(([id, name, email, role, joined, team]) => ({ _id: `U-${id}`, name, email, role, team, joinedOn: joined })),
  products: products.map(([id, name, category, price, stock]) => ({ _id: `P-${id}`, name, category, price: Number(price), stock })),
  bugs: bugs.map(([id, title, severity, status, module, by, created, resolved, score, tags]) => ({
    _id: `BUG-${id}`, title, severity, status, module, priority: score, tags,
    reporter: { name: userById[by][1], team: userById[by][5] },
    createdOn: created, resolvedOn: resolved,
  })),
  test_cases: testCases.map(([id, title, module, priority, automated]) => ({ _id: `TC-${id}`, title, module, priority, automated })),
  test_runs: testRuns.map(([id, tc, date, result, ms]) => ({
    _id: `RUN-${id}`, testCaseId: `TC-${tc}`, date, result, durationMs: ms,
    env: { browser: id % 3 === 0 ? 'firefox' : 'chromium', os: id % 2 === 0 ? 'windows' : 'linux' },
  })).concat([
    { _id: 'RUN-31', testCaseId: 'TC-99', date: '2024-09-06', result: 'pass', durationMs: 400, env: { browser: 'chromium', os: 'linux' } },
    { _id: 'RUN-32', testCaseId: 'TC-42', date: '2024-09-07', result: 'fail', durationMs: 1300, env: { browser: 'firefox', os: 'windows' } },
  ]),
  orders: orders.map(([id, userId, created, status, total]) => ({
    _id: `O-${id}`, userId: `U-${userId}`, createdOn: created, status, total: Number(total),
    items: orderItems.filter((i) => i[0] === id).map(([, pid, qty, price]) => ({ productId: `P-${pid}`, quantity: qty, unitPrice: Number(price) })),
  })),
};

module.exports = { sql, mongo };
