'use strict';
const { pwToTs } = require('../shared');

const SHOP = `## The app under test: QA Swag Shop
A small web shop runs locally inside QA Forge (open it from *Playground → Demo Shop*).

| Page | Path | Useful locators |
|---|---|---|
| Home / products | \`/\` | \`getByTestId('search')\`, \`getByTestId('product-card')\`, \`getByRole('button', { name: 'Add Rubber Duck to cart' })\`, \`getByTestId('cart-count')\`, \`getByTestId('cart-total')\`, \`getByTestId('no-results')\` |
| Login | \`/login.html\` | \`getByLabel('Username')\`, \`getByLabel('Password')\`, \`getByRole('button', { name: 'Sign in' })\`, \`getByRole('alert')\`, \`getByTestId('welcome')\` |
| Checkout | \`/checkout.html\` | \`getByLabel('Full name')\`, \`getByLabel('Email')\`, \`getByLabel('Address')\`, \`getByRole('button', { name: 'Place order' })\`, \`getByTestId('order-confirmation')\` |
| API | \`/api/products\`, \`POST /api/login\` | JSON REST endpoints |

Demo account: **qa_student / forge123**. \`page.goto('/')\` is relative to the shop's base URL.

## How you are graded
Your tests run against the **real shop** (they must pass) and then against **broken versions** of the shop
(they must fail). A test that passes on a broken shop would let that bug reach production!`;

const PY_NOTE = `\n\n> **Python:** uses the pytest-playwright style: \`def test_x(page: Page):\` with \`expect(...).to_have_text()\`.
> Requires the Python Playwright package (Settings → Environment → *Install Python Playwright*).`;

function pw(o) {
  return {
    kind: 'playwright',
    ...o,
    instructions: `${o.instructions}\n\n${SHOP}${PY_NOTE}`,
    starter: { javascript: o.starter.javascript, typescript: o.starter.typescript || pwToTs(o.starter.javascript), python: o.starter.python },
    solution: { javascript: o.solution.javascript, typescript: o.solution.typescript || pwToTs(o.solution.javascript), python: o.solution.python },
  };
}

module.exports = {
  id: 'playwright',
  title: 'Playwright Automation',
  logo: 'playwright',
  color: '#2EAD33',
  langs: ['javascript', 'typescript', 'python'],
  blurb: 'Automate a real web shop: locators, assertions, auto-waiting, API tests and Page Objects.',
  about: `[Playwright](https://playwright.dev) is the fastest-growing UI automation framework. It drives real browsers
(Chromium, Edge, Chrome, Firefox, WebKit), waits automatically for elements, and also tests APIs.

QA Forge runs your tests in **Microsoft Edge** (already on every Windows PC) against a local demo shop.
Pick **JavaScript, TypeScript or Python** with the language switcher. The syntax is the real Playwright syntax,
so everything you learn here works in a professional project.

Tip: enable **Show browser while testing** in Settings to watch your test click through the shop.`,
  concepts: [
    { id: 'basics', title: 'First test', blurb: 'goto, title, headings.' },
    { id: 'locators', title: 'Locators', blurb: 'getByRole, getByLabel, getByTestId.' },
    { id: 'assertions', title: 'Web-first assertions', blurb: 'toHaveText, toHaveCount, auto-waiting.' },
    { id: 'api', title: 'API testing', blurb: 'request fixture, status codes, JSON.' },
    { id: 'pom', title: 'Page Object Model', blurb: 'Reusable page classes.' },
  ],
  exercises: [
    pw({
      id: 'first-test', title: 'Your First UI Test', difficulty: 'easy', concept: 'basics',
      blurb: 'Open the shop and check the title and heading.',
      instructions: `# Your First UI Test

Write a test that opens the home page and checks that:
1. the **page title** is exactly \`QA Swag Shop\`
2. the **main heading** (\`h1\`) says \`QA Swag Shop\`

\`\`\`js
await page.goto('/');
await expect(page).toHaveTitle('...');
await expect(page.getByRole('heading', { level: 1 })).toHaveText('...');
\`\`\`

Note the \`await\` before every \`expect\` on a page or locator: these assertions **retry** until they pass
or time out (5 s). That's Playwright's *auto-waiting*, which keeps tests stable.`,
      hints: ["`await expect(page).toHaveTitle('QA Swag Shop');`"],
      variants: ['title-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('home page has the right title', async ({ page }) => {
  await page.goto('/');
  // TODO: assert the page title is "QA Swag Shop"
  // TODO: assert the main heading (h1) says "QA Swag Shop"
});
`,
        python: `from playwright.sync_api import Page, expect


def test_home_page_has_the_right_title(page: Page):
    page.goto("/")
    # TODO: assert the page title is "QA Swag Shop"
    # TODO: assert the main heading (h1) says "QA Swag Shop"
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('home page has the right title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('QA Swag Shop');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('QA Swag Shop');
});
`,
        python: `from playwright.sync_api import Page, expect


def test_home_page_has_the_right_title(page: Page):
    page.goto("/")
    expect(page).to_have_title("QA Swag Shop")
    expect(page.get_by_role("heading", level=1)).to_have_text("QA Swag Shop")
`,
      },
    }),
    pw({
      id: 'login-flow', title: 'Login: Happy & Sad Path', difficulty: 'easy', concept: 'locators',
      blurb: 'Fill a form with accessible locators.',
      instructions: `# Login: Happy & Sad Path

Testers always check the **happy path** (it works with valid input) *and* the **sad path**
(it fails gracefully with invalid input). Write two tests on \`/login.html\`:

1. **Valid login**: \`qa_student\` / \`forge123\` → the welcome box says \`Welcome back, qa_student!\`
2. **Wrong password** → an alert says \`Invalid username or password.\` and no welcome message appears

Prefer *user-facing* locators:
\`\`\`js
await page.getByLabel('Username').fill('qa_student');
await page.getByRole('button', { name: 'Sign in' }).click();
\`\`\`
They work like a real user does and survive CSS/HTML refactors.`,
      hints: ["`await expect(page.getByRole('alert')).toHaveText('Invalid username or password.');`", "`await expect(page.getByTestId('welcome')).toBeHidden();`"],
      variants: ['login-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('valid login shows a welcome message', async ({ page }) => {
  await page.goto('/login.html');
  // TODO
});

test('wrong password shows an error', async ({ page }) => {
  await page.goto('/login.html');
  // TODO
});
`,
        python: `from playwright.sync_api import Page, expect


def test_valid_login_shows_a_welcome_message(page: Page):
    page.goto("/login.html")
    # TODO


def test_wrong_password_shows_an_error(page: Page):
    page.goto("/login.html")
    # TODO
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('valid login shows a welcome message', async ({ page }) => {
  await page.goto('/login.html');
  await page.getByLabel('Username').fill('qa_student');
  await page.getByLabel('Password').fill('forge123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByTestId('welcome')).toHaveText('Welcome back, qa_student!');
});

test('wrong password shows an error', async ({ page }) => {
  await page.goto('/login.html');
  await page.getByLabel('Username').fill('qa_student');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Invalid username or password.');
  await expect(page.getByTestId('welcome')).toBeHidden();
});
`,
        python: `from playwright.sync_api import Page, expect


def test_valid_login_shows_a_welcome_message(page: Page):
    page.goto("/login.html")
    page.get_by_label("Username").fill("qa_student")
    page.get_by_label("Password").fill("forge123")
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_test_id("welcome")).to_have_text("Welcome back, qa_student!")


def test_wrong_password_shows_an_error(page: Page):
    page.goto("/login.html")
    page.get_by_label("Username").fill("qa_student")
    page.get_by_label("Password").fill("wrong-password")
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_role("alert")).to_have_text("Invalid username or password.")
    expect(page.get_by_test_id("welcome")).to_be_hidden()
`,
      },
    }),
    pw({
      id: 'search-locators', title: 'Search Results', difficulty: 'medium', concept: 'assertions',
      blurb: 'Count elements with toHaveCount.',
      instructions: `# Search Results

The search box should be **case-insensitive**. Write tests that:
1. type \`duck\` (lowercase) and expect exactly **1** product card containing \`Rubber Duck\`
2. type \`unicorn\` and expect the *"No products match"* message to be visible

Products load a moment after the page opens. Don't add \`waitForTimeout\`!
\`toHaveCount\` keeps retrying until the count matches.`,
      hints: ["`await expect(page.getByTestId('product-card')).toHaveCount(1);`", "`await expect(page.getByTestId('no-results')).toBeVisible();`"],
      variants: ['search-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('search is case-insensitive', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('search').fill('duck');
  // TODO: expect exactly one product card containing "Rubber Duck"
});
`,
        python: `from playwright.sync_api import Page, expect


def test_search_is_case_insensitive(page: Page):
    page.goto("/")
    page.get_by_test_id("search").fill("duck")
    # TODO: expect exactly one product card containing "Rubber Duck"
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('search is case-insensitive', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('search').fill('duck');
  await expect(page.getByTestId('product-card')).toHaveCount(1);
  await expect(page.getByTestId('product-card')).toContainText('Rubber Duck');
});

test('search without matches shows a message', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('search').fill('unicorn');
  await expect(page.getByTestId('no-results')).toBeVisible();
});
`,
        python: `from playwright.sync_api import Page, expect


def test_search_is_case_insensitive(page: Page):
    page.goto("/")
    page.get_by_test_id("search").fill("duck")
    expect(page.get_by_test_id("product-card")).to_have_count(1)
    expect(page.get_by_test_id("product-card")).to_contain_text("Rubber Duck")


def test_search_without_matches_shows_a_message(page: Page):
    page.goto("/")
    page.get_by_test_id("search").fill("unicorn")
    expect(page.get_by_test_id("no-results")).to_be_visible()
`,
      },
    }),
    pw({
      id: 'cart-total', title: 'Cart Math', difficulty: 'medium', concept: 'assertions',
      blurb: 'Click buttons and verify a calculated total.',
      instructions: `# Cart Math

Add **2 × Rubber Duck** ($7.50) and **1 × Sticker Pack** ($3.25) to the cart, then verify:
- the cart badge shows \`3\`
- the total reads \`Total: $18.25\`

Calculation bugs are among the most expensive bugs in e-commerce. Always assert the exact amount.`,
      hints: ["`page.getByRole('button', { name: 'Add Rubber Duck to cart' })`", "`await expect(page.getByTestId('cart-total')).toHaveText('Total: $18.25');`"],
      variants: ['cart-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('cart total respects quantity', async ({ page }) => {
  await page.goto('/');
  // TODO: add 2 x Rubber Duck and 1 x Sticker Pack, then check count and total
});
`,
        python: `from playwright.sync_api import Page, expect


def test_cart_total_respects_quantity(page: Page):
    page.goto("/")
    # TODO: add 2 x Rubber Duck and 1 x Sticker Pack, then check count and total
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('cart total respects quantity', async ({ page }) => {
  await page.goto('/');
  const addDuck = page.getByRole('button', { name: 'Add Rubber Duck to cart' });
  await addDuck.click();
  await addDuck.click();
  await page.getByRole('button', { name: 'Add Sticker Pack to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('3');
  await expect(page.getByTestId('cart-total')).toHaveText('Total: $18.25');
});
`,
        python: `from playwright.sync_api import Page, expect


def test_cart_total_respects_quantity(page: Page):
    page.goto("/")
    add_duck = page.get_by_role("button", name="Add Rubber Duck to cart")
    add_duck.click()
    add_duck.click()
    page.get_by_role("button", name="Add Sticker Pack to cart").click()
    expect(page.get_by_test_id("cart-count")).to_have_text("3")
    expect(page.get_by_test_id("cart-total")).to_have_text("Total: $18.25")
`,
      },
    }),
    pw({
      id: 'checkout-wait', title: 'Checkout & Waiting', difficulty: 'medium', concept: 'assertions',
      blurb: 'Slow UI, regex assertions and validation errors.',
      instructions: `# Checkout & Waiting

On \`/checkout.html\`:
1. Fill **Full name**, **Email** and **Address**, click **Place order**. The confirmation appears after
   about a second and contains an order number like \`QA-48213\`. Assert it with a **regular expression**:
   \`/order number is QA-\\d{5}/\` (in Python: \`re.compile(r"order number is QA-\\d{5}")\`).
2. Click **Place order** with an **empty form** and expect the alert \`Please fill in all fields.\`

Never use fixed sleeps (\`waitForTimeout\`). Web-first assertions wait just as long as needed.`,
      hints: ["`await expect(page.getByTestId('order-confirmation')).toHaveText(/order number is QA-\\d{5}/);`"],
      variants: ['checkout-bug', 'validation-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('placing an order shows an order number', async ({ page }) => {
  await page.goto('/checkout.html');
  // TODO
});

test('empty form shows a validation error', async ({ page }) => {
  await page.goto('/checkout.html');
  // TODO
});
`,
        python: `import re
from playwright.sync_api import Page, expect


def test_placing_an_order_shows_an_order_number(page: Page):
    page.goto("/checkout.html")
    # TODO


def test_empty_form_shows_a_validation_error(page: Page):
    page.goto("/checkout.html")
    # TODO
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('placing an order shows an order number', async ({ page }) => {
  await page.goto('/checkout.html');
  await page.getByLabel('Full name').fill('Ada Lovelace');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByLabel('Address').fill('1 Test Street');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByTestId('order-confirmation')).toHaveText(/order number is QA-\\d{5}/);
});

test('empty form shows a validation error', async ({ page }) => {
  await page.goto('/checkout.html');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('alert')).toHaveText('Please fill in all fields.');
});
`,
        python: `import re
from playwright.sync_api import Page, expect


def test_placing_an_order_shows_an_order_number(page: Page):
    page.goto("/checkout.html")
    page.get_by_label("Full name").fill("Ada Lovelace")
    page.get_by_label("Email").fill("ada@example.com")
    page.get_by_label("Address").fill("1 Test Street")
    page.get_by_role("button", name="Place order").click()
    expect(page.get_by_test_id("order-confirmation")).to_have_text(re.compile(r"order number is QA-\\d{5}"))


def test_empty_form_shows_a_validation_error(page: Page):
    page.goto("/checkout.html")
    page.get_by_role("button", name="Place order").click()
    expect(page.get_by_role("alert")).to_have_text("Please fill in all fields.")
`,
      },
    }),
    pw({
      id: 'api-testing', title: 'API Testing', difficulty: 'medium', concept: 'api',
      blurb: 'Test REST endpoints without a browser.',
      instructions: `# API Testing

Playwright can call APIs directly, which is much faster than going through the UI.

Write tests that verify:
1. \`GET /api/products\` returns status **200**, exactly **6** products, and every product has a **price > 0**
2. \`POST /api/login\` with a **wrong password** returns status **401**

JavaScript / TypeScript use the \`request\` fixture:
\`\`\`js
test('...', async ({ request }) => {
  const response = await request.get('/api/products');
  expect(response.status()).toBe(200);
  const products = await response.json();
});
\`\`\`
Python uses the \`api_request_context\` fixture: \`response.status\`, \`response.json()\`.
Send JSON with \`request.post(url, { data: {...} })\` (JS) or \`post(url, data={...})\` (Python).`,
      hints: ['Loop over the products: `for (const p of products) expect(p.price).toBeGreaterThan(0);`'],
      variants: ['api-bug', 'login-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('products API returns 6 valid products', async ({ request }) => {
  const response = await request.get('/api/products');
  // TODO: check the status, the number of products and every price
});

test('login API rejects a wrong password', async ({ request }) => {
  // TODO: POST /api/login with { username: 'qa_student', password: 'nope' } and expect 401
});
`,
        python: `from playwright.sync_api import APIRequestContext


def test_products_api_returns_6_valid_products(api_request_context: APIRequestContext):
    response = api_request_context.get("/api/products")
    # TODO: check the status, the number of products and every price


def test_login_api_rejects_a_wrong_password(api_request_context: APIRequestContext):
    # TODO: POST /api/login with {"username": "qa_student", "password": "nope"} and expect 401
    pass
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('products API returns 6 valid products', async ({ request }) => {
  const response = await request.get('/api/products');
  expect(response.status()).toBe(200);
  const products = await response.json();
  expect(products).toHaveLength(6);
  for (const product of products) {
    expect(product.price).toBeGreaterThan(0);
  }
});

test('login API rejects a wrong password', async ({ request }) => {
  const response = await request.post('/api/login', { data: { username: 'qa_student', password: 'nope' } });
  expect(response.status()).toBe(401);
});
`,
        python: `from playwright.sync_api import APIRequestContext


def test_products_api_returns_6_valid_products(api_request_context: APIRequestContext):
    response = api_request_context.get("/api/products")
    assert response.status == 200
    products = response.json()
    assert len(products) == 6
    for product in products:
        assert product["price"] > 0


def test_login_api_rejects_a_wrong_password(api_request_context: APIRequestContext):
    response = api_request_context.post("/api/login", data={"username": "qa_student", "password": "nope"})
    assert response.status == 401
`,
      },
    }),
    pw({
      id: 'page-object-model', title: 'Page Object Model', difficulty: 'hard', concept: 'pom',
      blurb: 'Refactor selectors into a reusable LoginPage class.',
      instructions: `# Page Object Model

Real suites have hundreds of tests. If every test repeats \`getByLabel('Username')\`, one UI change breaks
hundreds of tests. The **Page Object Model** puts a page's locators and actions in one class.

Complete the \`LoginPage\` class in the starter:
- \`goto()\` opens \`/login.html\`
- \`login(username, password)\` fills the form and clicks *Sign in*

Then use it in two tests: a valid login (welcome contains \`qa_student\`) and a wrong password (error is visible).`,
      hints: ['Store locators in the constructor: `this.username = page.getByLabel("Username")`.'],
      variants: ['login-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

class LoginPage {
  constructor(page) {
    this.page = page;
    this.username = page.getByLabel('Username');
    this.password = page.getByLabel('Password');
    this.submit = page.getByRole('button', { name: 'Sign in' });
    this.error = page.getByRole('alert');
    this.welcome = page.getByTestId('welcome');
  }

  async goto() {
    // TODO
  }

  async login(username, password) {
    // TODO
  }
}

test('valid user can log in', async ({ page }) => {
  const loginPage = new LoginPage(page);
  // TODO
});

test('wrong password is rejected', async ({ page }) => {
  const loginPage = new LoginPage(page);
  // TODO
});
`,
        typescript: `import { test, expect, type Page, type Locator } from '@playwright/test';

class LoginPage {
  readonly username: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;
  readonly welcome: Locator;

  constructor(readonly page: Page) {
    this.username = page.getByLabel('Username');
    this.password = page.getByLabel('Password');
    this.submit = page.getByRole('button', { name: 'Sign in' });
    this.error = page.getByRole('alert');
    this.welcome = page.getByTestId('welcome');
  }

  async goto(): Promise<void> {
    // TODO
  }

  async login(username: string, password: string): Promise<void> {
    // TODO
  }
}

test('valid user can log in', async ({ page }) => {
  const loginPage = new LoginPage(page);
  // TODO
});

test('wrong password is rejected', async ({ page }) => {
  const loginPage = new LoginPage(page);
  // TODO
});
`,
        python: `from playwright.sync_api import Page, expect


class LoginPage:
    def __init__(self, page: Page):
        self.page = page
        self.username = page.get_by_label("Username")
        self.password = page.get_by_label("Password")
        self.submit = page.get_by_role("button", name="Sign in")
        self.error = page.get_by_role("alert")
        self.welcome = page.get_by_test_id("welcome")

    def goto(self):
        pass  # TODO

    def login(self, username, password):
        pass  # TODO


def test_valid_user_can_log_in(page: Page):
    login_page = LoginPage(page)
    # TODO


def test_wrong_password_is_rejected(page: Page):
    login_page = LoginPage(page)
    # TODO
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

class LoginPage {
  constructor(page) {
    this.page = page;
    this.username = page.getByLabel('Username');
    this.password = page.getByLabel('Password');
    this.submit = page.getByRole('button', { name: 'Sign in' });
    this.error = page.getByRole('alert');
    this.welcome = page.getByTestId('welcome');
  }

  async goto() {
    await this.page.goto('/login.html');
  }

  async login(username, password) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }
}

test('valid user can log in', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login('qa_student', 'forge123');
  await expect(loginPage.welcome).toContainText('qa_student');
});

test('wrong password is rejected', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login('qa_student', 'bad-password');
  await expect(loginPage.error).toBeVisible();
  await expect(loginPage.welcome).toBeHidden();
});
`,
        typescript: `import { test, expect, type Page, type Locator } from '@playwright/test';

class LoginPage {
  readonly username: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;
  readonly welcome: Locator;

  constructor(readonly page: Page) {
    this.username = page.getByLabel('Username');
    this.password = page.getByLabel('Password');
    this.submit = page.getByRole('button', { name: 'Sign in' });
    this.error = page.getByRole('alert');
    this.welcome = page.getByTestId('welcome');
  }

  async goto(): Promise<void> {
    await this.page.goto('/login.html');
  }

  async login(username: string, password: string): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }
}

test('valid user can log in', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login('qa_student', 'forge123');
  await expect(loginPage.welcome).toContainText('qa_student');
});

test('wrong password is rejected', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login('qa_student', 'bad-password');
  await expect(loginPage.error).toBeVisible();
  await expect(loginPage.welcome).toBeHidden();
});
`,
        python: `from playwright.sync_api import Page, expect


class LoginPage:
    def __init__(self, page: Page):
        self.page = page
        self.username = page.get_by_label("Username")
        self.password = page.get_by_label("Password")
        self.submit = page.get_by_role("button", name="Sign in")
        self.error = page.get_by_role("alert")
        self.welcome = page.get_by_test_id("welcome")

    def goto(self):
        self.page.goto("/login.html")

    def login(self, username, password):
        self.username.fill(username)
        self.password.fill(password)
        self.submit.click()


def test_valid_user_can_log_in(page: Page):
    login_page = LoginPage(page)
    login_page.goto()
    login_page.login("qa_student", "forge123")
    expect(login_page.welcome).to_contain_text("qa_student")


def test_wrong_password_is_rejected(page: Page):
    login_page = LoginPage(page)
    login_page.goto()
    login_page.login("qa_student", "bad-password")
    expect(login_page.error).to_be_visible()
    expect(login_page.welcome).to_be_hidden()
`,
      },
    }),
  ],
};
