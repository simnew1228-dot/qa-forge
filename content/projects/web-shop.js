'use strict';
const { quiz } = require('../quiz');
const { pwToTs } = require('../shared');

/*
 * ShopEasy: the beginner guided project. The product is the demo shop that ships with
 * QA Forge (product list, search, category filter, cart, login, checkout, /api).
 * The learner plans, designs, executes (Playwright + PostgreSQL + MongoDB) and reports.
 *
 * Planted data defects (found in the execute stage):
 *  - order_items: order 1006 has a line with quantity 0, order 1009 a line with quantity 11 (rule: 1 to 10)
 *  - orders: 1004 stores 30.00 but its lines sum to 26.97; 1007 stores 89.99 but its lines sum to 104.99
 *  - reviews: R-4 points to product 7 and R-9 to product 42 (catalog ids are 1 to 6); R-6 has rating 6 (rule: 1 to 5)
 * Real behaviour of the shop found by exploration: an order can be placed with an empty cart.
 */

// ------------------------------------------------------------------ project dataset
const seedSql = `
CREATE TABLE customers (
  id int PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  city text,
  created_on date NOT NULL
);
CREATE TABLE products (
  id int PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL,
  price numeric(10,2) NOT NULL
);
CREATE TABLE orders (
  id int PRIMARY KEY,
  customer_id int NOT NULL REFERENCES customers(id),
  created_on date NOT NULL,
  status text NOT NULL,
  total numeric(10,2) NOT NULL
);
CREATE TABLE order_items (
  order_id int NOT NULL REFERENCES orders(id),
  product_id int NOT NULL REFERENCES products(id),
  quantity int NOT NULL,
  unit_price numeric(10,2) NOT NULL,
  PRIMARY KEY (order_id, product_id)
);
CREATE TABLE payments (
  id int PRIMARY KEY,
  order_id int NOT NULL REFERENCES orders(id),
  amount numeric(10,2) NOT NULL,
  method text NOT NULL,
  status text NOT NULL
);

INSERT INTO customers VALUES
  (1, 'Ada Lovelace', 'ada@example.com', 'London', '2026-10-01'),
  (2, 'Grace Hopper', 'grace@example.com', 'New York', '2026-10-03'),
  (3, 'Alan Turing', 'alan@example.com', 'Manchester', '2026-10-04'),
  (4, 'Maria Lopez', 'maria.lopez@example.com', 'Madrid', '2026-10-10'),
  (5, 'Kenji Sato', 'kenji@example.com', 'Osaka', '2026-10-12'),
  (6, 'Amara Okafor', 'amara@example.com', 'Lagos', '2026-10-20'),
  (7, 'Lukas Novak', 'lukas@example.com', 'Prague', '2026-10-28');

INSERT INTO products VALUES
  (1, 'Rubber Duck', 'debugging', 7.50),
  (2, 'Bug Spray', 'debugging', 4.99),
  (3, 'Works On My Machine Mug', 'office', 12.00),
  (4, 'Sticker Pack', 'office', 3.25),
  (5, 'Mechanical Keyboard', 'hardware', 89.99),
  (6, 'Test Plan Notebook', 'office', 9.95);

INSERT INTO orders VALUES
  (1001, 1, '2026-11-02', 'delivered', 18.25),
  (1002, 2, '2026-11-03', 'delivered', 89.99),
  (1003, 3, '2026-11-05', 'shipped', 21.95),
  (1004, 4, '2026-11-06', 'paid', 30.00),
  (1005, 1, '2026-11-08', 'shipped', 32.50),
  (1006, 5, '2026-11-09', 'paid', 7.50),
  (1007, 6, '2026-11-10', 'paid', 89.99),
  (1008, 2, '2026-11-12', 'cancelled', 3.25),
  (1009, 7, '2026-11-14', 'paid', 54.89),
  (1010, 3, '2026-11-15', 'paid', 31.90);

INSERT INTO order_items VALUES
  (1001, 1, 2, 7.50), (1001, 4, 1, 3.25),
  (1002, 5, 1, 89.99),
  (1003, 3, 1, 12.00), (1003, 6, 1, 9.95),
  (1004, 2, 3, 4.99), (1004, 3, 1, 12.00),
  (1005, 4, 10, 3.25),
  (1006, 1, 1, 7.50), (1006, 6, 0, 9.95),
  (1007, 5, 1, 89.99), (1007, 1, 2, 7.50),
  (1008, 4, 1, 3.25),
  (1009, 2, 11, 4.99),
  (1010, 6, 2, 9.95), (1010, 3, 1, 12.00);

INSERT INTO payments VALUES
  (1, 1001, 18.25, 'card', 'captured'),
  (2, 1002, 89.99, 'paypal', 'captured'),
  (3, 1003, 21.95, 'card', 'captured'),
  (4, 1004, 30.00, 'card', 'captured'),
  (5, 1005, 32.50, 'card', 'captured'),
  (6, 1006, 7.50, 'paypal', 'captured'),
  (7, 1007, 89.99, 'card', 'captured'),
  (8, 1008, 3.25, 'card', 'refunded'),
  (9, 1009, 54.89, 'card', 'captured'),
  (10, 1010, 31.90, 'paypal', 'captured');
`;

const seedMongo = {
  reviews: [
    { _id: 'R-1', productId: 1, customerId: 1, rating: 5, text: 'Explained my bug back to me. Ten out of ten.', createdOn: '2026-11-06' },
    { _id: 'R-2', productId: 3, customerId: 3, rating: 4, text: 'Great mug, the print is a bit small.', createdOn: '2026-11-08' },
    { _id: 'R-3', productId: 5, customerId: 2, rating: 5, text: 'Loud, clicky, perfect.', createdOn: '2026-11-09' },
    { _id: 'R-4', productId: 7, customerId: 4, rating: 4, text: 'Love this hoodie, very warm.', createdOn: '2026-11-10' },
    { _id: 'R-5', productId: 4, customerId: 1, rating: 3, text: 'Stickers peel off my laptop after a week.', createdOn: '2026-11-11' },
    { _id: 'R-6', productId: 2, customerId: 5, rating: 6, text: 'Works better than expected!', createdOn: '2026-11-12' },
    { _id: 'R-7', productId: 6, customerId: 3, rating: 5, text: 'My test plans have never looked better.', createdOn: '2026-11-16' },
    { _id: 'R-8', productId: 1, customerId: 6, rating: 1, text: 'Arrived squashed.', createdOn: '2026-11-17' },
    { _id: 'R-9', productId: 42, customerId: 7, rating: 2, text: 'Not what the picture showed.', createdOn: '2026-11-18' },
    { _id: 'R-10', productId: 5, customerId: 6, rating: 5, text: 'Best keyboard I have owned.', createdOn: '2026-11-19' },
  ],
  carts: [
    { _id: 'C-1', customerId: 1, items: [{ productId: 1, qty: 2 }, { productId: 4, qty: 1 }], updatedAt: '2026-12-01T09:12:00Z' },
    { _id: 'C-2', customerId: 3, items: [{ productId: 6, qty: 1 }], updatedAt: '2026-12-02T14:40:00Z' },
    { _id: 'C-3', customerId: 5, items: [], updatedAt: '2026-12-03T18:05:00Z' },
    { _id: 'C-4', customerId: 7, items: [{ productId: 5, qty: 1 }, { productId: 2, qty: 3 }], updatedAt: '2026-12-04T08:30:00Z' },
  ],
  events: [
    { _id: 'E-1', type: 'search', customerId: 1, query: 'duck', at: '2026-12-01T09:10:00Z' },
    { _id: 'E-2', type: 'add_to_cart', customerId: 1, productId: 1, at: '2026-12-01T09:11:00Z' },
    { _id: 'E-3', type: 'login_failed', username: 'QA_Student', at: '2026-12-01T09:20:00Z' },
    { _id: 'E-4', type: 'checkout', customerId: 3, orderId: 1010, at: '2026-11-15T16:02:00Z' },
    { _id: 'E-5', type: 'filter', customerId: 5, category: 'office', at: '2026-12-03T18:01:00Z' },
  ],
};

const SQL_TABLES = `## The ShopEasy database (PostgreSQL)
Every run gets a fresh copy of this data, so you cannot break anything.

| Table | Columns | Example row |
|---|---|---|
| \`customers\` | id, name, email, city, created_on | 1, Ada Lovelace, ada@example.com, London, 2026-10-01 |
| \`products\` | id, name, category, price | 1, Rubber Duck, debugging, 7.50 |
| \`orders\` | id, customer_id, created_on, status, total | 1001, 1, 2026-11-02, delivered, 18.25 |
| \`order_items\` | order_id, product_id, quantity, unit_price | 1001, 1, 2, 7.50 (2 Rubber Ducks at $7.50) |
| \`payments\` | id, order_id, amount, method, status | 1, 1001, 18.25, card, captured |`;

const MONGO_COLLECTIONS = `## The ShopEasy document store (MongoDB)
Every run gets a fresh copy of this data, so you cannot break anything.

| Collection | Example document |
|---|---|
| \`reviews\` | \`{ _id: 'R-1', productId: 1, customerId: 1, rating: 5, text: '...', createdOn: '2026-11-06' }\` |
| \`carts\` | \`{ _id: 'C-1', customerId: 1, items: [{ productId: 1, qty: 2 }], updatedAt: '...' }\` |
| \`events\` | \`{ _id: 'E-1', type: 'search', customerId: 1, query: 'duck', at: '...' }\` |

The product catalog lives in PostgreSQL: products have the ids **1 to 6**.`;

// ------------------------------------------------------------------ Playwright helpers
const SHOP = `## The product under test
ShopEasy runs locally inside QA Forge (you can also click through it in *Playground, Demo Shop*).
The store on it is called **QA Swag Shop**.

| Page | Path | Useful locators |
|---|---|---|
| Menu (every page) | | \`getByTestId('cart-count')\` (cart badge), \`getByRole('link', { name: 'Login' })\` |
| Home and cart | \`/\` | \`getByRole('button', { name: 'Add Rubber Duck to cart' })\`, \`getByTestId('cart-item')\`, \`getByTestId('cart-total')\`, \`getByRole('button', { name: 'Clear cart' })\`, \`getByText('Your cart is empty')\` |
| Login | \`/login.html\` | \`getByLabel('Username')\`, \`getByLabel('Password')\`, \`getByRole('button', { name: 'Sign in' })\`, \`getByRole('alert')\`, \`getByTestId('welcome')\` |
| Checkout | \`/checkout.html\` | \`getByLabel('Full name')\`, \`getByLabel('Email')\`, \`getByLabel('Address')\`, \`getByRole('button', { name: 'Place order' })\`, \`getByRole('alert')\`, \`getByTestId('order-confirmation')\` |

Products: Rubber Duck $7.50, Bug Spray $4.99, Works On My Machine Mug $12.00, Sticker Pack $3.25,
Mechanical Keyboard $89.99, Test Plan Notebook $9.95. Demo account: **qa_student / forge123**.

## How this step is graded
Your tests run against the **real shop** (they must all pass) and then against **broken builds** of the shop
(each broken build must make at least one of your tests fail). That is exactly what a regression suite is for.`;

const PY_NOTE = `\n\n> **Python:** pytest-playwright style, \`def test_x(page: Page):\`. Names are in snake_case:
> \`getByRole\` becomes \`get_by_role\`, \`getByTestId\` becomes \`get_by_test_id\`, \`toHaveText\` becomes \`to_have_text\`,
> and options become keyword arguments: \`get_by_role("button", name="Sign in")\`. There is no \`await\` in Python.`;

function pw(o) {
  return {
    kind: 'playwright',
    ...o,
    instructions: `${o.instructions}\n\n${SHOP}${PY_NOTE}`,
    starter: { javascript: o.starter.javascript, typescript: pwToTs(o.starter.javascript), python: o.starter.python },
    solution: { javascript: o.solution.javascript, typescript: pwToTs(o.solution.javascript), python: o.solution.python },
  };
}

const step = (stage, ex) => ({ ...ex, stage, concept: stage });

// ------------------------------------------------------------------ test cases (design)
const CASES_UI = [
  { id: 'TC-01', title: 'Cart total multiplies price by quantity (2 x Rubber Duck + 1 x Sticker Pack = $18.25, badge 3)', priority: 'High', type: 'Functional' },
  { id: 'TC-02', title: 'Clear cart brings the cart back to 0 items and $0.00', priority: 'Medium', type: 'Functional' },
  { id: 'TC-03', title: 'Checkout rejects an empty form with "Please fill in all fields."', priority: 'High', type: 'Negative' },
  { id: 'TC-04', title: 'Checkout rejects an invalid email address', priority: 'High', type: 'Negative' },
  { id: 'TC-05', title: 'A valid order shows an order number (QA-12345) and empties the cart', priority: 'High', type: 'Functional' },
  { id: 'TC-06', title: 'Regression for INC-0412: double-clicking "Place order" submits the order only once', priority: 'High', type: 'Regression' },
  { id: 'TC-07', title: 'Checkout is blocked when the cart is empty', priority: 'Medium', type: 'Negative' },
  { id: 'TC-08', title: 'Stored order lines have a quantity from 1 to 10 (boundaries 0, 1, 10, 11)', priority: 'High', type: 'Data' },
];
const CASES_LOGIN_DATA = [
  { id: 'TC-09', title: 'Valid login greets the user: "Welcome back, qa_student!"', priority: 'High', type: 'Functional' },
  { id: 'TC-10', title: 'Wrong password is rejected with "Invalid username or password."', priority: 'High', type: 'Security' },
  { id: 'TC-11', title: 'Username is case-sensitive (QA_Student is rejected)', priority: 'Medium', type: 'Negative' },
  { id: 'TC-12', title: 'Empty login fields show "Username and password are required."', priority: 'Medium', type: 'Negative' },
  { id: 'TC-13', title: 'Every order total equals the sum of quantity x unit price of its lines', priority: 'High', type: 'Data' },
  { id: 'TC-14', title: 'Every review points to an existing product and has a rating from 1 to 5', priority: 'Medium', type: 'Data' },
];

// ------------------------------------------------------------------ bugs (execute)
const BUG_EMPTY_CART = {
  id: 'BUG-1', title: 'Checkout accepts an order when the cart is empty', severity: 'Major', priority: 'Medium',
  steps: '1. Open the shop with an empty cart.\n2. Go to /checkout.html.\n3. Fill Full name, Email and Address with valid values.\n4. Click "Place order".',
  expected: 'The order is refused with a message such as "Your cart is empty", and no order number is created.',
  actual: 'The shop shows "Thank you, ... Your order number is QA-xxxxx." for an order with no products.',
};
const BUG_QUANTITY = {
  id: 'BUG-2', title: 'Order lines are stored with a quantity outside 1 to 10 (order 1006: 0, order 1009: 11)', severity: 'Major', priority: 'High',
  steps: '1. Connect to the ShopEasy PostgreSQL database.\n2. Run: SELECT order_id, product_id, quantity FROM order_items WHERE quantity < 1 OR quantity > 10;',
  expected: 'No rows: every stored order line has a quantity from 1 to 10.',
  actual: '2 rows: order 1006 / product 6 with quantity 0, and order 1009 / product 2 with quantity 11.',
};
const BUG_TOTALS = {
  id: 'BUG-3', title: 'Order total does not match its lines: order 1004 charged $30.00 (lines $26.97), order 1007 charged $89.99 (lines $104.99)', severity: 'Critical', priority: 'High',
  steps: '1. Connect to the ShopEasy PostgreSQL database.\n2. Join orders with order_items, group by order and compare orders.total with SUM(quantity * unit_price).',
  expected: 'For every order, total = SUM(quantity * unit_price) of its lines, and the payment amount equals that total.',
  actual: 'Order 1004: total 30.00, lines 26.97 (customer overcharged $3.03). Order 1007: total 89.99, lines 104.99 (the 2 Rubber Ducks were never charged).',
};
const BUG_REVIEWS = {
  id: 'BUG-4', title: 'Reviews are stored for products that do not exist (7, 42) and with a rating of 6', severity: 'Minor', priority: 'Low',
  steps: "1. Connect to the ShopEasy MongoDB database.\n2. Run: db.reviews.find({ $or: [{ productId: { $nin: [1,2,3,4,5,6] } }, { rating: { $lt: 1 } }, { rating: { $gt: 5 } }] })",
  expected: 'No documents: reviews only reference catalog products (ids 1 to 6) and ratings are from 1 to 5.',
  actual: '3 documents: R-4 (productId 7), R-6 (rating 6), R-9 (productId 42).',
};

// ------------------------------------------------------------------ source documents
const BRD_CART = `**ShopEasy Business Requirements Document v1.4, section 3.2: Cart and checkout**
Owner: Product (J. Moreau). Status: approved for sprint 14.

**3.2.1 Cart**

| ID | Requirement |
|---|---|
| CR-1 | The system shall calculate each cart line amount as unit price multiplied by quantity, and the cart total as the sum of all line amounts, rounded to 2 decimal places. |
| CR-2 | A cart line shall contain a minimum of 1 and a maximum of 10 units of the same product. |
| CR-3 | The system shall not allow the shopper to add more units of a product than are available in stock. |
| CR-4 | The cart icon shall display the total number of units in the cart. |
| CR-5 | Selecting "Clear cart" shall remove all lines from the cart. |

**3.2.2 Checkout**

| ID | Requirement |
|---|---|
| CO-1 | The system shall require the shopper's full name, email address and delivery address before an order can be placed. |
| CO-2 | The system shall not create an order when the cart is empty. |
| CO-3 | On successful submission, the system shall display a unique order number and empty the cart. |
| CO-4 | (Phase 2) A valid discount code shall give 10% off orders over $50. |
| CO-5 | An order shall be submitted only once, even if the shopper activates the submit button several times. |`;

const API_CONTRACT = `**ShopEasy Storefront API, OpenAPI excerpt (v1.4.0)**

\`\`\`yaml
openapi: 3.0.3
info:
  title: ShopEasy Storefront API
  version: 1.4.0
paths:
  /api/products:
    get:
      summary: List products
      parameters:
        - name: q
          in: query
          required: false
          description: Text to search for in the product name
          schema: { type: string }
      responses:
        '200': { description: Array of Product }
  /api/products/{id}:
    get:
      summary: Get one product
      responses:
        '200': { description: The Product }
        '404': { description: 'Product not found' }
  /api/login:
    post:
      requestBody:
        content:
          application/json:
            schema:
              type: object
              required: [username, password]
              properties:
                username: { type: string }
                password: { type: string }
      responses:
        '200': { description: 'Signed in, body { token, user: { username } }' }
        '400': { description: 'username and password are required' }
        '401': { description: 'Invalid username or password' }
  /api/orders:
    post:
      requestBody:
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  minItems: 1
                  items:
                    type: object
                    properties:
                      productId: { type: integer }
                      quantity: { type: integer, minimum: 1, maximum: 10 }
      responses:
        '201': { description: 'Created, body { orderNumber: "QA-48213" }' }
        '422': { description: 'Invalid order' }
components:
  schemas:
    Product:
      type: object
      properties:
        id: { type: integer }
        name: { type: string }
        price: { type: number, description: Price in US dollars }
        category: { type: string, enum: [debugging, office, hardware] }
\`\`\``;

const STORIES = `**Sprint 14 user stories** (board SHOP)

**SHOP-101 Cart total.** As a shopper, I want to see the total of my cart, so that I know what I will pay.

\`\`\`gherkin
Scenario: Total respects quantity
  Given my cart is empty
  When I add "Rubber Duck" ($7.50) twice and "Sticker Pack" ($3.25) once
  Then the cart badge shows 3
  And the total shows "Total: $18.25"
\`\`\`

**SHOP-102 Sign in.** As a returning customer, I want to sign in, so that the shop knows who I am.

\`\`\`gherkin
Scenario: Wrong password
  Given I am on the login page
  When I sign in as "qa_student" with the password "wrong-password"
  Then I see "Invalid username or password."
  And I am not signed in

Scenario: Empty fields
  Given I am on the login page
  When I click "Sign in" without filling in the form
  Then I see "Username and password are required."
\`\`\`

**SHOP-103 Place an order.** As a shopper, I want to place my order, so that I receive my products.

\`\`\`gherkin
Scenario: Successful order
  Given my cart contains at least one product
  And I have filled in a valid name, email and address
  When I click "Place order"
  Then I see a confirmation with my order number
  And my cart is empty
\`\`\``;

const WIREFRAME = `**Wireframe annotations: Login (W-03) and Checkout (W-05), v0.3** (UX team)

**Login form, W-03**

| # | Element | Type | Required | Validation | Error message (exact) | Accessibility |
|---|---|---|---|---|---|---|
| 1 | Username | text | Yes | Must match an account, case-sensitive | Invalid username or password. | Visible label "Username" |
| 2 | Password | password | Yes | Masked input | Invalid username or password. | Visible label "Password" |
| 3 | Sign in | button | | One or both fields empty | Username and password are required. | Error has role "alert" |
| 4 | Welcome panel | text | | Shown after success | Welcome back, {username}! | |

**Checkout form, W-05**

| # | Element | Type | Required | Validation | Error message (exact) | Accessibility |
|---|---|---|---|---|---|---|
| 5 | Full name | text | Yes | Trimmed, spaces only counts as empty | Please fill in all fields. | Visible label "Full name" |
| 6 | Email | email | Yes | Format name@domain.tld | Please enter a valid email address. | Visible label "Email" |
| 7 | Address | text | Yes | Trimmed | Please fill in all fields. | Visible label "Address" |
| 8 | Place order | button | | Form is hidden after the first click | | |
| 9 | Confirmation | text | | | Thank you, {name}! Your order number is QA-nnnnn. | Announced to screen readers |

Note UX-7: only one error message is shown at a time; the first failing rule wins.
Open item: maximum length of name and address to be confirmed with the backend team.`;

const DATA_DICTIONARY = `**Data dictionary: ShopEasy order database (PostgreSQL), v2.1**

**Table orders**

| Column | Type | Null | Rule |
|---|---|---|---|
| id | integer | No | Primary key, starts at 1001 |
| customer_id | integer | No | References customers.id |
| created_on | date | No | Date the order was placed |
| status | text | No | One of: paid, shipped, delivered, cancelled |
| total | numeric(10,2) | No | Sum of the line amounts (quantity x unit_price) of the order, 2 decimals |

**Table order_items**

| Column | Type | Null | Rule |
|---|---|---|---|
| order_id | integer | No | References orders.id |
| product_id | integer | No | References products.id |
| quantity | integer | No | From 1 to 10 |
| unit_price | numeric(10,2) | No | Product price at the moment of ordering; later price changes do not affect it |

**Table payments**

| Column | Type | Null | Rule |
|---|---|---|---|
| id | integer | No | Primary key |
| order_id | integer | No | References orders.id |
| amount | numeric(10,2) | No | Equals orders.total |
| method | text | No | card or paypal |
| status | text | No | captured or refunded |`;

const INCIDENT = `**Incident report INC-0412: duplicate orders after double-clicking "Place order"**

| Field | Value |
|---|---|
| Severity | SEV-2 (customers charged twice) |
| Detected | 2026-09-18 10:42, by customer support after 3 complaints |
| Resolved | 2026-09-18 16:05, hotfix v1.3.1 |
| Impact | 37 customers, 37 duplicate orders, all refunded |

**What happened.** On slow connections the "Place order" button stayed active while the order was being
sent. Shoppers who clicked again (or double-clicked) sent a second, identical order and were charged twice.

**Root cause.** The checkout form did not prevent a second submission while the first one was in progress.

**Fix.** The checkout form is now hidden on the first click, and "Placing your order..." is shown until the
confirmation appears.

**Action items**
1. QA: add an automated regression test: double-click "Place order", expect the button to disappear and
   exactly one confirmation with one order number. Due before release 1.4.
2. Backend: reject a second identical order within 10 seconds (idempotency key). Status: not started.`;

const docs = [
  {
    id: 'brd-cart-checkout', type: 'BRD', title: 'Cart and checkout rules (BRD v1.4, section 3.2)', md: BRD_CART,
    plain: [
      'CR-1: When products are in the cart, each line must show price x quantity and the total must be the sum of the lines, with 2 decimals.',
      'CR-2: When the shopper adds the same product again, its line must stay between 1 and 10 units; an 11th unit must be refused.',
      'CR-3: When a product has only N units in stock, the shop must refuse to put more than N in the cart.',
      'CR-4: The cart badge must count units, not lines (2 ducks + 1 sticker pack = 3).',
      'CR-5: When the shopper clicks "Clear cart", every line must disappear.',
      'CO-1: When name, email or address is missing, the shop must refuse to place the order.',
      'CO-2: When the cart is empty, the shop must not create an order.',
      'CO-3: When an order succeeds, the shop must show a unique order number and empty the cart.',
      'CO-4 (Phase 2, not in this release): with a valid discount code, orders over $50 get 10% off. Ambiguous: does exactly $50.00 qualify, and is it before or after other discounts?',
      'CO-5: When the shopper clicks "Place order" twice, only one order must be created.',
    ],
    tests: [
      '2 x Rubber Duck + 1 x Sticker Pack: total $18.25, badge 3 (CR-1, CR-4)',
      'Quantity boundaries on one line: 0 refused, 1 accepted, 10 accepted, 11 refused (CR-2)',
      'Stock 3: adding 3 accepted, the 4th refused with a clear message (CR-3, out of scope this cycle)',
      'Clear cart: badge 0, total $0.00, "Your cart is empty" (CR-5)',
      'Empty checkout form refused; invalid email refused (CO-1)',
      'Place an order with an empty cart: must be refused (CO-2)',
      'Valid order: order number QA-nnnnn shown and cart emptied (CO-3)',
      'Double-click "Place order": exactly one order (CO-5)',
    ],
    unlockedBy: 'read-the-docs',
  },
  {
    id: 'api-contract', type: 'API contract', title: 'Storefront API contract (OpenAPI excerpt v1.4.0)', md: API_CONTRACT,
    plain: [
      'GET /api/products returns every product; with ?q=text it returns only products whose name contains the text. Missing: is the search case-insensitive?',
      'GET /api/products/{id} returns that product, or 404 "Product not found" when the id does not exist.',
      'POST /api/login with the right username and password returns 200 with a token; a missing field returns 400; wrong credentials return 401.',
      'POST /api/orders needs at least one item, each with a quantity from 1 to 10, and returns 201 with an order number like QA-48213.',
      'Any other invalid order returns 422 "Invalid order". Missing: what happens when a productId does not exist?',
      'A product price is a number in US dollars. Missing: may it be 0 or negative?',
    ],
    tests: [
      'GET /api/products returns 6 products with id, name, price and category',
      'GET /api/products/1 returns Rubber Duck; GET /api/products/999 returns 404',
      'POST /api/login: right credentials 200 with token; wrong password 401; missing password 400',
      'POST /api/orders with items: [] returns 422',
      'POST /api/orders with quantity 0 and 11 returns 422; 1 and 10 return 201',
      'Every product price is greater than 0',
    ],
    unlockedBy: 'read-the-docs',
  },
  {
    id: 'user-stories', type: 'User story', title: 'Sprint 14 user stories with acceptance scenarios', md: STORIES,
    plain: [
      'SHOP-101: When the shopper adds 2 Rubber Ducks and 1 Sticker Pack to an empty cart, the badge must show 3 and the total "Total: $18.25".',
      'SHOP-102: When someone signs in with a wrong password, the shop must show "Invalid username or password." and must not sign them in.',
      'SHOP-102: When someone clicks "Sign in" with an empty form, the shop must show "Username and password are required."',
      'SHOP-103: When a shopper with at least one product and valid details clicks "Place order", the shop must show an order number and empty the cart. Missing: the order number format (answer from the product owner: QA- and 5 digits).',
    ],
    tests: [
      'Cart total and badge after 2 + 1 products (TC-01)',
      'Wrong password rejected, welcome panel stays hidden (TC-10)',
      'Empty login form shows the required message (TC-12)',
      'Valid order shows QA-nnnnn and the badge returns to 0 (TC-05)',
    ],
    unlockedBy: 'understand-product',
  },
  {
    id: 'wireframe-forms', type: 'Wireframe', title: 'Login and checkout forms: annotated wireframes W-03 and W-05 (v0.3)', md: WIREFRAME,
    plain: [
      'Login: when the username (letter case included) or the password is wrong, the shop must show exactly "Invalid username or password."',
      'Login: when one or both fields are empty, the shop must show exactly "Username and password are required." as an alert.',
      'Login: after a successful sign-in the shop must show "Welcome back, <username>!".',
      'Checkout: when the name or address is empty (spaces only count as empty), the shop must show "Please fill in all fields."',
      'Checkout: when the email is not in the form name@domain.tld, the shop must show "Please enter a valid email address."',
      'Checkout: after the first click on "Place order" the form must disappear, so it cannot be sent twice.',
      'Every field must have a visible label, and errors must be announced as alerts. Missing: maximum lengths of name and address.',
    ],
    tests: [
      'Username QA_Student with the right password is rejected (TC-11)',
      'Empty login form shows the required message as an alert (TC-12)',
      'Empty checkout form shows "Please fill in all fields." (TC-03)',
      'Email ada.example.com shows "Please enter a valid email address." (TC-04)',
      'Name made only of spaces is treated as empty',
      'Fields are reachable by their labels (getByLabel works for every field)',
    ],
    unlockedBy: 'design-cart-checkout',
  },
  {
    id: 'data-dictionary', type: 'Data dictionary', title: 'Order database data dictionary (v2.1)', md: DATA_DICTIONARY,
    plain: [
      'Every order must belong to an existing customer and have one of the statuses paid, shipped, delivered or cancelled.',
      'An order total must equal the sum of quantity x unit_price of its lines, with 2 decimals.',
      'Every order line must hold from 1 to 10 units.',
      'unit_price is the price when the order was placed, so compare totals with unit_price, not with today\'s product price.',
      'The payment amount must equal the order total.',
      'Ambiguous: should a cancelled order keep its total, and must every order have a payment row?',
    ],
    tests: [
      'List orders whose total differs from SUM(quantity x unit_price) of their lines: expect none (TC-13)',
      'List order lines with quantity below 1 or above 10: expect none (TC-08)',
      'List payments whose amount differs from the order total: expect none',
      'List orders with a status outside the allowed values: expect none',
    ],
    unlockedBy: 'check-order-totals',
  },
  {
    id: 'incident-inc-0412', type: 'Incident report', title: 'INC-0412: duplicate orders after double-clicking "Place order"', md: INCIDENT,
    plain: [
      'In September, a second click on "Place order" created a second order and a second charge for 37 customers.',
      'Since hotfix v1.3.1, the checkout form must disappear on the first click, so a second click cannot send the order again.',
      'QA must keep an automated regression test so this bug can never come back unnoticed.',
      'The server-side protection (reject an identical order within 10 seconds) is not built yet. Ambiguous: what counts as an "identical" order?',
    ],
    tests: [
      'Double-click "Place order": the button disappears and exactly one confirmation with one order number is shown (TC-06)',
      'Later, when the backend part is built: send the same order twice within 10 seconds through the API, the second is rejected',
    ],
    unlockedBy: 'run-cart-checkout-tests',
  },
];

// ------------------------------------------------------------------ plan
const planRead = step('plan', quiz({
  id: 'read-the-docs', title: 'Read the Source Documents', difficulty: 'easy',
  blurb: 'Learn the 4-step method to turn requirement documents into plain rules, questions and test ideas.',
  instructions: `# Read the Source Documents

On a real QA job, nobody hands you test cases. You get **documents**: a business requirements document (BRD),
user stories, wireframes, an API contract, a data dictionary, old incident reports. They are written by
different people, in different styles, and they are never perfect. Reading them well is the first QA skill.
Open the **Documents** tab of this project: everything you test in ShopEasy comes from there.

## The 4-step reading method

| Step | What you do | What you look for |
|---|---|---|
| 1. Skim | Read once, quickly, and mark the important words | Actors (shopper, system), "shall" and "must", numbers, conditions (when, if), outcomes |
| 2. Rewrite | Turn every rule into one plain sentence | "When ..., the system must ..." |
| 3. Question | List what is ambiguous or missing | The exact question you will ask the analyst |
| 4. Derive | Write test ideas for each rule | Positive, negative and boundary cases |

## Example with BRD rule CR-2
> **CR-2** A cart line shall contain a minimum of 1 and a maximum of 10 units of the same product.

1. **Skim:** actor "cart line", "shall", numbers **1** and **10**, condition "same product".
2. **Rewrite:** *When the shopper adds the same product again, its line must stay between 1 and 10 units.*
3. **Question:** "What happens on the 11th click: is it ignored, or is a message shown? Which message?"
4. **Derive:** 1 unit accepted, 10 accepted (boundaries), 11 refused (negative), 0 never stored.

Two words deserve special attention: **"over"** and **"up to"**. "Orders over $50" does not tell you whether
exactly $50.00 counts. That single word is a classic source of bugs, and a question you should always ask.

## Your task
Each question below shows an excerpt from a ShopEasy document. Pick the correct plain sentence, spot what is
ambiguous, and choose the test case the rule leads to. When you are done, the **Requirements review**
section of your test plan is filled in and the BRD and API contract on the Documents tab show their plain
translation and test ideas.`,
  hints: [
    'A correct plain sentence keeps every number and condition of the original rule, and adds nothing.',
    'Something is ambiguous when two careful readers could build two different behaviours from the same sentence.',
    'A test idea that comes from a rule uses the rule\'s own numbers: the limit itself and just beyond it.',
  ],
  questions: [
    {
      q: 'Which plain sentence correctly restates **CR-2**?',
      docTitle: 'BRD v1.4, section 3.2.1',
      doc: '| ID | Requirement |\n|---|---|\n| CR-2 | A cart line shall contain a minimum of 1 and a maximum of 10 units of the same product. |',
      options: [
        'When the shopper adds the same product again, its cart line must stay between 1 and 10 units.',
        'The whole cart can hold at most 10 products.',
        'A shopper must buy at least 10 units of every product.',
        'The cart page must show 10 products at a time.',
      ],
      answer: 0,
      why: 'The rule is about one line (one product), with a lower limit of 1 and an upper limit of 10. The other sentences change who the rule applies to or invent new rules.',
      hint: 'Look at the words "cart line" and "same product": what exactly is limited?',
    },
    {
      q: 'What is **ambiguous or missing** in CO-4, so that you would ask the analyst? Select all that apply.',
      docTitle: 'BRD v1.4, section 3.2.2',
      doc: '| ID | Requirement |\n|---|---|\n| CO-4 | (Phase 2) A valid discount code shall give 10% off orders over $50. |',
      options: [
        'Whether an order of exactly $50.00 qualifies ("over")',
        'Whether the $50 is measured before or after other discounts and shipping',
        'Whether two discount codes can be used on the same order',
        'How to calculate 10% of an amount',
      ],
      answer: [0, 1, 2],
      why: 'Each of the three could be built two ways by two developers, so each is a question for the analyst. 10% itself is clear arithmetic. And "(Phase 2)" tells you the rule is out of scope for this release.',
      hint: 'For each option, ask: could two developers read the rule and build two different behaviours?',
    },
    {
      q: 'A product has **3 units in stock**. Which test case follows directly from **CR-3**?',
      docTitle: 'BRD v1.4, section 3.2.1',
      doc: '| ID | Requirement |\n|---|---|\n| CR-3 | The system shall not allow the shopper to add more units of a product than are available in stock. |',
      options: [
        'Add the product 3 times: accepted. Add it a 4th time: refused with a clear message.',
        'Add 10 units of any product.',
        'Check that the product image is visible.',
        'Check that the cart total has 2 decimals.',
      ],
      answer: 0,
      why: 'The stock level is the boundary: the last allowed unit (3) and the first refused one (4). Notice that CR-3 does not say which message: that is another question for the analyst.',
    },
    {
      q: 'Read the contract for **POST /api/orders**. Which question should you ask the analyst before designing API tests?',
      docTitle: 'Storefront API contract v1.4.0',
      doc: `\`\`\`yaml
/api/orders:
  post:
    requestBody:
      content:
        application/json:
          schema:
            type: object
            required: [items]
            properties:
              items:
                type: array
                minItems: 1
                items:
                  type: object
                  properties:
                    productId: { type: integer }
                    quantity: { type: integer, minimum: 1, maximum: 10 }
    responses:
      '201': { description: 'Created, body { orderNumber: "QA-48213" }' }
      '422': { description: 'Invalid order' }
\`\`\``,
      options: [
        'What does the API return when a productId does not exist in the catalog?',
        'What does "integer" mean?',
        'Why is the endpoint called /api/orders?',
        'Can we skip testing the API because the UI works?',
      ],
      answer: 0,
      why: 'The contract defines the quantity range and an empty list, but says nothing about unknown products. A missing rule is just as important as an unclear one.',
      hint: 'Look for an input that could be wrong but has no rule in the contract.',
    },
  ],
}));
planRead.artifact = {
  section: 'Requirements review',
  md: `**Documents reviewed:** BRD v1.4 section 3.2, user stories SHOP-101 to SHOP-103, wireframes W-03 and W-05 v0.3,
API contract v1.4.0, data dictionary v2.1, incident report INC-0412.

**Open questions sent to the product owner and analyst**

| # | Source | Question | Answer |
|---|---|---|---|
| Q1 | BRD CO-4 | Does an order of exactly $50.00 get the discount? Before or after other discounts? | Phase 2, out of scope for this release |
| Q2 | BRD CR-3 | Which message is shown when a product runs out of stock? | Open |
| Q3 | API contract | What does POST /api/orders return for an unknown productId? | Open |
| Q4 | Story SHOP-103 | What does an order number look like? | QA- followed by 5 digits |
| Q5 | Data dictionary | Does a cancelled order keep its total? Must every order have a payment? | Open |
| Q6 | Wireframe W-05 | Maximum length of name and address? | Open |

Untestable or unclear rules are not tested on guesses: they stay listed here until answered.`,
};

const planProduct = step('plan', quiz({
  id: 'understand-product', title: 'Meet ShopEasy and Define the Scope', difficulty: 'easy',
  blurb: 'Read the brief and the user stories, then decide what is in and out of scope.',
  instructions: `# Meet ShopEasy and Define the Scope

Congratulations, you just joined the ShopEasy team as their QA engineer! The release you will test adds a
**cart, login and checkout** to the shop's product catalog. Before you test anything, you plan.

## What is a test plan?
A **test plan** is a short document that answers: *what* will we test, *what not*, *what could go wrong*,
*how* will we test it, and *when* is testing done. It is "living": you fill it in step by step in this
project, and you can see it grow on the project page.

## Step one: understand the product
You cannot test what you do not understand. Read the **Brief** tab (the product description) and, on the
**Documents** tab, the sprint's **user stories** (SHOP-101 to SHOP-103). A user story describes a need from
the user's point of view:

> As a **shopper**, I want to **see the cart total**, so that **I know what I will pay**.

Its **acceptance criteria** are the rules that must be true for the story to be "done". Good criteria are
*testable*: you can check them with a clear yes or no.

| Acceptance criterion | Testable? | Why |
|---|---|---|
| The total equals the sum of price x quantity | Yes | You can calculate the expected value |
| The badge shows the number of units in the cart | Yes | 3 units added, badge must say 3 |
| The cart is easy to use | No | "Easy" means something different to everyone |

## Step two: define the scope
**Scope** says what you will test in this cycle (in scope) and what you will not (out of scope), with a
reason. Being explicit protects you: nobody can later say "why didn't QA test the payment provider?"
if the plan said it was out of scope and everyone agreed.

| Feature | In or out | Reason |
|---|---|---|
| Cart, login, checkout | In | New in this release, highest risk |
| Stored orders and reviews (databases) | In | Wrong data costs money and trust |
| External payment provider | Out | Owned and tested by the provider |

## Your task
Answer the questions below. Each one is a decision you will really make on your first project.
When all answers are correct, the **Scope** section of your test plan is filled in.`,
  hints: [
    'A criterion is testable when two different people checking it would always get the same yes or no.',
    'Out of scope means "we consciously do not test it in this cycle", usually because someone else owns it or it did not change.',
    'When a requirement is unclear, a tester does not guess: they ask the person who owns the requirement.',
  ],
  questions: [
    {
      q: 'Story: *As a shopper, I want to add products to a cart and see the total, so that I know what I will pay.* Which acceptance criteria are **testable**? Select all that apply.',
      options: [
        'The cart total equals the sum of price x quantity of every line',
        'The cart looks modern and friendly',
        'The cart badge shows the number of units in the cart',
        '"Clear cart" removes every line and the total becomes $0.00',
      ],
      answer: [0, 2, 3],
      why: 'Each of these three has an exact expected value you can check. "Modern and friendly" is an opinion, so it cannot pass or fail.',
      hint: 'Ask yourself for each one: could I write down the exact expected result?',
    },
    {
      q: 'Checkout sends card payments to an external provider, *PayFast*, which has its own QA team. Your release does not change that integration. What do you write in the scope?',
      options: [
        'In scope: we must test PayFast fraud rules and card networks ourselves',
        'Out of scope: the PayFast service itself (owned and tested by the provider); in scope: our checkout form and the orders we store',
        'Leave it out of the plan entirely: nobody needs to know',
        'In scope: test PayFast in production with a real card',
      ],
      answer: 1,
      why: 'Scope is about where your effort goes. You test what your team builds and changed (the checkout form and stored orders) and write down why the provider is out, so everyone agrees.',
      hint: 'Who owns PayFast, and did this release change it?',
    },
    {
      q: 'Your manager asks: "Can you test everything, on every browser and phone, by Friday?" It is Tuesday. What is the professional answer?',
      options: [
        '"Yes", and then work nights to try',
        '"No, impossible", and wait for new instructions',
        'Propose a scope: the new features and highest risks first, on the main browser, with a written list of what is out and why',
        'Test only what you find interesting',
      ],
      answer: 2,
      why: 'Exhaustive testing is impossible. A tester turns limited time into the best possible coverage by agreeing on a scope based on risk, and making the leftovers visible.',
    },
    {
      q: 'Read the scenario from story SHOP-103. It says a confirmation shows "my order number", but not what an order number looks like. What do you do?',
      docTitle: 'User story SHOP-103 (sprint 14)',
      doc: `**SHOP-103 Place an order**

\`\`\`gherkin
Scenario: Successful order
  Given my cart contains at least one product
  And I have filled in a valid name, email and address
  When I click "Place order"
  Then I see a confirmation with my order number
  And my cart is empty
\`\`\``,
      options: [
        'Guess a format and test it',
        'Ask the product owner and add the answer to the acceptance criteria (for example: QA- followed by 5 digits)',
        'Skip the check, it is not your problem',
        'Report a bug against the story',
      ],
      answer: 1,
      why: 'Unclear requirements are clarified, not guessed. The answer becomes a testable criterion: here the order number looks like QA-48213.',
    },
  ],
}));
planProduct.artifact = {
  section: 'Scope',
  md: `**Release under test:** ShopEasy storefront (QA Swag Shop) with the new cart, login and checkout.

| Area | In or out | Reason |
|---|---|---|
| Product list, search, category filter | In (smoke only) | Existing feature, regression check |
| Cart: add, quantity, total, badge, clear | In | New, handles money |
| Login: valid and invalid credentials | In | New, security relevant |
| Checkout: form validation, order number | In | New, the step where money is taken |
| Stored data: orders, order lines, reviews | In | Wrong data means wrong charges |
| Regression of incident INC-0412 (double order) | In | Happened in production before |
| Discount codes (BRD CO-4) | Out | Phase 2, not built in this release |
| Stock limits (BRD CR-3) | Out | Stock service not connected to the test build; question open with the analyst |
| PayFast payment provider internals | Out | Owned and tested by the provider, unchanged |
| Performance and load | Out | Planned for a later cycle |
| Mobile apps | Out | Not part of this release |

Open question answered by the product owner: order numbers look like **QA-** followed by 5 digits.`,
};

const planRisks = step('plan', quiz({
  id: 'risks-and-approach', title: 'Risks and Test Approach', difficulty: 'easy',
  blurb: 'Score risks by likelihood x impact and decide how each area will be tested.',
  instructions: `# Risks and Test Approach

You never have time to test everything equally. **Risk-based testing** means you spend the most effort
where a failure is most likely *and* would hurt the most.

## Scoring a risk
For each thing that could go wrong, give two scores from 1 (low) to 3 (high):
- **Likelihood**: how likely is it to break? (new code, complex logic, many changes = more likely)
- **Impact**: how bad is it for users or the business if it breaks?

**Risk score = likelihood x impact** (from 1 to 9). Higher score, more and earlier testing.

| Risk | Likelihood | Impact | Score |
|---|---|---|---|
| Cart or order total is wrong | 2 | 3 | 6 |
| Login accepts a wrong password | 1 | 3 | 3 |
| Typo in a product description | 2 | 1 | 2 |

Example: a wrong order total is quite likely (calculations are new code) and very harmful (customers pay the
wrong amount), so it gets 6 and is tested first, in the UI **and** in the database.

## The test approach
The **approach** says *how* you will test: which test types, which tools, which environment.

| Area | Approach | Tool |
|---|---|---|
| UI flows (cart, login, checkout) | Automated UI tests, run on every build | Playwright |
| Stored orders | Data checks with SQL queries | PostgreSQL |
| Reviews, carts, events | Data checks with queries | MongoDB |
| Things nobody wrote down | Short exploratory sessions | The shop in a browser |

## Your task
Answer the questions. When they are correct, the **Risks and approach** section of your plan is written.`,
  hints: [
    'Multiply likelihood by impact for each option and compare the numbers.',
    'The approach matches each risk with the cheapest test that can really catch it: data rules are checked where the data lives.',
    'The approach is about types of testing, tools and environments. The detailed steps of each check belong in test cases.',
  ],
  questions: [
    {
      q: 'Which risk has the **highest score**?',
      options: [
        'Search is slow on a 10-year-old laptop: likelihood 2, impact 1',
        'Stored order total differs from its lines: likelihood 2, impact 3',
        'Login button is 2 pixels off: likelihood 3, impact 1',
        'Wrong password is accepted: likelihood 1, impact 3',
      ],
      answer: 1,
      why: '2 x 3 = 6 beats 2, 3 and 3. Wrong totals are both plausible and costly, so they are tested first.',
      hint: 'Calculate likelihood x impact for every option.',
    },
    {
      q: 'Wrong password accepted scores 1 x 3 = 3, lower than a cosmetic issue scored 3 x 1 = 3. Equal scores. Which do you still test with priority, and why?',
      options: [
        'The cosmetic issue, because it is more likely',
        'The login check, because when two risks tie, the one with the higher impact usually wins: a security hole is far worse than a misaligned button',
        'Neither, equal scores mean both are unimportant',
        'Whichever is faster to test',
      ],
      answer: 1,
      why: 'The score is a guide, not a law. With a tie, impact breaks it: one wrong-password bug can expose every account.',
    },
    {
      q: 'Rule: "the total stored for an order equals the sum of quantity x unit price of its lines". What is the best way to check this rule for **all** orders?',
      options: [
        'Place one order in the UI and look at the screen',
        'Run a SQL query that compares orders.total with the sum of order_items for every order',
        'Ask the developer if it is correct',
        'Wait for customer complaints',
      ],
      answer: 1,
      why: 'One UI order proves one case. A query checks every stored order in a second, including old data the UI never shows you.',
    },
    {
      q: 'Which items belong in the **test approach** section? Select all that apply.',
      options: [
        'Automated UI tests with Playwright for cart, login and checkout',
        'Data checks with SQL (PostgreSQL) and queries on MongoDB',
        'Short exploratory sessions on the checkout',
        'The exact steps and expected result of every single test case',
      ],
      answer: [0, 1, 2],
      why: 'The approach names the kinds of testing and tools. The step by step details live in the test cases you design next.',
      hint: 'One option is too detailed for a plan: where do step by step instructions live?',
    },
  ],
}));
planRisks.artifact = {
  section: 'Risks and approach',
  md: `**Risks** (score = likelihood x impact, 1 to 9)

| Risk | Likelihood | Impact | Score | Covered by |
|---|---|---|---|---|
| Cart or stored order total is wrong | 2 | 3 | 6 | Playwright cart tests, SQL total check |
| Invalid data stored (quantity, broken references) | 2 | 2 | 4 | SQL and MongoDB data checks |
| Checkout accepts invalid or empty input | 2 | 2 | 4 | Playwright checkout tests, exploratory session |
| Login accepts wrong credentials | 1 | 3 | 3 | Playwright negative login tests |
| Search or filter shows wrong products | 1 | 2 | 2 | Smoke check only |

**Approach**

| Area | How | Tool |
|---|---|---|
| Cart, login, checkout | Automated UI tests, positive and negative, run on every build | Playwright |
| Orders and order lines | Data rule checks | SQL on PostgreSQL |
| Reviews, carts, events | Data rule checks | MongoDB queries |
| Unwritten expectations | Time-boxed exploratory sessions (30 minutes) | The shop in a browser |

Environment: local test build of ShopEasy with a copy of the production-like dataset.`,
};

const planCriteria = step('plan', quiz({
  id: 'entry-exit-criteria', title: 'Entry and Exit Criteria', difficulty: 'easy',
  blurb: 'Agree when testing can start and when it is finished.',
  instructions: `# Entry and Exit Criteria

Two questions cause endless arguments in teams: "Can QA start yet?" and "Are we done testing?".
A good plan answers both **before** testing starts, with measurable rules.

## Entry criteria: when can testing start?
Conditions that must be true before you begin, so you do not waste time testing a broken or missing build.

## Exit criteria: when is testing done?
Conditions that must be true to finish the cycle and give a release recommendation. They must be
**measurable**: a number or a yes/no, never a feeling.

| Type | Good (measurable) | Bad (vague) |
|---|---|---|
| Entry | The build is deployed to the test environment and the smoke test passes | The developers say it is ready |
| Entry | Test data (orders, reviews) is loaded | We will see what data there is |
| Exit | 100% of High-priority test cases executed | We tested enough |
| Exit | No open Critical bugs | Quality looks good |

Example: on Friday, 12 of 13 test cases ran and one **Critical** bug is still open. The exit criteria say
"no open Critical bugs", so testing is *not* done and you cannot recommend a release without saying so.
The criteria make that conversation factual instead of emotional.

## Your task
Answer the questions. They fill in the **Entry and exit criteria** section of your test plan.`,
  hints: [
    'Entry criteria are about being ready to start testing; they cannot depend on results of the testing itself.',
    'A good exit criterion can be checked by anyone with a number or a yes/no.',
    'If an exit criterion is not met, the tester does not hide it and does not decide alone: they report the facts and the risk.',
  ],
  questions: [
    {
      q: 'Which are good **entry criteria** for ShopEasy? Select all that apply.',
      options: [
        'The build is deployed to the test environment and the home page loads (smoke test passes)',
        'The test data (customers, orders, reviews) is loaded',
        'The user stories have acceptance criteria',
        'All bugs are fixed',
      ],
      answer: [0, 1, 2],
      why: 'These make sure you can test meaningfully from minute one. "All bugs are fixed" cannot be an entry criterion: you have not found the bugs yet.',
      hint: 'One option describes the result of testing, not a condition to start it.',
    },
    {
      q: 'Which is the best **exit criterion**?',
      options: [
        'The testers feel confident',
        'No open Critical bugs, and every High-priority test case has been executed',
        'We ran out of time',
        'The developers agree the release is fine',
      ],
      answer: 1,
      why: 'It is measurable: anyone can count open Critical bugs and executed High-priority cases and get the same answer.',
    },
    {
      q: 'Release day. All test cases ran, but one **Critical** bug is open, so an exit criterion is not met. What do you do?',
      options: [
        'Quietly change the criterion so it is met',
        'Block the release yourself by deleting the build',
        'Report the facts (the bug, its impact, the criterion not met) and recommend no-go; the release decision is made with the stakeholders',
        'Say nothing and let the release happen',
      ],
      answer: 2,
      why: 'QA provides the information and a clear recommendation. The business decides, but nobody can say they did not know the risk.',
    },
  ],
}));
planCriteria.artifact = {
  section: 'Entry and exit criteria',
  md: `**Entry criteria** (all must be true to start)
- The ShopEasy test build is deployed and the smoke test passes (home page lists 6 products)
- Test data is loaded in PostgreSQL (customers, products, orders, order lines, payments) and MongoDB (reviews, carts, events)
- Every user story in scope has acceptance criteria
- The test account qa_student exists

**Exit criteria** (all must be true to recommend go)

| Criterion | Target |
|---|---|
| High-priority test cases executed | 100% |
| Open Critical bugs | 0 |
| Open Major bugs with High priority | 0, or a fix date agreed with the product owner |
| Data rule checks (totals, quantities, references) | All pass |`,
};

// ------------------------------------------------------------------ design
const designCart = step('design', quiz({
  id: 'design-cart-checkout', title: 'Design Cart and Checkout Test Cases', difficulty: 'easy',
  blurb: 'Use boundary values and equivalence partitions to write the cart and checkout cases.',
  instructions: `# Design Cart and Checkout Test Cases

Now you turn the documents (BRD rules, stories, the W-05 wireframe and incident INC-0412) into **test cases**:
precise checks anyone can run and get the same result. Each rule you rewrote in plain words becomes one or
more test cases, and every test case can be traced back to the rule it checks.

## Anatomy of a test case

| Field | Example |
|---|---|
| ID | TC-01 |
| Title | Cart total multiplies price by quantity |
| Preconditions | Empty cart, home page open |
| Steps | 1. Add Rubber Duck twice. 2. Add Sticker Pack once. |
| Expected result | Badge shows 3, total reads "Total: $18.25" |
| Priority | High (comes from the risk score) |

## Technique 1: equivalence partitions
Inputs that the system treats the same way form a **partition**. Test **one value per partition** instead of
hundreds. For the checkout email: *empty*, *invalid* (\`ada.example.com\`), *valid* (\`ada@example.com\`).

## Technique 2: boundary values
Bugs love edges (\`<\` written instead of \`<=\`). For a range, test each edge and the value just outside it.
ShopEasy's rule: **an order line holds 1 to 10 units of a product.**

| Value | Partition | Expected |
|---|---|---|
| 0 | Too low | Rejected, never stored |
| 1 | Lowest valid | Accepted |
| 10 | Highest valid | Accepted |
| 11 | Too high | Rejected, never stored |

The shop's UI only lets you add one unit per click, so the 1 to 10 rule is checked where it is enforced
and stored: in the \`order_items\` table (that becomes TC-08, a **data** test case).

## Technique 3: regression cases from incidents
A bug that already hit production must never come back. Incident **INC-0412** (double-clicking "Place order"
created two orders) becomes **TC-06**: double-click the button, expect exactly one confirmation.

## Your task
Answer the questions. Your answers produce the cart and checkout cases **TC-01 to TC-08** on the
test-case board.`,
  hints: [
    'Boundary values are the edges of the valid range plus the first value outside each edge.',
    'An invalid email partition is any value the rule must reject; a valid one does not belong there.',
    'A good expected result is observable and exact: someone else could check it without asking you.',
  ],
  questions: [
    {
      q: 'Rule: an order line holds **1 to 10** units. Which set of values tests the **boundaries**?',
      options: ['1, 5, 10', '0, 1, 10, 11', '-100, 50, 1000', '2, 3, 4, 5, 6, 7, 8, 9'],
      answer: 1,
      why: '0 and 11 are just outside, 1 and 10 are the edges. Off-by-one bugs (like > 10 written as > 11) are caught by exactly these four values.',
      hint: 'Look at the edges of the range and one step beyond each edge.',
    },
    {
      q: 'Using row 6 of the checkout wireframe, which emails belong to the **invalid** partition? Select all that apply.',
      docTitle: 'Wireframe W-05, checkout form (v0.3)',
      doc: '| # | Element | Type | Required | Validation | Error message (exact) |\n|---|---|---|---|---|---|\n| 6 | Email | email | Yes | Format name@domain.tld | Please enter a valid email address. |',
      options: ['ada.example.com', 'ada@', 'ada@example.com', '@example.com'],
      answer: [0, 1, 3],
      why: 'All three lack a required part (the @, the domain or the name). ada@example.com is the valid partition.',
    },
    {
      q: 'Using the wireframe annotations, which is the best **expected result** for "Place order with an empty form"?',
      docTitle: 'Wireframe W-05, checkout form (v0.3)',
      doc: '| # | Element | Required | Validation | Error message (exact) |\n|---|---|---|---|---|\n| 5 | Full name | Yes | Trimmed, spaces only counts as empty | Please fill in all fields. |\n| 7 | Address | Yes | Trimmed | Please fill in all fields. |\n| 8 | Place order | | Form is hidden after the first click | |',
      options: [
        'It works',
        'An error appears',
        'The alert "Please fill in all fields." is shown and no order confirmation appears',
        'The page looks correct',
      ],
      answer: 2,
      why: 'It names the exact message and what must not happen. "An error appears" would pass even if the wrong error appeared.',
    },
    {
      q: 'Which test case comes from rule **CO-2**?',
      docTitle: 'BRD v1.4, section 3.2.2',
      doc: '| ID | Requirement |\n|---|---|\n| CO-2 | The system shall not create an order when the cart is empty. |',
      options: [
        'TC-05: A valid order shows an order number',
        'TC-07: Checkout is blocked when the cart is empty',
        'TC-01: Cart total multiplies price by quantity',
        'None, it is obvious and does not need a test',
      ],
      answer: 1,
      why: 'Every rule gets at least one test case. "Obvious" rules are exactly the ones nobody checks, and they break.',
    },
    {
      q: 'Which test case does the incident report require?',
      docTitle: 'Incident report INC-0412, action items',
      doc: '1. QA: add an automated regression test: double-click "Place order", expect the button to disappear and exactly one confirmation with one order number. Due before release 1.4.',
      options: [
        'TC-06: double-click "Place order", the button disappears and one confirmation with one order number is shown',
        'Click "Place order" once and check the title of the page',
        'No test: the hotfix is already in production',
        'Ask customer support to watch for complaints',
      ],
      answer: 0,
      why: 'An incident turns into a regression test, so the same bug cannot come back unnoticed in a later release.',
    },
  ],
}));
designCart.artifact = { testCases: CASES_UI };

const designLogin = step('design', quiz({
  id: 'design-login-data', title: 'Design Login and Data Test Cases', difficulty: 'easy',
  blurb: 'Write negative login cases and data checks for orders and reviews.',
  instructions: `# Design Login and Data Test Cases

## Negative testing
A **positive** test checks that valid input works. A **negative** test checks that invalid input is
**refused** correctly. Most real bugs (and almost all security holes) hide in the negative cases, so a
professional login suite has more negative tests than positive ones.

| Case | Input | Expected |
|---|---|---|
| Valid login (positive) | qa_student / forge123 | "Welcome back, qa_student!" |
| Wrong password | qa_student / wrong-password | "Invalid username or password." |
| Wrong letter case | QA_Student / forge123 | "Invalid username or password." |
| Empty fields | (nothing) | "Username and password are required." |

Notice the error does not say *which* part was wrong. That is on purpose: telling an attacker "this
username exists" helps them guess accounts.

## Data test cases
What the UI shows is only half the truth: the order is **stored** in databases and later used for billing,
shipping and reports. Data test cases check business rules directly in the data:
- **Consistency:** an order's \`total\` equals the sum of \`quantity x unit_price\` of its lines.
- **Referential integrity:** a review's \`productId\` must point to a product that exists.
- **Valid ranges:** a rating is from 1 to 5.

Example: a review for product 42 when the catalog only has products 1 to 6 is an **orphan**: it can never
be displayed, and it makes product statistics wrong.

## Your task
Answer the questions. Your answers add **TC-09 to TC-14** to the test-case board.`,
  hints: [
    'A negative case uses input the system must refuse. The valid login is the positive case.',
    'Think about what an attacker learns from a very precise error message.',
    'Reviews live in MongoDB but products live in PostgreSQL, so a review can point to an id that does not exist.',
  ],
  questions: [
    {
      q: 'Read the login annotations. Which are **negative** login test cases? Select all that apply.',
      docTitle: 'Wireframe W-03, login form (v0.3)',
      doc: '| # | Element | Required | Validation | Error message (exact) |\n|---|---|---|---|---|\n| 1 | Username | Yes | Must match an account, case-sensitive | Invalid username or password. |\n| 2 | Password | Yes | Masked input | Invalid username or password. |\n| 3 | Sign in | | One or both fields empty | Username and password are required. |',
      options: [
        'Correct username, wrong password',
        'Username typed in a different letter case (QA_Student)',
        'Both fields left empty',
        'Correct username and correct password',
      ],
      answer: [0, 1, 2],
      why: 'All three must be refused with a clear message. The last one is the positive (happy path) case.',
    },
    {
      q: 'Why should a wrong password show "Invalid username or password." instead of "Wrong password for qa_student"?',
      options: [
        'It is shorter',
        'It does not reveal which usernames exist, so attackers cannot discover accounts',
        'Developers find it easier to code',
        'There is no difference',
      ],
      answer: 1,
      why: 'Revealing that an account exists is an information leak. Your test should check the exact, neutral message.',
    },
    {
      q: 'Which test case checks this data dictionary rule for **all** orders?',
      docTitle: 'Data dictionary v2.1, table orders',
      doc: '| Column | Type | Null | Rule |\n|---|---|---|---|\n| total | numeric(10,2) | No | Sum of the line amounts (quantity x unit_price) of the order, 2 decimals |',
      options: [
        'Place an order in the UI and compare with a calculator',
        'A data test case: query orders with order_items and list every order whose total differs',
        'Check that the orders table is not empty',
        'Count the orders',
      ],
      answer: 1,
      why: 'Listing the orders that break the rule gives an exact, repeatable expected result: zero rows.',
    },
    {
      q: 'A review in MongoDB has \`productId: 42\`. Products have ids 1 to 6. What kind of defect is this?',
      options: ['A boundary value', 'An orphaned (broken) reference', 'A performance problem', 'Not a defect'],
      answer: 1,
      why: 'The review references something that does not exist. TC-14 looks for exactly this, plus ratings outside 1 to 5.',
    },
  ],
}));
designLogin.artifact = { testCases: CASES_LOGIN_DATA };

// ------------------------------------------------------------------ execute: Playwright login
const runLogin = step('execute', pw({
  id: 'run-login-tests', title: 'Run the Login Tests', difficulty: 'easy',
  blurb: 'Automate TC-09 to TC-12 with Playwright and record the results.',
  instructions: `# Run the Login Tests

Planning and design are done: time to **execute**. You run each test case, compare the actual result with
the expected one and record a status.

| Status | Meaning |
|---|---|
| Pass | Actual result equals the expected result |
| Fail | Actual result differs: you raise a bug |
| Blocked | The test could not run (for example the page did not load) |

You will **automate** the login cases with Playwright, so they can run again on every new build in
seconds. Automated tests are also *regression tests*: if a later build breaks login, they notice.

Each automated test follows your test case: **open** the page, **act** (fill and click), **check** the
expected result with \`expect\`. Example, TC-09 is already written for you in the starter:

\`\`\`js
await page.getByLabel('Username').fill('qa_student');
await page.getByLabel('Password').fill('forge123');
await page.getByRole('button', { name: 'Sign in' }).click();
await expect(page.getByTestId('welcome')).toHaveText('Welcome back, qa_student!');
\`\`\`

## Your task
Complete the three empty tests in the starter, one per test case:

| Test | Fill | Expected (exact text) |
|---|---|---|
| TC-10 wrong password | qa_student / wrong-password | alert \`Invalid username or password.\`, and the welcome message stays hidden |
| TC-11 username case | QA_Student / forge123 | alert \`Invalid username or password.\` |
| TC-12 empty fields | nothing, just click *Sign in* | alert \`Username and password are required.\` |

The error message has the role \`alert\`: \`page.getByRole('alert')\`. To check something is **not** shown, use
\`toBeHidden()\` (Python: \`to_be_hidden()\`).

Click **Run**. Your tests must pass on the real shop and fail on 4 broken builds (one per test case).`,
  hints: [
    'Copy the fill and click lines from TC-09 into each test and change only the values. For TC-12, skip the fill lines and just click Sign in.',
    "The check is `await expect(page.getByRole('alert')).toHaveText('Invalid username or password.');` (Python: `expect(page.get_by_role(\"alert\")).to_have_text(\"Invalid username or password.\")`).",
    "For TC-10 also add `await expect(page.getByTestId('welcome')).toBeHidden();` (Python: `expect(page.get_by_test_id(\"welcome\")).to_be_hidden()`).",
  ],
  variants: ['welcome-bug', 'login-bug', 'username-case-bug', 'required-bug'],
  starter: {
    javascript: `const { test, expect } = require('@playwright/test');

// TC-09 is done for you: use it as your model.
test('TC-09 valid login greets the user', async ({ page }) => {
  await page.goto('/login.html');
  await page.getByLabel('Username').fill('qa_student');
  await page.getByLabel('Password').fill('forge123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByTestId('welcome')).toHaveText('Welcome back, qa_student!');
});

test('TC-10 wrong password is rejected', async ({ page }) => {
  await page.goto('/login.html');
  // TODO 1: fill Username with "qa_student" and Password with "wrong-password"
  // TODO 2: click the "Sign in" button
  // TODO 3: expect the alert to have the text "Invalid username or password."
  // TODO 4: expect the welcome message (test id "welcome") to be hidden
});

test('TC-11 username is case-sensitive', async ({ page }) => {
  await page.goto('/login.html');
  // TODO 1: fill Username with "QA_Student" (different letter case) and Password with "forge123"
  // TODO 2: click the "Sign in" button
  // TODO 3: expect the alert to have the text "Invalid username or password."
});

test('TC-12 empty fields show the required message', async ({ page }) => {
  await page.goto('/login.html');
  // TODO 1: do NOT fill anything, just click the "Sign in" button
  // TODO 2: expect the alert to have the text "Username and password are required."
});
`,
    python: `from playwright.sync_api import Page, expect


# TC-09 is done for you: use it as your model.
def test_tc09_valid_login_greets_the_user(page: Page):
    page.goto("/login.html")
    page.get_by_label("Username").fill("qa_student")
    page.get_by_label("Password").fill("forge123")
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_test_id("welcome")).to_have_text("Welcome back, qa_student!")


def test_tc10_wrong_password_is_rejected(page: Page):
    page.goto("/login.html")
    # TODO 1: fill Username with "qa_student" and Password with "wrong-password"
    # TODO 2: click the "Sign in" button
    # TODO 3: expect the alert to have the text "Invalid username or password."
    # TODO 4: expect the welcome message (test id "welcome") to be hidden


def test_tc11_username_is_case_sensitive(page: Page):
    page.goto("/login.html")
    # TODO 1: fill Username with "QA_Student" (different letter case) and Password with "forge123"
    # TODO 2: click the "Sign in" button
    # TODO 3: expect the alert to have the text "Invalid username or password."


def test_tc12_empty_fields_show_the_required_message(page: Page):
    page.goto("/login.html")
    # TODO 1: do NOT fill anything, just click the "Sign in" button
    # TODO 2: expect the alert to have the text "Username and password are required."
`,
  },
  solution: {
    javascript: `const { test, expect } = require('@playwright/test');

test('TC-09 valid login greets the user', async ({ page }) => {
  await page.goto('/login.html');
  await page.getByLabel('Username').fill('qa_student');
  await page.getByLabel('Password').fill('forge123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByTestId('welcome')).toHaveText('Welcome back, qa_student!');
});

test('TC-10 wrong password is rejected', async ({ page }) => {
  await page.goto('/login.html');
  await page.getByLabel('Username').fill('qa_student');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Invalid username or password.');
  await expect(page.getByTestId('welcome')).toBeHidden();
});

test('TC-11 username is case-sensitive', async ({ page }) => {
  await page.goto('/login.html');
  await page.getByLabel('Username').fill('QA_Student');
  await page.getByLabel('Password').fill('forge123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Invalid username or password.');
});

test('TC-12 empty fields show the required message', async ({ page }) => {
  await page.goto('/login.html');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Username and password are required.');
});
`,
    python: `from playwright.sync_api import Page, expect


def test_tc09_valid_login_greets_the_user(page: Page):
    page.goto("/login.html")
    page.get_by_label("Username").fill("qa_student")
    page.get_by_label("Password").fill("forge123")
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_test_id("welcome")).to_have_text("Welcome back, qa_student!")


def test_tc10_wrong_password_is_rejected(page: Page):
    page.goto("/login.html")
    page.get_by_label("Username").fill("qa_student")
    page.get_by_label("Password").fill("wrong-password")
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_role("alert")).to_have_text("Invalid username or password.")
    expect(page.get_by_test_id("welcome")).to_be_hidden()


def test_tc11_username_is_case_sensitive(page: Page):
    page.goto("/login.html")
    page.get_by_label("Username").fill("QA_Student")
    page.get_by_label("Password").fill("forge123")
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_role("alert")).to_have_text("Invalid username or password.")


def test_tc12_empty_fields_show_the_required_message(page: Page):
    page.goto("/login.html")
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_role("alert")).to_have_text("Username and password are required.")
`,
  },
}));
runLogin.artifact = {
  results: [
    { id: 'TC-09', status: 'pass' },
    { id: 'TC-10', status: 'pass' },
    { id: 'TC-11', status: 'pass' },
    { id: 'TC-12', status: 'pass' },
  ],
  bugs: [],
};

// ------------------------------------------------------------------ execute: Playwright cart + checkout
const runCart = step('execute', pw({
  id: 'run-cart-checkout-tests', title: 'Run the Cart and Checkout Tests', difficulty: 'easy',
  blurb: 'Automate TC-01 to TC-06, then explore TC-07 by hand and log what you find.',
  instructions: `# Run the Cart and Checkout Tests

Automated tests check what you planned. **Exploratory testing** finds what nobody planned: while executing,
you stay curious, try something slightly different and write down anything unexpected. Both are part of
execution, and the best testers do both.

| Kind | What you do | Finds |
|---|---|---|
| Scripted (automated) | Follow the test case exactly | Regressions of known behaviour |
| Exploratory | Try variations, follow your curiosity | Problems nobody wrote a requirement for |

Example: while writing the checkout tests, you notice your test opened \`/checkout.html\` without adding any
product, and the shop still happily took the order. That is worth a test case of its own.

## Your task, part 1: automate TC-01 to TC-06
TC-01 is written for you. Complete the others:

| Test | Steps | Expected |
|---|---|---|
| TC-02 clear cart | add Rubber Duck and Sticker Pack, click *Clear cart* | badge \`0\`, total \`Total: $0.00\`, text \`Your cart is empty\` visible |
| TC-03 empty form | on \`/checkout.html\` click *Place order* | alert \`Please fill in all fields.\` |
| TC-04 invalid email | name \`Ada Lovelace\`, email \`ada.example.com\`, address \`1 Test Street\`, click *Place order* | alert \`Please enter a valid email address.\` |
| TC-05 valid order | add Rubber Duck on \`/\`, go to \`/checkout.html\`, fill valid data (email \`ada@example.com\`), click *Place order* | confirmation matches \`/order number is QA-\\d{5}/\` and the badge shows \`0\` |
| TC-06 double-click (INC-0412) | same as TC-05, but **double-click** *Place order* with \`dblclick()\` | the *Place order* button is hidden and the confirmation matches \`/order number is QA-\\d{5}/\` |

The order number is random (QA-48213...), so TC-05 checks it with a **regular expression**:
\`/order number is QA-\\d{5}/\` means "the text *order number is QA-* followed by 5 digits". In Python:
\`re.compile(r"order number is QA-\\d{5}")\`. The confirmation takes about a second to appear; \`expect\` waits for it.

TC-06 comes from incident report **INC-0412** (Documents tab): in September a double-click created two orders.
A test written from an incident is a **regression test**: it makes sure the same bug never comes back.
In Playwright, \`locator.dblclick()\` double-clicks (Python: \`.dblclick()\` too).

Click **Run**: your tests must pass on the real shop and catch 7 broken builds.

## Your task, part 2: explore TC-07 by hand
Open *Playground, Demo Shop*, make sure the cart is empty, go to the checkout, fill the form and place the
order. Compare with TC-07 ("Checkout is blocked when the cart is empty"). What you see is recorded as
**BUG-1** on the project page once this step is complete.`,
  hints: [
    "Clicking a product's button: `page.getByRole('button', { name: 'Add Sticker Pack to cart' }).click()`. Copy the pattern from TC-01.",
    "Checks: `await expect(page.getByRole('alert')).toHaveText('Please fill in all fields.');` and `await expect(page.getByText('Your cart is empty')).toBeVisible();`",
    "TC-05 and TC-06: after `page.goto('/checkout.html')` fill the three fields with `getByLabel(...)`, click Place order, then `await expect(page.getByTestId('order-confirmation')).toHaveText(/order number is QA-\\d{5}/);` and `await expect(page.getByTestId('cart-count')).toHaveText('0');`",
  ],
  variants: ['cart-bug', 'badge-bug', 'clear-cart-bug', 'validation-bug', 'email-bug', 'checkout-bug', 'cart-kept-bug'],
  starter: {
    javascript: `const { test, expect } = require('@playwright/test');

// TC-01 is done for you: use it as your model.
test('TC-01 cart total multiplies price by quantity', async ({ page }) => {
  await page.goto('/');
  const addDuck = page.getByRole('button', { name: 'Add Rubber Duck to cart' });
  await addDuck.click();
  await addDuck.click();
  await page.getByRole('button', { name: 'Add Sticker Pack to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('3');
  await expect(page.getByTestId('cart-total')).toHaveText('Total: $18.25');
});

test('TC-02 clear cart empties the cart', async ({ page }) => {
  await page.goto('/');
  // TODO 1: add one Rubber Duck and one Sticker Pack
  // TODO 2: click the "Clear cart" button
  // TODO 3: expect the badge (test id "cart-count") to have the text "0"
  // TODO 4: expect the total (test id "cart-total") to have the text "Total: $0.00"
  // TODO 5: expect the text "Your cart is empty" to be visible
});

test('TC-03 checkout rejects an empty form', async ({ page }) => {
  await page.goto('/checkout.html');
  // TODO 1: click the "Place order" button without filling anything
  // TODO 2: expect the alert to have the text "Please fill in all fields."
});

test('TC-04 checkout rejects an invalid email', async ({ page }) => {
  await page.goto('/checkout.html');
  // TODO 1: fill "Full name" with "Ada Lovelace", "Email" with "ada.example.com", "Address" with "1 Test Street"
  // TODO 2: click the "Place order" button
  // TODO 3: expect the alert to have the text "Please enter a valid email address."
});

test('TC-05 valid order shows an order number and empties the cart', async ({ page }) => {
  await page.goto('/');
  // TODO 1: add one Rubber Duck, then open "/checkout.html" with page.goto
  // TODO 2: fill "Full name", "Email" (ada@example.com) and "Address" with valid values
  // TODO 3: click the "Place order" button
  // TODO 4: expect the confirmation (test id "order-confirmation") to match /order number is QA-\\d{5}/
  // TODO 5: expect the badge (test id "cart-count") to have the text "0"
});

test('TC-06 double-clicking Place order submits only once (INC-0412)', async ({ page }) => {
  await page.goto('/');
  // TODO 1: add one Rubber Duck, open "/checkout.html" and fill the three fields with valid values (like TC-05)
  // TODO 2: DOUBLE-click the "Place order" button: page.getByRole('button', { name: 'Place order' }).dblclick()
  // TODO 3: expect the "Place order" button to be hidden (toBeHidden)
  // TODO 4: expect the confirmation (test id "order-confirmation") to match /order number is QA-\\d{5}/
});
`,
    python: `import re
from playwright.sync_api import Page, expect


# TC-01 is done for you: use it as your model.
def test_tc01_cart_total_multiplies_price_by_quantity(page: Page):
    page.goto("/")
    add_duck = page.get_by_role("button", name="Add Rubber Duck to cart")
    add_duck.click()
    add_duck.click()
    page.get_by_role("button", name="Add Sticker Pack to cart").click()
    expect(page.get_by_test_id("cart-count")).to_have_text("3")
    expect(page.get_by_test_id("cart-total")).to_have_text("Total: $18.25")


def test_tc02_clear_cart_empties_the_cart(page: Page):
    page.goto("/")
    # TODO 1: add one Rubber Duck and one Sticker Pack
    # TODO 2: click the "Clear cart" button
    # TODO 3: expect the badge (test id "cart-count") to have the text "0"
    # TODO 4: expect the total (test id "cart-total") to have the text "Total: $0.00"
    # TODO 5: expect the text "Your cart is empty" to be visible


def test_tc03_checkout_rejects_an_empty_form(page: Page):
    page.goto("/checkout.html")
    # TODO 1: click the "Place order" button without filling anything
    # TODO 2: expect the alert to have the text "Please fill in all fields."


def test_tc04_checkout_rejects_an_invalid_email(page: Page):
    page.goto("/checkout.html")
    # TODO 1: fill "Full name" with "Ada Lovelace", "Email" with "ada.example.com", "Address" with "1 Test Street"
    # TODO 2: click the "Place order" button
    # TODO 3: expect the alert to have the text "Please enter a valid email address."


def test_tc05_valid_order_shows_an_order_number_and_empties_the_cart(page: Page):
    page.goto("/")
    # TODO 1: add one Rubber Duck, then open "/checkout.html" with page.goto
    # TODO 2: fill "Full name", "Email" (ada@example.com) and "Address" with valid values
    # TODO 3: click the "Place order" button
    # TODO 4: expect the confirmation (test id "order-confirmation") to match re.compile(r"order number is QA-\\d{5}")
    # TODO 5: expect the badge (test id "cart-count") to have the text "0"


def test_tc06_double_clicking_place_order_submits_only_once(page: Page):
    page.goto("/")
    # TODO 1: add one Rubber Duck, open "/checkout.html" and fill the three fields with valid values (like TC-05)
    # TODO 2: DOUBLE-click the "Place order" button: page.get_by_role("button", name="Place order").dblclick()
    # TODO 3: expect the "Place order" button to be hidden (to_be_hidden)
    # TODO 4: expect the confirmation (test id "order-confirmation") to match re.compile(r"order number is QA-\\d{5}")
`,
  },
  solution: {
    javascript: `const { test, expect } = require('@playwright/test');

test('TC-01 cart total multiplies price by quantity', async ({ page }) => {
  await page.goto('/');
  const addDuck = page.getByRole('button', { name: 'Add Rubber Duck to cart' });
  await addDuck.click();
  await addDuck.click();
  await page.getByRole('button', { name: 'Add Sticker Pack to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('3');
  await expect(page.getByTestId('cart-total')).toHaveText('Total: $18.25');
});

test('TC-02 clear cart empties the cart', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Rubber Duck to cart' }).click();
  await page.getByRole('button', { name: 'Add Sticker Pack to cart' }).click();
  await page.getByRole('button', { name: 'Clear cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('0');
  await expect(page.getByTestId('cart-total')).toHaveText('Total: $0.00');
  await expect(page.getByText('Your cart is empty')).toBeVisible();
});

test('TC-03 checkout rejects an empty form', async ({ page }) => {
  await page.goto('/checkout.html');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('alert')).toHaveText('Please fill in all fields.');
});

test('TC-04 checkout rejects an invalid email', async ({ page }) => {
  await page.goto('/checkout.html');
  await page.getByLabel('Full name').fill('Ada Lovelace');
  await page.getByLabel('Email').fill('ada.example.com');
  await page.getByLabel('Address').fill('1 Test Street');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('alert')).toHaveText('Please enter a valid email address.');
});

test('TC-05 valid order shows an order number and empties the cart', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Rubber Duck to cart' }).click();
  await page.goto('/checkout.html');
  await page.getByLabel('Full name').fill('Ada Lovelace');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByLabel('Address').fill('1 Test Street');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByTestId('order-confirmation')).toHaveText(/order number is QA-\\d{5}/);
  await expect(page.getByTestId('cart-count')).toHaveText('0');
});

test('TC-06 double-clicking Place order submits only once (INC-0412)', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Rubber Duck to cart' }).click();
  await page.goto('/checkout.html');
  await page.getByLabel('Full name').fill('Ada Lovelace');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByLabel('Address').fill('1 Test Street');
  await page.getByRole('button', { name: 'Place order' }).dblclick();
  await expect(page.getByRole('button', { name: 'Place order' })).toBeHidden();
  await expect(page.getByTestId('order-confirmation')).toHaveText(/order number is QA-\\d{5}/);
});
`,
    python: `import re
from playwright.sync_api import Page, expect


def test_tc01_cart_total_multiplies_price_by_quantity(page: Page):
    page.goto("/")
    add_duck = page.get_by_role("button", name="Add Rubber Duck to cart")
    add_duck.click()
    add_duck.click()
    page.get_by_role("button", name="Add Sticker Pack to cart").click()
    expect(page.get_by_test_id("cart-count")).to_have_text("3")
    expect(page.get_by_test_id("cart-total")).to_have_text("Total: $18.25")


def test_tc02_clear_cart_empties_the_cart(page: Page):
    page.goto("/")
    page.get_by_role("button", name="Add Rubber Duck to cart").click()
    page.get_by_role("button", name="Add Sticker Pack to cart").click()
    page.get_by_role("button", name="Clear cart").click()
    expect(page.get_by_test_id("cart-count")).to_have_text("0")
    expect(page.get_by_test_id("cart-total")).to_have_text("Total: $0.00")
    expect(page.get_by_text("Your cart is empty")).to_be_visible()


def test_tc03_checkout_rejects_an_empty_form(page: Page):
    page.goto("/checkout.html")
    page.get_by_role("button", name="Place order").click()
    expect(page.get_by_role("alert")).to_have_text("Please fill in all fields.")


def test_tc04_checkout_rejects_an_invalid_email(page: Page):
    page.goto("/checkout.html")
    page.get_by_label("Full name").fill("Ada Lovelace")
    page.get_by_label("Email").fill("ada.example.com")
    page.get_by_label("Address").fill("1 Test Street")
    page.get_by_role("button", name="Place order").click()
    expect(page.get_by_role("alert")).to_have_text("Please enter a valid email address.")


def test_tc05_valid_order_shows_an_order_number_and_empties_the_cart(page: Page):
    page.goto("/")
    page.get_by_role("button", name="Add Rubber Duck to cart").click()
    page.goto("/checkout.html")
    page.get_by_label("Full name").fill("Ada Lovelace")
    page.get_by_label("Email").fill("ada@example.com")
    page.get_by_label("Address").fill("1 Test Street")
    page.get_by_role("button", name="Place order").click()
    expect(page.get_by_test_id("order-confirmation")).to_have_text(re.compile(r"order number is QA-\\d{5}"))
    expect(page.get_by_test_id("cart-count")).to_have_text("0")


def test_tc06_double_clicking_place_order_submits_only_once(page: Page):
    page.goto("/")
    page.get_by_role("button", name="Add Rubber Duck to cart").click()
    page.goto("/checkout.html")
    page.get_by_label("Full name").fill("Ada Lovelace")
    page.get_by_label("Email").fill("ada@example.com")
    page.get_by_label("Address").fill("1 Test Street")
    page.get_by_role("button", name="Place order").dblclick()
    expect(page.get_by_role("button", name="Place order")).to_be_hidden()
    expect(page.get_by_test_id("order-confirmation")).to_have_text(re.compile(r"order number is QA-\\d{5}"))
`,
  },
}));
runCart.artifact = {
  results: [
    { id: 'TC-01', status: 'pass' },
    { id: 'TC-02', status: 'pass' },
    { id: 'TC-03', status: 'pass' },
    { id: 'TC-04', status: 'pass' },
    { id: 'TC-05', status: 'pass' },
    { id: 'TC-06', status: 'pass' },
    { id: 'TC-07', status: 'fail', bug: 'BUG-1' },
  ],
  bugs: [BUG_EMPTY_CART],
};

// ------------------------------------------------------------------ execute: SQL quantity boundaries
const runQuantity = step('execute', {
  id: 'check-order-quantities', title: 'Check Stored Quantities (SQL)', kind: 'sql', difficulty: 'easy',
  blurb: 'Run TC-08: find order lines whose quantity breaks the 1 to 10 rule.',
  instructions: `# Check Stored Quantities (SQL)

The UI is only the front door. Every order ends up as rows in a **database**, and billing, shipping and
reports all read those rows. A **data check** is a query that lists the rows breaking a business rule.
The expected result of a data check is always the same: **no rows**. Every row you get back is a defect.

Remember the boundary values you designed for TC-08:

| Quantity | Valid? |
|---|---|
| 0 | No (too low) |
| 1 | Yes (lowest) |
| 10 | Yes (highest) |
| 11 | No (too high) |

A row is **broken** when its quantity is *below 1* **or** *above 10*. In SQL, \`OR\` keeps a row when at least
one condition is true:

\`\`\`sql
SELECT ... FROM order_items
WHERE quantity < 1 OR quantity > 10;
\`\`\`

The dataset contains orders at the exact edges (order 1005 has 10 Sticker Packs, order 1008 has 1),
so your query also proves the valid boundaries are **not** reported.

## Your task
List the broken order lines with three columns, **order_id, product_id, quantity**, sorted by \`order_id\`.
Replace \`???\` in the starter with the condition. Every row you find becomes part of **BUG-2**.

${SQL_TABLES}`,
  hints: [
    'The condition has two parts joined by OR: one for "too low" and one for "too high".',
    'Too low means smaller than 1: `quantity < 1`. Too high means bigger than 10: `quantity > 10`.',
    'The full line is `WHERE quantity < 1 OR quantity > 10`. You should get 2 rows.',
  ],
  seedSql,
  starter: {
    sql: `-- TC-08: an order line must hold from 1 to 10 units.
-- TODO: replace ??? with a condition that keeps only the BROKEN lines:
--       quantity below 1 OR quantity above 10.
SELECT order_id, product_id, quantity
FROM order_items
WHERE ???
ORDER BY order_id;
`,
  },
  solution: 'SELECT order_id, product_id, quantity FROM order_items WHERE quantity < 1 OR quantity > 10 ORDER BY order_id;',
  ordered: true,
  artifact: { results: [{ id: 'TC-08', status: 'fail', bug: 'BUG-2' }], bugs: [BUG_QUANTITY] },
});

// ------------------------------------------------------------------ execute: SQL order totals
const runTotals = step('execute', {
  id: 'check-order-totals', title: 'Check Order Totals (SQL)', kind: 'sql', difficulty: 'easy',
  blurb: 'Run TC-13: find orders whose stored total differs from the sum of their lines.',
  instructions: `# Check Order Totals (SQL)

This is the highest risk in your plan (score 6): a wrong total means a customer pays the wrong amount.
The rule comes from the **data dictionary** (Documents tab): *orders.total = sum of the line amounts
(quantity x unit_price), 2 decimals*. Note that it says **unit_price** (the price when the order was placed),
not the product's current price: if the shop changes a price tomorrow, old orders must not look wrong.
The UI test TC-01 proved the **cart** calculates correctly. Now you check the **stored** orders, including
orders placed long before your test run.

## Reconciliation
Comparing two numbers that must agree is called **reconciliation**. Here:

| Order | Stored total | Lines | Sum of lines | Status |
|---|---|---|---|---|
| 1001 | 18.25 | 2 x 7.50 + 1 x 3.25 | 18.25 | OK |
| 1003 | 21.95 | 1 x 12.00 + 1 x 9.95 | 21.95 | OK |

In SQL you calculate the sum of the lines per order with \`JOIN\` + \`GROUP BY\` + \`SUM\`, and keep only the
orders that disagree with \`HAVING\` (a \`WHERE\` for groups). \`<>\` means "is different from".

\`\`\`sql
GROUP BY o.id, o.total
HAVING o.total <> SUM(i.quantity * i.unit_price)
\`\`\`

## Your task
The starter already calculates the sum of the lines for **every** order (run it once to see all 10).
Add the \`HAVING\` line where the TODO says, so only the **wrong** orders remain. Expected columns:
**id, total, items_total**, sorted by id. Each row you find becomes part of **BUG-3**.

${SQL_TABLES}`,
  hints: [
    'Run the starter first: it shows every order with its stored total and the sum of its lines. Compare them by eye.',
    'HAVING goes after GROUP BY and before ORDER BY. It can use SUM(...) because it filters groups.',
    'Add the line `HAVING o.total <> SUM(i.quantity * i.unit_price)`. You should get 2 orders.',
  ],
  seedSql,
  starter: {
    sql: `-- TC-13: an order's total must equal the sum of quantity * unit_price of its lines.
SELECT o.id,
       o.total,
       SUM(i.quantity * i.unit_price) AS items_total
FROM orders o
JOIN order_items i ON i.order_id = o.id
GROUP BY o.id, o.total
-- TODO: on the next line, add a HAVING condition that keeps only the orders
--       where o.total is different (<>) from SUM(i.quantity * i.unit_price)

ORDER BY o.id;
`,
  },
  solution: `SELECT o.id, o.total, SUM(i.quantity * i.unit_price) AS items_total
FROM orders o
JOIN order_items i ON i.order_id = o.id
GROUP BY o.id, o.total
HAVING o.total <> SUM(i.quantity * i.unit_price)
ORDER BY o.id;`,
  ordered: true,
  artifact: { results: [{ id: 'TC-13', status: 'fail', bug: 'BUG-3' }], bugs: [BUG_TOTALS] },
});

// ------------------------------------------------------------------ execute: MongoDB reviews
const runReviews = step('execute', {
  id: 'check-reviews', title: 'Check Product Reviews (MongoDB)', kind: 'mongo', difficulty: 'easy',
  blurb: 'Run TC-14: find reviews for products that do not exist or with an impossible rating.',
  instructions: `# Check Product Reviews (MongoDB)

ShopEasy stores reviews in **MongoDB**, a document database, while products live in PostgreSQL. Nothing
forces a review's \`productId\` to match a real product: the database will store anything. That is why
testers check **referential integrity** themselves.

TC-14 has two rules. A review is **broken** when *at least one* is false:

| Rule | Broken when | MongoDB filter |
|---|---|---|
| Product exists (ids 1 to 6) | productId is not in the list | \`{ productId: { $nin: [1, 2, 3, 4, 5, 6] } }\` |
| Rating from 1 to 5 | rating below 1 | \`{ rating: { $lt: 1 } }\` |
| Rating from 1 to 5 | rating above 5 | \`{ rating: { $gt: 5 } }\` |

\`$nin\` means "not in this list", \`$lt\` "less than", \`$gt\` "greater than". To match documents where **any**
condition is true, put the conditions in an \`$or\` array:

\`\`\`js
{ $or: [ { condition1 }, { condition2 }, { condition3 } ] }
\`\`\`

Example: \`{ _id: 'R-8', productId: 1, rating: 1 }\` is valid (rating 1 is the lowest allowed value, a
boundary) and must **not** appear in your result.

## Your task
In the starter, replace the TODO comment inside \`find({ ... })\` with an \`$or\` filter that matches the broken
reviews. The projection (which fields to return) is already written. Each document you find becomes part
of **BUG-4**.

${MONGO_COLLECTIONS}`,
  hints: [
    'The filter object is `{ $or: [ ... ] }` with the three conditions from the table inside the square brackets, separated by commas.',
    'Be careful with the brackets: `$nin` takes an array `[1, 2, 3, 4, 5, 6]`, and `$or` takes an array of objects.',
    'The whole filter: `{ $or: [{ productId: { $nin: [1, 2, 3, 4, 5, 6] } }, { rating: { $lt: 1 } }, { rating: { $gt: 5 } }] }`. You should get 3 reviews.',
  ],
  seedMongo,
  starter: {
    mongodb: `// TC-14: a review must point to an existing product (ids 1 to 6)
// and have a rating from 1 to 5. Find the reviews that break a rule.
return db.collection('reviews')
  .find(
    {
      // TODO: replace this comment with  $or: [ ... ]  holding three conditions:
      //   productId not in [1, 2, 3, 4, 5, 6]   ->  { productId: { $nin: [1, 2, 3, 4, 5, 6] } }
      //   rating below 1                         ->  { rating: { $lt: 1 } }
      //   rating above 5                         ->  { rating: { $gt: 5 } }
    },
    { projection: { _id: 1, productId: 1, rating: 1 } }
  )
  .sort({ _id: 1 })
  .toArray();
`,
  },
  solution: `return db.collection('reviews')
  .find(
    { $or: [{ productId: { $nin: [1, 2, 3, 4, 5, 6] } }, { rating: { $lt: 1 } }, { rating: { $gt: 5 } }] },
    { projection: { _id: 1, productId: 1, rating: 1 } }
  )
  .sort({ _id: 1 })
  .toArray();`,
  artifact: { results: [{ id: 'TC-14', status: 'fail', bug: 'BUG-4' }], bugs: [BUG_REVIEWS] },
});

// ------------------------------------------------------------------ report
const reportBug = step('report', quiz({
  id: 'write-bug-report', title: 'Write an Actionable Bug Report', difficulty: 'easy',
  blurb: 'What makes a bug report actionable, and the difference between severity and priority.',
  instructions: `# Write an Actionable Bug Report

Finding a bug is half the job. If the developer cannot reproduce it or does not understand why it matters,
it will not be fixed. An **actionable** bug report lets anyone reproduce the problem without asking you a
single question.

## Anatomy of a good bug report

| Field | BUG-3 example |
|---|---|
| Title | Order total does not match its lines: order 1004 charged $30.00, lines sum to $26.97 |
| Environment | ShopEasy test build, PostgreSQL test database |
| Steps to reproduce | 1. Connect to the database. 2. Run the totals query (attached). |
| Expected result | total = SUM(quantity x unit_price) for every order |
| Actual result | 1004: 30.00 vs 26.97; 1007: 89.99 vs 104.99 |
| Severity | Critical |
| Priority | High |
| Evidence | The query and its result |

A good title says **what** is wrong **where**, with the key numbers. "Totals broken!!!" says nothing.

## Severity is not priority

| | Severity | Priority |
|---|---|---|
| Question | How bad is the effect? | How soon must it be fixed? |
| Decided by | Usually the tester | Usually the product owner, with QA input |
| Scale here | Critical, Major, Minor, Trivial | High, Medium, Low |

They often differ. A typo in the shop's **name** on the home page is *Minor* severity (nothing breaks)
but *High* priority (every visitor sees it). A crash in a report used once a year can be *Major* severity
but *Low* priority.

## Your task
Answer the questions. Your answers produce the **Bug reports** section of the final report.`,
  hints: [
    'An actionable title names the feature, the wrong behaviour and the key data, without opinions.',
    'Severity measures the damage; priority measures the urgency for the business.',
    'Reproducible means: someone else can follow your steps and see the same actual result.',
  ],
  questions: [
    {
      q: 'Which is the best **title** for BUG-3?',
      options: [
        'Totals broken!!!',
        'Order total does not match its lines: order 1007 stored $89.99, lines sum to $104.99',
        'Bug in database',
        'Developer forgot to add the ducks again',
      ],
      answer: 1,
      why: 'It names the feature, the problem and the exact numbers. A developer knows where to look before even opening the report.',
    },
    {
      q: 'The shop name on the home page reads "QA Swg Shop". Nothing else is affected. Severity and priority?',
      options: [
        'Critical severity, Low priority',
        'Minor severity, High priority',
        'Minor severity, Low priority',
        'Critical severity, High priority',
      ],
      answer: 1,
      why: 'Nothing breaks, so severity is Minor. But every visitor sees the brand misspelled, so the business wants it fixed now: High priority.',
      hint: 'Rate the damage and the urgency separately.',
    },
    {
      q: 'Which details make BUG-3 **reproducible**? Select all that apply.',
      options: [
        'The exact SQL query you ran',
        'The affected order ids (1004 and 1007)',
        'Expected and actual values for each order',
        'Your opinion of the developer who wrote the checkout',
      ],
      answer: [0, 1, 2],
      why: 'With the query, the ids and the numbers, anyone can reproduce and verify the fix. Opinions about people do not belong in a bug report.',
    },
    {
      q: 'Customers are charged amounts that differ from their order lines (BUG-3). What **severity** fits?',
      options: ['Trivial', 'Minor', 'Major', 'Critical'],
      answer: 3,
      why: 'Wrong charges hurt customers financially and the business legally. Money bugs with no workaround are Critical.',
    },
  ],
}));
reportBug.artifact = {
  section: 'Bug reports',
  md: `**Model bug report: BUG-3**

| Field | Value |
|---|---|
| Title | Order total does not match its lines: order 1004 charged $30.00 (lines $26.97), order 1007 charged $89.99 (lines $104.99) |
| Environment | ShopEasy test build, PostgreSQL test database |
| Steps | 1. Connect to the database. 2. Run the totals query (TC-13). |
| Expected | For every order, total = SUM(quantity x unit_price), and the payment amount equals that total |
| Actual | 1004: 30.00 vs 26.97 (customer overcharged $3.03). 1007: 89.99 vs 104.99 (2 Rubber Ducks never charged) |
| Severity | Critical |
| Priority | High |
| Evidence | Query and result attached to TC-13 |

**All bugs found**

| Bug | Title | Severity | Priority |
|---|---|---|---|
| BUG-1 | Checkout accepts an order when the cart is empty | Major | Medium |
| BUG-2 | Order lines stored with quantity 0 and 11 | Major | High |
| BUG-3 | Order totals do not match their lines | Critical | High |
| BUG-4 | Reviews for missing products and a rating of 6 | Minor | Low |`,
};

const reportSummary = step('report', quiz({
  id: 'test-summary', title: 'Test Summary and Go/No-Go', difficulty: 'easy',
  blurb: 'Sum up the results against the exit criteria and recommend go or no-go.',
  instructions: `# Test Summary and Go/No-Go

The last deliverable of a test cycle is the **test summary report**. Managers read it in two minutes to
decide whether to release, so it must be short, factual and end with a clear **recommendation**.

## What goes in a summary

| Part | ShopEasy |
|---|---|
| What was tested | Cart, login, checkout (UI), orders and reviews (data) |
| Metrics | 14 test cases, 14 executed, 10 passed, 4 failed |
| Bugs | 4 open: 1 Critical, 2 Major, 1 Minor |
| Exit criteria | Compare each criterion from the plan with reality |
| Risks | What could still go wrong if we release now |
| Recommendation | Go, no-go, or go with conditions |

**Pass rate** = passed / executed x 100. Example: 10 / 14 x 100 = 71%.

## Go or no-go?
You compare the results with the **exit criteria you agreed in the plan** (that is why you wrote them
first). If a criterion is not met, the recommendation is **no-go** or **go with conditions**, and you say
exactly what must happen to turn it into a go: which bugs to fix and which tests to run again.

## Your task
Answer the questions. Your answers produce the **Summary** of the final report. That completes the
ShopEasy project and your first full QA cycle!`,
  hints: [
    'Pass rate uses executed test cases as the base.',
    'Look at the exit criteria in your plan: how many Critical bugs may be open?',
    'After a fix, you retest the failed case and run regression tests around it.',
  ],
  questions: [
    {
      q: '14 test cases were executed and 10 passed. What is the **pass rate** (rounded)?',
      options: ['10%', '29%', '71%', '100%'],
      answer: 2,
      why: '10 / 14 x 100 = 71.4%, so 71%. The 4 failures (29%) are the ones linked to bugs.',
    },
    {
      q: 'Exit criteria say "0 open Critical bugs". BUG-3 (Critical) is open. All UI tests pass. Your recommendation?',
      options: [
        'Go: the UI works perfectly',
        'No-go: an exit criterion is not met; release once BUG-3 and BUG-2 are fixed, the affected orders corrected and TC-08 and TC-13 pass again',
        'Go, and fix BUG-3 next month',
        'No recommendation: that is the manager\'s job',
      ],
      answer: 1,
      why: 'A Critical money bug is open, so the agreed criteria say no-go. A useful recommendation also says what turns it into a go.',
    },
    {
      q: 'Which belong in the test summary report? Select all that apply.',
      options: [
        'Test metrics (executed, passed, failed)',
        'Open bugs with their severity',
        'The recommendation with its conditions',
        'The full source code of every Playwright test',
      ],
      answer: [0, 1, 2],
      why: 'The summary is for decision makers. Code lives in the repository and is linked, not pasted.',
    },
    {
      q: 'The developers fix BUG-3. What do you run before changing your recommendation?',
      options: [
        'Nothing, the developer said it is fixed',
        'Only TC-13',
        'TC-13 again (retest) plus the automated cart and checkout suites (regression), because the fix touched order totals',
        'Every test of every project in the company',
      ],
      answer: 2,
      why: 'Retesting confirms the fix; regression testing confirms the fix did not break anything nearby. Your Playwright suites make the regression part take seconds.',
    },
  ],
}));
reportSummary.artifact = {
  section: 'Summary',
  md: `**Scope tested:** cart, login and checkout in the UI (automated with Playwright, plus exploratory testing), stored orders (PostgreSQL) and reviews (MongoDB).

| Metric | Value |
|---|---|
| Test cases designed | 14 |
| Executed | 14 (100%) |
| Passed | 10 (71%) |
| Failed | 4 (29%) |
| Bugs open | 4: 1 Critical, 2 Major, 1 Minor |

**Exit criteria**

| Criterion | Target | Actual | Met? |
|---|---|---|---|
| High-priority test cases executed | 100% | 100% | Yes |
| Open Critical bugs | 0 | 1 (BUG-3) | No |
| Open Major bugs with High priority | 0 | 1 (BUG-2) | No |
| Data rule checks pass | All | 3 of 3 failed | No |

**What works:** every automated UI test passes: the cart calculates correctly, login refuses wrong, empty and wrongly cased credentials, checkout validates its form and shows an order number, and the INC-0412 double-click bug has not come back (TC-06).

**Main risk:** stored data does not match what the UI shows. Customers have been charged wrong amounts (BUG-3) and quantities outside the allowed range were stored (BUG-2).

**Recommendation: NO-GO.** Release when BUG-3 and BUG-2 are fixed, orders 1004, 1006, 1007 and 1009 are corrected with the finance team, TC-08 and TC-13 pass on retest, and the Playwright suites pass as regression. BUG-1 should be fixed in the same release; BUG-4 can follow in the next one.`,
};

module.exports = {
  id: 'web-shop',
  type: 'project',
  kindLabel: 'Web UI',
  level: 'Beginner',
  title: 'ShopEasy',
  logo: 'icon:shopping-bag',
  color: '#604FCD',
  langs: ['quiz', 'javascript', 'typescript', 'python', 'sql', 'mongodb'],
  blurb: 'Your first real QA project: plan, design, automate and report on a web shop release, from risks to go/no-go.',
  about: `You just joined the ShopEasy team as their QA engineer, and a release is coming: the shop gets a
**cart, login and checkout**. You will run the complete QA workflow on it, exactly like on a real job:

1. **Plan**: read the real project documents (BRD, stories, wireframes, API contract, data dictionary, an incident report), agree on scope, score the risks and set entry and exit criteria.
2. **Design**: turn the stories into 14 test cases with boundary values, equivalence partitions and negative cases.
3. **Execute**: automate the UI tests with **Playwright** (JavaScript, TypeScript or Python), explore the checkout by hand,
   and hunt for data defects with **SQL** (PostgreSQL) and **MongoDB** queries.
4. **Report**: write an actionable bug report and a test summary with a go or no-go recommendation.

Each step starts with a short lesson, then you do the work. The project page fills in as you go: the test plan,
the test-case board, the bug list and the final report. No experience needed: every step tells you exactly what to do.`,
  product: {
    name: 'ShopEasy',
    tagline: 'A small online shop for developer merch, now with cart, login and checkout.',
    platform: 'Web (desktop and mobile browsers)',
    description: `ShopEasy is the e-commerce platform behind **QA Swag Shop**, an online store that sells merch for people
who break software on purpose: rubber ducks, mugs, stickers, keyboards.

Shoppers browse and search the catalog, filter it by category, put products in a cart, sign in and check out
with their name, email and address. Every order is stored in a **PostgreSQL** database (customers, orders, order
lines, payments). Product reviews, saved carts and activity events are stored in **MongoDB**.

**This release** adds the cart, the login and the checkout. The catalog already existed. Your job is to decide
whether this release is good enough to go live.`,
    features: [
      'Product list with 6 products, live search and a category filter',
      'Cart with quantity, cart badge, total and "Clear cart"',
      'Login with username and password (demo account qa_student / forge123)',
      'Checkout form (name, email, address) with validation and an order number such as QA-48213',
      'REST API: GET /api/products, GET /api/products/:id, POST /api/login, POST /api/orders',
      'Orders, order lines and payments stored in PostgreSQL; reviews, carts and events in MongoDB',
    ],
    userStories: [
      {
        as: 'shopper', want: 'to search the catalog and filter it by category', so: 'I quickly find what I am looking for',
        acceptance: [
          'Search is not case-sensitive ("duck" finds "Rubber Duck")',
          'Products that do not match are hidden',
          '"No products match your search." is shown when nothing matches',
          'Choosing a category shows exactly the products of that category',
        ],
      },
      {
        as: 'shopper', want: 'to add products to a cart and see the total', so: 'I know what I will pay',
        acceptance: [
          'The total equals the sum of price x quantity of every line',
          'The cart badge shows the number of units in the cart',
          '"Clear cart" removes every line and the total becomes $0.00',
          'An order line holds from 1 to 10 units of a product',
        ],
      },
      {
        as: 'returning customer', want: 'to sign in with my username and password', so: 'the shop knows who I am',
        acceptance: [
          'Valid credentials show "Welcome back, <username>!"',
          'A wrong password or unknown username shows "Invalid username or password."',
          'The username is case-sensitive',
          'Empty fields show "Username and password are required."',
        ],
      },
      {
        as: 'shopper', want: 'to place my order with my name, email and address', so: 'I receive my products',
        acceptance: [
          'All fields are required ("Please fill in all fields.")',
          'The email must be valid ("Please enter a valid email address.")',
          'An order needs at least one product in the cart',
          'After ordering, an order number like QA-48213 is shown and the cart is emptied',
        ],
      },
      {
        as: 'shop owner', want: 'orders and reviews to be stored correctly', so: 'billing, shipping and product ratings are right',
        acceptance: [
          'Each order total equals the sum of quantity x unit price of its lines',
          'Every review refers to a product that exists',
          'Ratings are whole numbers from 1 to 5',
        ],
      },
    ],
  },
  docs,
  data: { tables: ['customers', 'products', 'orders', 'order_items', 'payments'], collections: ['reviews', 'carts', 'events'] },
  concepts: [
    { id: 'plan', title: 'Test planning', blurb: 'Understand the product, define scope, score risks, set entry and exit criteria.' },
    { id: 'design', title: 'Test design', blurb: 'Boundary values, partitions and negative cases become 14 test cases.' },
    { id: 'execute', title: 'Test execution', blurb: 'Playwright UI tests, exploratory testing, SQL and MongoDB data checks.' },
    { id: 'report', title: 'Reporting', blurb: 'An actionable bug report and a go or no-go summary.' },
  ],
  exercises: [
    planRead, planProduct, planRisks, planCriteria,
    designCart, designLogin,
    runLogin, runCart, runQuantity, runTotals, runReviews,
    reportBug, reportSummary,
  ],
};
