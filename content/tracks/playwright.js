'use strict';
const { pwToTs } = require('../shared');

const SHOP = `## The app under test: QA Swag Shop
A small web shop runs locally inside QA Forge (open it from *Playground → Demo Shop*).

| Page | Path | Useful locators |
|---|---|---|
| Menu (every page) | | \`getByRole('link', { name: 'Login' })\`, \`getByRole('link', { name: 'Shop' })\`, \`getByTestId('cart-count')\` (cart badge) |
| Home / products | \`/\` | \`getByRole('heading', { name: 'QA Swag Shop' })\`, \`getByTestId('tagline')\`, \`getByTestId('search')\`, \`getByLabel('Category')\`, \`getByTestId('product-card')\`, \`getByTestId('product-name')\`, \`getByRole('button', { name: 'Add Rubber Duck to cart' })\`, \`getByTestId('no-results')\` |
| Cart (home page, right side) | \`/\` | \`getByTestId('cart-item')\`, \`getByTestId('cart-total')\`, \`getByRole('button', { name: 'Clear cart' })\`, \`getByRole('link', { name: 'Checkout' })\` |
| Login | \`/login.html\` | \`getByLabel('Username')\`, \`getByLabel('Password')\`, \`getByRole('button', { name: 'Sign in' })\`, \`getByRole('alert')\`, \`getByTestId('welcome')\` |
| Checkout | \`/checkout.html\` | \`getByLabel('Full name')\`, \`getByLabel('Email')\`, \`getByLabel('Address')\`, \`getByRole('button', { name: 'Place order' })\`, \`getByRole('alert')\`, \`getByTestId('order-confirmation')\`, \`getByTestId('cart-item')\`, \`getByTestId('cart-total')\` |
| API | \`GET /api/products\`, \`GET /api/products/:id\`, \`POST /api/login\`, \`POST /api/orders\` | JSON REST endpoints |

Products: Rubber Duck $7.50, Bug Spray $4.99, Works On My Machine Mug $12.00, Sticker Pack $3.25,
Mechanical Keyboard $89.99, Test Plan Notebook $9.95.
Demo account: **qa_student / forge123**. \`page.goto('/')\` is relative to the shop's base URL.

## How you are graded
Your tests run against the **real shop** (they must pass) and then against **broken versions** of the shop
(they must fail). A test that passes on a broken shop would let that bug reach production!`;

const PY_NOTE = `\n\n> **Python:** uses the pytest-playwright style: \`def test_x(page: Page):\` with \`expect(...).to_have_text()\`.
> Locators and assertions have the same names in snake_case: \`getByRole\` → \`get_by_role\`, \`getByTestId\` → \`get_by_test_id\`,
> \`toHaveText\` → \`to_have_text\`, and options become keyword arguments: \`get_by_role("button", name="Sign in")\`.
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

The track goes step by step: **Beginner** exercises teach one idea each (open a page, find an element, click,
type, check). **Intermediate** exercises test whole features (login, search, cart, checkout) including the
"sad paths". **Advanced** exercises cover Page Objects, API tests, API + UI combinations, edge cases and
data-driven tests.

Tip: enable **Show browser while testing** in Settings to watch your test click through the shop.`,
  concepts: [
    { id: 'basics', title: 'First test', blurb: 'goto, expect and the page title.' },
    { id: 'locators', title: 'Locators', blurb: 'getByRole, getByText, getByTestId, getByLabel.' },
    { id: 'navigation', title: 'Clicks & navigation', blurb: 'Click a link and check where you land.' },
    { id: 'forms', title: 'Filling fields', blurb: 'fill() text into inputs.' },
    { id: 'assertions', title: 'Web-first assertions', blurb: 'toHaveText, toBeVisible, auto-waiting.' },
    { id: 'negative', title: 'Happy & sad paths', blurb: 'Prove that wrong input is rejected.' },
    { id: 'lists', title: 'Lists & counts', blurb: 'toHaveCount, selectOption and lists of texts.' },
    { id: 'waiting', title: 'Waiting correctly', blurb: 'Slow UI without fixed sleeps.' },
    { id: 'pom', title: 'Page Object Model', blurb: 'Reusable page classes.' },
    { id: 'api', title: 'API testing', blurb: 'request fixture, status codes, JSON.' },
    { id: 'api-ui', title: 'API + UI', blurb: 'Use API data to verify what the UI shows.' },
    { id: 'edge-cases', title: 'Edge cases', blurb: 'Boundaries, odd input and side effects.' },
    { id: 'data-driven', title: 'Data-driven tests', blurb: 'One test body, many rows of data.' },
  ],
  exercises: [
    // ------------------------------------------------------------------ Beginner
    pw({
      id: 'first-test', title: 'Your First UI Test', difficulty: 'easy', concept: 'basics',
      blurb: 'Open the shop and check the page title: one line of code.',
      instructions: `# Your First UI Test

Welcome! You are about to write your very first automated browser test. When you click **Run**,
Playwright opens Microsoft Edge, visits the shop and checks something for you, faster than any human.

Every UI test follows the same three steps:
1. **Open a page**: \`page.goto('/')\` opens the shop's home page. *(Already written for you.)*
2. **Do something** on the page: click, type... *(Nothing to do in this first exercise.)*
3. **Check the result** with \`expect(...)\`. *(This is your job.)*

## Your task
Check that the browser tab's **title** is exactly \`QA Swag Shop\`.
(The title is the text you see on the browser tab, not the big heading on the page.)

Replace the \`TODO\` comment in the starter with this **one line**:

JavaScript / TypeScript:
\`\`\`js
await expect(page).toHaveTitle('QA Swag Shop');
\`\`\`
Python:
\`\`\`python
expect(page).to_have_title("QA Swag Shop")
\`\`\`

Then click **Run**. QA Forge first runs your test on the real shop, where it must **pass**. Then it runs it
on a broken shop whose title has a typo, where it must **fail**. A test that fails on a broken app is a test
that catches bugs.

## What does \`await\` mean? (JavaScript / TypeScript)
The browser needs a moment to do things. \`await\` means "wait until this step is finished before going on".
Put it in front of every Playwright action and every \`expect\` on a page. (Python does this for you, so there
is no \`await\` there.)`,
      hints: [
        'The title is the text on the browser tab. `expect(page)` checks the whole page, and the check for the title is called `toHaveTitle` (Python: `to_have_title`).',
        'Write the line inside the test, below the `page.goto` line, where the TODO comment is. Do not forget `await` in JavaScript / TypeScript.',
        "JavaScript / TypeScript: `await expect(page).toHaveTitle('QA Swag Shop');` Python: `expect(page).to_have_title(\"QA Swag Shop\")`",
      ],
      variants: ['title-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('home page has the right title', async ({ page }) => {
  // Step 1: open the home page of the shop (done for you)
  await page.goto('/');

  // Step 3: TODO - check that the page title is "QA Swag Shop".
  // Type your line here, just below this comment:

});
`,
        python: `from playwright.sync_api import Page, expect


def test_home_page_has_the_right_title(page: Page):
    # Step 1: open the home page of the shop (done for you)
    page.goto("/")

    # Step 3: TODO - check that the page title is "QA Swag Shop".
    # Type your line here, just below this comment (keep the 4 spaces in front):
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('home page has the right title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('QA Swag Shop');
});
`,
        python: `from playwright.sync_api import Page, expect


def test_home_page_has_the_right_title(page: Page):
    page.goto("/")
    expect(page).to_have_title("QA Swag Shop")
`,
      },
    }),
    pw({
      id: 'find-elements', title: 'Find Things on the Page', difficulty: 'easy', concept: 'locators',
      blurb: 'Locate the heading and the tagline with getByRole and getByText.',
      instructions: `# Find Things on the Page

To check something on a page, Playwright first has to **find** it. The instruction that tells Playwright how
to find an element is called a **locator**. The best locators describe an element the way a user sees it:

| Locator | Finds | Example |
|---|---|---|
| \`getByRole(role, { name })\` | an element by what it *is* (heading, button, link...) and its name | \`page.getByRole('heading', { name: 'QA Swag Shop' })\` |
| \`getByText(text)\` | an element that shows this text | \`page.getByText('Merch for people who break things on purpose.')\` |

Then \`toBeVisible()\` checks that the element is really shown on the screen.

## Your task
On the home page (\`/\`), check that:
1. the **heading** \`QA Swag Shop\` is visible (use \`getByRole\`)
2. the **tagline** \`Merch for people who break things on purpose.\` is visible (use \`getByText\`)

The pattern is always \`await expect(LOCATOR).toBeVisible();\` (Python: \`expect(LOCATOR).to_be_visible()\`).

Python spells the options as keyword arguments: \`page.get_by_role("heading", name="QA Swag Shop")\`.`,
      hints: [
        'Put a locator inside `expect(...)`, then call `.toBeVisible()` on it (Python: `.to_be_visible()`).',
        "The heading line: `await expect(page.getByRole('heading', { name: 'QA Swag Shop' })).toBeVisible();` (Python: `expect(page.get_by_role(\"heading\", name=\"QA Swag Shop\")).to_be_visible()`)",
        "The tagline line: `await expect(page.getByText('Merch for people who break things on purpose.')).toBeVisible();` (Python: `expect(page.get_by_text(\"Merch for people who break things on purpose.\")).to_be_visible()`)",
      ],
      variants: ['title-bug', 'tagline-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('home page shows the heading and the tagline', async ({ page }) => {
  await page.goto('/');

  // TODO 1: check that the heading "QA Swag Shop" is visible.
  //   Locator to use: page.getByRole('heading', { name: 'QA Swag Shop' })
  //   Pattern:        await expect(LOCATOR).toBeVisible();


  // TODO 2: check that the text "Merch for people who break things on purpose." is visible.
  //   Locator to use: page.getByText('...')

});
`,
        python: `from playwright.sync_api import Page, expect


def test_home_page_shows_the_heading_and_the_tagline(page: Page):
    page.goto("/")

    # TODO 1: check that the heading "QA Swag Shop" is visible.
    #   Locator to use: page.get_by_role("heading", name="QA Swag Shop")
    #   Pattern:        expect(LOCATOR).to_be_visible()


    # TODO 2: check that the text "Merch for people who break things on purpose." is visible.
    #   Locator to use: page.get_by_text("...")
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('home page shows the heading and the tagline', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'QA Swag Shop' })).toBeVisible();
  await expect(page.getByText('Merch for people who break things on purpose.')).toBeVisible();
});
`,
        python: `from playwright.sync_api import Page, expect


def test_home_page_shows_the_heading_and_the_tagline(page: Page):
    page.goto("/")
    expect(page.get_by_role("heading", name="QA Swag Shop")).to_be_visible()
    expect(page.get_by_text("Merch for people who break things on purpose.")).to_be_visible()
`,
      },
    }),
    pw({
      id: 'click-a-link', title: 'Click a Link', difficulty: 'easy', concept: 'navigation',
      blurb: 'Click the Login link in the menu and check where you land.',
      instructions: `# Click a Link

Now your test will **do** something: click a link, like a user would.

1. Find the link with a locator: \`page.getByRole('link', { name: 'Login' })\`
2. Click it: add \`.click()\` at the end (with \`await\` in front in JavaScript / TypeScript)
3. Check that you arrived on the right page

## Your task
Start on the home page (\`/\`), click **Login** in the top menu, then check that:
1. the page **URL** is now \`/login.html\`: \`await expect(page).toHaveURL('/login.html');\`
2. the heading **Sign in** is visible (you know how to do this from the previous exercise)

Python:
\`\`\`python
page.get_by_role("link", name="Login").click()
expect(page).to_have_url("/login.html")
\`\`\`

Why check *both*? The URL proves the browser went to the right address; the heading proves the right page
actually appeared. Testers like evidence from more than one angle.`,
      hints: [
        "Clicking is two parts joined with a dot: the locator, then `.click()`. JavaScript: `await page.getByRole('link', { name: 'Login' }).click();`",
        "Check the URL with `await expect(page).toHaveURL('/login.html');` (Python: `expect(page).to_have_url(\"/login.html\")`).",
        "Last line: `await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();` (Python: `expect(page.get_by_role(\"heading\", name=\"Sign in\")).to_be_visible()`)",
      ],
      variants: ['nav-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('the Login link opens the login page', async ({ page }) => {
  await page.goto('/');

  // TODO 1: click the "Login" link in the menu.
  //   Locator to use: page.getByRole('link', { name: 'Login' })
  //   Then add .click() at the end, with await in front.


  // TODO 2: check that the URL is now "/login.html".
  //   Use: await expect(page).toHaveURL(...);


  // TODO 3: check that the heading "Sign in" is visible.

});
`,
        python: `from playwright.sync_api import Page, expect


def test_the_login_link_opens_the_login_page(page: Page):
    page.goto("/")

    # TODO 1: click the "Login" link in the menu.
    #   Locator to use: page.get_by_role("link", name="Login")
    #   Then add .click() at the end.


    # TODO 2: check that the URL is now "/login.html".
    #   Use: expect(page).to_have_url(...)


    # TODO 3: check that the heading "Sign in" is visible.
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('the Login link opens the login page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Login' }).click();
  await expect(page).toHaveURL('/login.html');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});
`,
        python: `from playwright.sync_api import Page, expect


def test_the_login_link_opens_the_login_page(page: Page):
    page.goto("/")
    page.get_by_role("link", name="Login").click()
    expect(page).to_have_url("/login.html")
    expect(page.get_by_role("heading", name="Sign in")).to_be_visible()
`,
      },
    }),
    pw({
      id: 'type-in-search', title: 'Type Into the Search Box', difficulty: 'easy', concept: 'forms',
      blurb: 'Fill a text field and check that the right product appears.',
      instructions: `# Type Into the Search Box

Users type into fields all the time, so your tests must too. \`fill(text)\` clicks into a field and types the
text for you (it replaces anything that was there).

The search box has no visible label, but the developers gave it a **test id**: an attribute
\`data-testid="search"\` added especially for tests. Find it with \`getByTestId\`:
\`\`\`js
await page.getByTestId('search').fill('keyboard');
\`\`\`
Python: \`page.get_by_test_id("search").fill("keyboard")\`

## Your task
On the home page:
1. type \`keyboard\` (all **lowercase**) into the search box
2. check that the product \`Mechanical Keyboard\` is visible (use \`getByText\`)

Why lowercase? Real users don't care about capital letters. A search that only finds "Keyboard" with a capital
K is a bug, and your test will catch it.`,
      hints: [
        "First line: `await page.getByTestId('search').fill('keyboard');` (Python: `page.get_by_test_id(\"search\").fill(\"keyboard\")`)",
        'Then check visibility like in "Find Things on the Page": `expect(LOCATOR).toBeVisible()` with a `getByText` locator.',
        "Second line: `await expect(page.getByText('Mechanical Keyboard')).toBeVisible();` (Python: `expect(page.get_by_text(\"Mechanical Keyboard\")).to_be_visible()`)",
      ],
      variants: ['search-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('searching in lowercase finds the keyboard', async ({ page }) => {
  await page.goto('/');

  // TODO 1: type "keyboard" into the search box.
  //   Locator to use: page.getByTestId('search')
  //   Then add .fill('keyboard') at the end, with await in front.


  // TODO 2: check that the text "Mechanical Keyboard" is visible.

});
`,
        python: `from playwright.sync_api import Page, expect


def test_searching_in_lowercase_finds_the_keyboard(page: Page):
    page.goto("/")

    # TODO 1: type "keyboard" into the search box.
    #   Locator to use: page.get_by_test_id("search")
    #   Then add .fill("keyboard") at the end.


    # TODO 2: check that the text "Mechanical Keyboard" is visible.
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('searching in lowercase finds the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('search').fill('keyboard');
  await expect(page.getByText('Mechanical Keyboard')).toBeVisible();
});
`,
        python: `from playwright.sync_api import Page, expect


def test_searching_in_lowercase_finds_the_keyboard(page: Page):
    page.goto("/")
    page.get_by_test_id("search").fill("keyboard")
    expect(page.get_by_text("Mechanical Keyboard")).to_be_visible()
`,
      },
    }),
    pw({
      id: 'add-to-cart', title: 'Click a Button, Check the Badge', difficulty: 'easy', concept: 'assertions',
      blurb: 'Click "Add to cart" and let Playwright wait for the badge to update.',
      instructions: `# Click a Button, Check the Badge

The products on the home page load **a little after** the page opens, just like on real sites. Beginners often
add "wait 2 seconds" to their tests. **Don't!** Playwright waits for you:
- \`click()\` waits until the button exists and can be clicked
- \`expect(...)\` assertions **retry** for up to 5 seconds until they pass

These are called **web-first assertions**, and they make tests fast *and* stable.

## Your task
On the home page:
1. click the button **Add Rubber Duck to cart**: \`page.getByRole('button', { name: 'Add Rubber Duck to cart' })\`
2. check that the cart badge in the menu shows \`1\`:
   \`\`\`js
   await expect(page.getByTestId('cart-count')).toHaveText('1');
   \`\`\`
   Python: \`expect(page.get_by_test_id("cart-count")).to_have_text("1")\`

Every product button *shows* the words "Add to cart", so how can a locator tell them apart? Each button has an
**accessible name** for screen readers ("Add Rubber Duck to cart"), and \`getByRole\` uses that name.
Good for accessibility, good for testing.`,
      hints: [
        'Click first, then check. The click line ends with `.click()`, the check uses `toHaveText` (Python: `to_have_text`).',
        "The click: `await page.getByRole('button', { name: 'Add Rubber Duck to cart' }).click();` (Python: `page.get_by_role(\"button\", name=\"Add Rubber Duck to cart\").click()`)",
        "The check: `await expect(page.getByTestId('cart-count')).toHaveText('1');` (Python: `expect(page.get_by_test_id(\"cart-count\")).to_have_text(\"1\")`)",
      ],
      variants: ['badge-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('adding a product updates the cart badge', async ({ page }) => {
  await page.goto('/');

  // TODO 1: click the button "Add Rubber Duck to cart".
  //   Locator to use: page.getByRole('button', { name: 'Add Rubber Duck to cart' })
  //   No waiting needed: click() waits for the button by itself.


  // TODO 2: check that the cart badge (test id "cart-count") has the text "1".
  //   Use: await expect(LOCATOR).toHaveText('1');

});
`,
        python: `from playwright.sync_api import Page, expect


def test_adding_a_product_updates_the_cart_badge(page: Page):
    page.goto("/")

    # TODO 1: click the button "Add Rubber Duck to cart".
    #   Locator to use: page.get_by_role("button", name="Add Rubber Duck to cart")
    #   No waiting needed: click() waits for the button by itself.


    # TODO 2: check that the cart badge (test id "cart-count") has the text "1".
    #   Use: expect(LOCATOR).to_have_text("1")
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('adding a product updates the cart badge', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Rubber Duck to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('1');
});
`,
        python: `from playwright.sync_api import Page, expect


def test_adding_a_product_updates_the_cart_badge(page: Page):
    page.goto("/")
    page.get_by_role("button", name="Add Rubber Duck to cart").click()
    expect(page.get_by_test_id("cart-count")).to_have_text("1")
`,
      },
    }),

    // ------------------------------------------------------------------ Intermediate
    pw({
      id: 'login-flow', title: 'Login: Happy & Sad Path', difficulty: 'medium', concept: 'negative',
      blurb: 'Test a valid login and a rejected one with form locators.',
      instructions: `# Login: Happy & Sad Path

You can now open pages, fill fields, click and check. Time to test a whole feature.

Testers always check the **happy path** (it works with valid input) *and* the **sad path**
(it fails gracefully with invalid input). The sad path is where most security bugs hide!
Write two tests on \`/login.html\`:

1. **Valid login**: \`qa_student\` / \`forge123\` → the welcome box (\`getByTestId('welcome')\`) says exactly
   \`Welcome back, qa_student!\`
2. **Wrong password** → an alert says \`Invalid username or password.\` **and** no welcome message appears

Form fields have visible labels, so use \`getByLabel\`, the most natural locator for inputs:
\`\`\`js
await page.getByLabel('Username').fill('qa_student');
await page.getByRole('button', { name: 'Sign in' }).click();
\`\`\`
\`toBeHidden()\` checks that something is *not* shown. Assert the exact welcome text: a welcome
that greets the wrong person is a bug too.`,
      hints: [
        "Fill both fields with `getByLabel('Username')` and `getByLabel('Password')`, then click the *Sign in* button.",
        "Happy path check: `await expect(page.getByTestId('welcome')).toHaveText('Welcome back, qa_student!');`",
        "Sad path checks: `await expect(page.getByRole('alert')).toHaveText('Invalid username or password.');` and `await expect(page.getByTestId('welcome')).toBeHidden();`",
      ],
      variants: ['login-bug', 'welcome-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('valid login shows a welcome message', async ({ page }) => {
  await page.goto('/login.html');
  // TODO: fill Username and Password, click "Sign in", check the exact welcome text
});

test('wrong password shows an error', async ({ page }) => {
  await page.goto('/login.html');
  // TODO: log in with a wrong password, check the alert text and that no welcome appears
});
`,
        python: `from playwright.sync_api import Page, expect


def test_valid_login_shows_a_welcome_message(page: Page):
    page.goto("/login.html")
    # TODO: fill Username and Password, click "Sign in", check the exact welcome text


def test_wrong_password_shows_an_error(page: Page):
    page.goto("/login.html")
    # TODO: log in with a wrong password, check the alert text and that no welcome appears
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
      id: 'search-locators', title: 'Search Results', difficulty: 'medium', concept: 'lists',
      blurb: 'Count search results with toHaveCount and test the empty state.',
      instructions: `# Search Results

In *Type Into the Search Box* you checked that the right product is **visible**. But a search that shows
**every** product would pass that test too! To really test a filter, **count** what it shows.

\`toHaveCount(n)\` checks how many elements a locator matches, and keeps retrying until the count is right:
\`\`\`js
await expect(page.getByTestId('product-card')).toHaveCount(1);
\`\`\`

Write two tests:
1. type \`duck\` (lowercase) → exactly **1** product card, and it contains \`Rubber Duck\`
2. type \`unicorn\` → **0** product cards, and the *"No products match"* message (\`getByTestId('no-results')\`) is visible

Products load a moment after the page opens. Don't add \`waitForTimeout\`: \`toHaveCount\` waits just long enough.`,
      hints: [
        'Use `toContainText` (Python: `to_contain_text`) to check part of a card\'s text.',
        "`await expect(page.getByTestId('product-card')).toHaveCount(1);` and for no matches `toHaveCount(0)`.",
        "Empty state: `await expect(page.getByTestId('no-results')).toBeVisible();`",
      ],
      variants: ['search-bug', 'filter-bug', 'empty-state-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('search is case-insensitive', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('search').fill('duck');
  // TODO: expect exactly one product card, containing "Rubber Duck"
});

test('search without matches shows a message', async ({ page }) => {
  await page.goto('/');
  // TODO: search for "unicorn", expect zero cards and the no-results message
});
`,
        python: `from playwright.sync_api import Page, expect


def test_search_is_case_insensitive(page: Page):
    page.goto("/")
    page.get_by_test_id("search").fill("duck")
    # TODO: expect exactly one product card, containing "Rubber Duck"


def test_search_without_matches_shows_a_message(page: Page):
    page.goto("/")
    # TODO: search for "unicorn", expect zero cards and the no-results message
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
  await expect(page.getByTestId('product-card')).toHaveCount(0);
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
    expect(page.get_by_test_id("product-card")).to_have_count(0)
    expect(page.get_by_test_id("no-results")).to_be_visible()
`,
      },
    }),
    pw({
      id: 'category-filter', title: 'Filter by Category', difficulty: 'medium', concept: 'lists',
      blurb: 'Pick from a dropdown and assert a whole list of product names.',
      instructions: `# Filter by Category

The home page has a **Category** dropdown (a \`<select>\`). Choose an option with \`selectOption\`:
\`\`\`js
await page.getByLabel('Category').selectOption('office');
\`\`\`
Python: \`page.get_by_label("Category").select_option("office")\`

Counting is good; checking the **exact list** is even better. Pass an **array** to \`toHaveText\` to check
every matching element, in order:
\`\`\`js
await expect(page.getByTestId('product-name')).toHaveText(['First', 'Second']);
\`\`\`

Write two tests:
1. choose \`office\` → the product names are exactly
   \`Works On My Machine Mug\`, \`Sticker Pack\`, \`Test Plan Notebook\` (in this order)
2. choose \`hardware\` → exactly **1** card, named \`Mechanical Keyboard\`; then choose the option labelled
   **All** (\`selectOption({ label: 'All' })\`, Python: \`select_option(label="All")\`) → all **6** cards are back`,
      hints: [
        'The names of the visible products are `page.getByTestId(\'product-name\')`.',
        "`await expect(page.getByTestId('product-name')).toHaveText(['Works On My Machine Mug', 'Sticker Pack', 'Test Plan Notebook']);` (Python: a list `[...]`)",
        "Hardware: `toHaveCount(1)` on `getByTestId('product-card')` plus `toHaveText('Mechanical Keyboard')` on the product name; after choosing All, `toHaveCount(6)`.",
      ],
      variants: ['category-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('office category lists the office products', async ({ page }) => {
  await page.goto('/');
  // TODO: select "office" in the Category dropdown and check the exact list of product names
});

test('hardware category shows only the keyboard', async ({ page }) => {
  await page.goto('/');
  // TODO: select "hardware", check one card named "Mechanical Keyboard", then select All and expect 6 cards
});
`,
        python: `from playwright.sync_api import Page, expect


def test_office_category_lists_the_office_products(page: Page):
    page.goto("/")
    # TODO: select "office" in the Category dropdown and check the exact list of product names


def test_hardware_category_shows_only_the_keyboard(page: Page):
    page.goto("/")
    # TODO: select "hardware", check one card named "Mechanical Keyboard", then select All and expect 6 cards
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('office category lists the office products', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Category').selectOption('office');
  await expect(page.getByTestId('product-name')).toHaveText(['Works On My Machine Mug', 'Sticker Pack', 'Test Plan Notebook']);
});

test('hardware category shows only the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Category').selectOption('hardware');
  await expect(page.getByTestId('product-card')).toHaveCount(1);
  await expect(page.getByTestId('product-name')).toHaveText('Mechanical Keyboard');
  await page.getByLabel('Category').selectOption({ label: 'All' });
  await expect(page.getByTestId('product-card')).toHaveCount(6);
});
`,
        python: `from playwright.sync_api import Page, expect


def test_office_category_lists_the_office_products(page: Page):
    page.goto("/")
    page.get_by_label("Category").select_option("office")
    expect(page.get_by_test_id("product-name")).to_have_text(["Works On My Machine Mug", "Sticker Pack", "Test Plan Notebook"])


def test_hardware_category_shows_only_the_keyboard(page: Page):
    page.goto("/")
    page.get_by_label("Category").select_option("hardware")
    expect(page.get_by_test_id("product-card")).to_have_count(1)
    expect(page.get_by_test_id("product-name")).to_have_text("Mechanical Keyboard")
    page.get_by_label("Category").select_option(label="All")
    expect(page.get_by_test_id("product-card")).to_have_count(6)
`,
      },
    }),
    pw({
      id: 'cart-total', title: 'Cart Math', difficulty: 'medium', concept: 'assertions',
      blurb: 'Add products, verify a calculated total, then clear the cart.',
      instructions: `# Cart Math

Calculation bugs are among the most expensive bugs in e-commerce. Always assert the **exact** amount.

Write two tests on the home page:
1. Add **2 × Rubber Duck** ($7.50) and **1 × Sticker Pack** ($3.25). Verify:
   - the cart badge shows \`3\`
   - the cart lists **2** lines (\`getByTestId('cart-item')\`)
   - the total reads \`Total: $18.25\`
2. Add **one Rubber Duck and one Sticker Pack**, click **Clear cart**, and verify the badge shows \`0\`,
   the total reads \`Total: $0.00\` and the text \`Your cart is empty\` is visible.

Tip: store a locator in a variable and click it twice: \`const addDuck = page.getByRole(...)\`.`,
      hints: [
        "`page.getByRole('button', { name: 'Add Rubber Duck to cart' })` and `page.getByRole('button', { name: 'Clear cart' })`",
        "`await expect(page.getByTestId('cart-item')).toHaveCount(2);`",
        "`await expect(page.getByTestId('cart-total')).toHaveText('Total: $18.25');` and after clearing `toHaveText('Total: $0.00')`.",
      ],
      variants: ['cart-bug', 'clear-cart-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('cart total respects quantity', async ({ page }) => {
  await page.goto('/');
  // TODO: add 2 x Rubber Duck and 1 x Sticker Pack, then check badge, cart lines and total
});

test('clear cart empties everything', async ({ page }) => {
  await page.goto('/');
  // TODO: add two different products, click "Clear cart", check badge, total and empty message
});
`,
        python: `from playwright.sync_api import Page, expect


def test_cart_total_respects_quantity(page: Page):
    page.goto("/")
    # TODO: add 2 x Rubber Duck and 1 x Sticker Pack, then check badge, cart lines and total


def test_clear_cart_empties_everything(page: Page):
    page.goto("/")
    # TODO: add two different products, click "Clear cart", check badge, total and empty message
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
  await expect(page.getByTestId('cart-item')).toHaveCount(2);
  await expect(page.getByTestId('cart-total')).toHaveText('Total: $18.25');
});

test('clear cart empties everything', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Rubber Duck to cart' }).click();
  await page.getByRole('button', { name: 'Add Sticker Pack to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('2');
  await page.getByRole('button', { name: 'Clear cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('0');
  await expect(page.getByTestId('cart-total')).toHaveText('Total: $0.00');
  await expect(page.getByText('Your cart is empty')).toBeVisible();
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
    expect(page.get_by_test_id("cart-item")).to_have_count(2)
    expect(page.get_by_test_id("cart-total")).to_have_text("Total: $18.25")


def test_clear_cart_empties_everything(page: Page):
    page.goto("/")
    page.get_by_role("button", name="Add Rubber Duck to cart").click()
    page.get_by_role("button", name="Add Sticker Pack to cart").click()
    expect(page.get_by_test_id("cart-count")).to_have_text("2")
    page.get_by_role("button", name="Clear cart").click()
    expect(page.get_by_test_id("cart-count")).to_have_text("0")
    expect(page.get_by_test_id("cart-total")).to_have_text("Total: $0.00")
    expect(page.get_by_text("Your cart is empty")).to_be_visible()
`,
      },
    }),
    pw({
      id: 'checkout-wait', title: 'Checkout & Waiting', difficulty: 'medium', concept: 'waiting',
      blurb: 'A slow confirmation, regex assertions and a validation error.',
      instructions: `# Checkout & Waiting

On \`/checkout.html\`:
1. Fill **Full name**, **Email** and **Address**, click **Place order**. The confirmation appears after
   about a second and contains a random order number like \`QA-48213\`. You can't know the exact number, so
   assert it with a **regular expression**:
   \`/order number is QA-\\d{5}/\` (in Python: \`re.compile(r"order number is QA-\\d{5}")\`).
2. Click **Place order** with an **empty form** and expect the alert \`Please fill in all fields.\`
   (a negative test: the shop must refuse bad input).

Never use fixed sleeps (\`waitForTimeout\`). A 2-second sleep is too slow when the app is fast and too short
when the app is slow. Web-first assertions wait exactly as long as needed (up to 5 s).`,
      hints: [
        'Fill the three fields with `getByLabel`, then click `getByRole(\'button\', { name: \'Place order\' })`.',
        "`await expect(page.getByTestId('order-confirmation')).toHaveText(/order number is QA-\\d{5}/);`",
        "Empty form: just click *Place order*, then `await expect(page.getByRole('alert')).toHaveText('Please fill in all fields.');`",
      ],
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

    // ------------------------------------------------------------------ Advanced
    pw({
      id: 'page-object-model', title: 'Page Object Model', difficulty: 'hard', concept: 'pom',
      blurb: 'Refactor selectors into a reusable LoginPage class.',
      instructions: `# Page Object Model

Real suites have hundreds of tests. If every test repeats \`getByLabel('Username')\`, one UI change breaks
hundreds of tests. The **Page Object Model** puts a page's locators and actions in one class, so a change
is fixed in one place and tests read like a story: \`loginPage.login('qa_student', 'forge123')\`.

Complete the \`LoginPage\` class in the starter:
- \`goto()\` opens \`/login.html\`
- \`login(username, password)\` fills the form and clicks *Sign in*

Then use it in two tests: a valid login (the welcome contains \`qa_student\`) and a wrong password
(the error is visible and no welcome appears). Tests should only talk to the page object, never to raw locators.`,
      hints: [
        'Inside the class, use the stored locators: `await this.username.fill(username);` (Python: `self.username.fill(username)`).',
        '`goto()` is one line: `await this.page.goto(\'/login.html\');`',
        "A test: `await loginPage.goto(); await loginPage.login('qa_student', 'forge123'); await expect(loginPage.welcome).toContainText('qa_student');`",
      ],
      variants: ['login-bug', 'welcome-bug'],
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
    pw({
      id: 'api-testing', title: 'API Testing', difficulty: 'hard', concept: 'api',
      blurb: 'Test REST endpoints directly, without a browser.',
      instructions: `# API Testing

The shop's pages get their data from a REST API. Playwright can call that API directly, which is much faster
than going through the UI and pinpoints *where* a bug lives.

Write three tests:
1. \`GET /api/products\` returns status **200**, exactly **6** products, and every product has a **price > 0**
2. \`GET /api/products/1\` returns status **200** and the product named \`Rubber Duck\`;
   \`GET /api/products/999\` returns status **404**
3. \`POST /api/login\` with a **wrong password** returns status **401**

JavaScript / TypeScript use the \`request\` fixture:
\`\`\`js
test('...', async ({ request }) => {
  const response = await request.get('/api/products');
  expect(response.status()).toBe(200);
  const products = await response.json();
});
\`\`\`
Python uses the \`api_request_context\` fixture: \`response.status\`, \`response.json()\`, plain \`assert\`.
Send JSON with \`request.post(url, { data: {...} })\` (JS) or \`post(url, data={...})\` (Python).

Note: these are *plain* assertions (\`toBe\`, \`assert\`), not web-first ones: the response is already complete,
so there is nothing to wait for.`,
      hints: [
        'Loop over the products: `for (const p of products) expect(p.price).toBeGreaterThan(0);` (Python: `for p in products: assert p["price"] > 0`).',
        "`const duck = await (await request.get('/api/products/1')).json(); expect(duck.name).toBe('Rubber Duck');`",
        "`const response = await request.post('/api/login', { data: { username: 'qa_student', password: 'nope' } }); expect(response.status()).toBe(401);`",
      ],
      variants: ['api-bug', 'api-product-bug', 'login-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('products API returns 6 valid products', async ({ request }) => {
  const response = await request.get('/api/products');
  // TODO: check the status, the number of products and every price
});

test('single product API finds the right product', async ({ request }) => {
  // TODO: GET /api/products/1 (expect Rubber Duck) and /api/products/999 (expect 404)
});

test('login API rejects a wrong password', async ({ request }) => {
  // TODO: POST /api/login with { username: 'qa_student', password: 'nope' } and expect 401
});
`,
        python: `from playwright.sync_api import APIRequestContext


def test_products_api_returns_6_valid_products(api_request_context: APIRequestContext):
    response = api_request_context.get("/api/products")
    # TODO: check the status, the number of products and every price


def test_single_product_api_finds_the_right_product(api_request_context: APIRequestContext):
    # TODO: GET /api/products/1 (expect Rubber Duck) and /api/products/999 (expect 404)
    pass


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

test('single product API finds the right product', async ({ request }) => {
  const response = await request.get('/api/products/1');
  expect(response.status()).toBe(200);
  const duck = await response.json();
  expect(duck.name).toBe('Rubber Duck');
  expect(duck.price).toBe(7.5);
  const missing = await request.get('/api/products/999');
  expect(missing.status()).toBe(404);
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


def test_single_product_api_finds_the_right_product(api_request_context: APIRequestContext):
    response = api_request_context.get("/api/products/1")
    assert response.status == 200
    duck = response.json()
    assert duck["name"] == "Rubber Duck"
    assert duck["price"] == 7.5
    missing = api_request_context.get("/api/products/999")
    assert missing.status == 404


def test_login_api_rejects_a_wrong_password(api_request_context: APIRequestContext):
    response = api_request_context.post("/api/login", data={"username": "qa_student", "password": "nope"})
    assert response.status == 401
`,
      },
    }),
    pw({
      id: 'api-and-ui', title: 'API + UI: One Source of Truth', difficulty: 'hard', concept: 'api-ui',
      blurb: 'Load the product list from the API and check the UI shows exactly that.',
      instructions: `# API + UI: One Source of Truth

Hard-coding six product names and prices in a UI test is brittle: every catalogue change breaks it.
Professional suites often **get the expected data from the API** and then check that the UI displays it.

In one test:
1. call \`GET /api/products\` (status **200**) and sanity-check the data: every price must be **> 0**
2. open the home page and check there is **one product card per API product**
3. for **every** product, find its card and check it shows the price formatted like \`$7.50\`

Useful pieces:
- In JS/TS ask for both fixtures: \`async ({ page, request }) => ...\`. In Python use \`page.request.get(...)\`.
- Narrow a list of cards to one card with \`filter\`:
  \`page.getByTestId('product-card').filter({ hasText: product.name })\`
  (Python: \`.filter(has_text=product["name"])\`)
- Format a price: \`'$' + product.price.toFixed(2)\` (Python: \`"$" + format(product["price"], ".2f")\`)

Why the sanity check in step 1? If the API itself returns a wrong price, the UI will faithfully show the same
wrong price, and an "API equals UI" comparison alone would happily pass.`,
      hints: [
        "`const products = await (await request.get('/api/products')).json();` then `await page.goto('/');`",
        "`await expect(page.getByTestId('product-card')).toHaveCount(products.length);`",
        "In a `for (const product of products)` loop: `expect(product.price).toBeGreaterThan(0);` and `await expect(page.getByTestId('product-card').filter({ hasText: product.name })).toContainText('$' + product.price.toFixed(2));`",
      ],
      variants: ['price-bug', 'api-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

test('product cards match the API', async ({ page, request }) => {
  // TODO 1: GET /api/products, check the status and that every price is > 0

  await page.goto('/');
  // TODO 2: one card per product
  // TODO 3: every card shows its product's price, formatted like $7.50
});
`,
        typescript: `import { test, expect } from '@playwright/test';

type Product = { id: number; name: string; price: number };

test('product cards match the API', async ({ page, request }) => {
  // TODO 1: GET /api/products, check the status and that every price is > 0
  //   const products: Product[] = await response.json();

  await page.goto('/');
  // TODO 2: one card per product
  // TODO 3: every card shows its product's price, formatted like $7.50
});
`,
        python: `from playwright.sync_api import Page, expect


def test_product_cards_match_the_api(page: Page):
    # TODO 1: GET /api/products with page.request, check the status and that every price is > 0

    page.goto("/")
    # TODO 2: one card per product
    # TODO 3: every card shows its product's price, formatted like $7.50
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

test('product cards match the API', async ({ page, request }) => {
  const response = await request.get('/api/products');
  expect(response.status()).toBe(200);
  const products = await response.json();
  for (const product of products) {
    expect(product.price, product.name + ' has a bad price').toBeGreaterThan(0);
  }

  await page.goto('/');
  const cards = page.getByTestId('product-card');
  await expect(cards).toHaveCount(products.length);
  for (const product of products) {
    await expect(cards.filter({ hasText: product.name })).toContainText('$' + product.price.toFixed(2));
  }
});
`,
        typescript: `import { test, expect } from '@playwright/test';

type Product = { id: number; name: string; price: number };

test('product cards match the API', async ({ page, request }) => {
  const response = await request.get('/api/products');
  expect(response.status()).toBe(200);
  const products: Product[] = await response.json();
  for (const product of products) {
    expect(product.price, product.name + ' has a bad price').toBeGreaterThan(0);
  }

  await page.goto('/');
  const cards = page.getByTestId('product-card');
  await expect(cards).toHaveCount(products.length);
  for (const product of products) {
    await expect(cards.filter({ hasText: product.name })).toContainText('$' + product.price.toFixed(2));
  }
});
`,
        python: `from playwright.sync_api import Page, expect


def test_product_cards_match_the_api(page: Page):
    response = page.request.get("/api/products")
    assert response.status == 200
    products = response.json()
    for product in products:
        assert product["price"] > 0, product["name"] + " has a bad price"

    page.goto("/")
    cards = page.get_by_test_id("product-card")
    expect(cards).to_have_count(len(products))
    for product in products:
        expect(cards.filter(has_text=product["name"])).to_contain_text("$" + format(product["price"], ".2f"))
`,
      },
    }),
    pw({
      id: 'checkout-edge-cases', title: 'Checkout Edge Cases', difficulty: 'hard', concept: 'edge-cases',
      blurb: 'Hunt bugs at the boundaries with a CheckoutPage object.',
      instructions: `# Checkout Edge Cases

The happy path works and the empty form is rejected (*Checkout & Waiting*). Experienced testers now go to the
**edges**: unusual input and side effects that developers forget.

Use a \`CheckoutPage\` page object (like \`LoginPage\` before) and write three tests:
1. **Invalid email**: \`Ada Lovelace\` / \`not-an-email\` / \`1 Test Street\` → alert
   \`Please enter a valid email address.\` and **no** order confirmation
2. **Name made only of spaces**: \`"   "\` / \`ada@example.com\` / \`1 Test Street\` → alert \`Please fill in all fields.\`
   (spaces are not a name!)
3. **The cart is emptied after an order**: on the home page add a **Rubber Duck**, click the **Checkout** link,
   check the order summary lists \`Rubber Duck\` with \`Total: $7.50\`, place a valid order, wait for the
   confirmation \`Thank you, Ada Lovelace!...\`, then check the cart badge shows \`0\` and the summary shows
   \`Your cart is empty\`.

The starter already has the page object's locators; finish \`goto()\` and \`placeOrder()\`.`,
      hints: [
        '`placeOrder(name, email, address)` fills the three fields and clicks *Place order*. Write it once, use it in every test.',
        "Negative checks: `await expect(checkout.error).toHaveText('Please enter a valid email address.'); await expect(checkout.confirmation).toBeHidden();`",
        "Side effect: after `await expect(checkout.confirmation).toContainText('Thank you, Ada Lovelace!');` check `await expect(page.getByTestId('cart-count')).toHaveText('0');`",
      ],
      variants: ['email-bug', 'whitespace-bug', 'cart-kept-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

class CheckoutPage {
  constructor(page) {
    this.page = page;
    this.fullName = page.getByLabel('Full name');
    this.email = page.getByLabel('Email');
    this.address = page.getByLabel('Address');
    this.placeOrderButton = page.getByRole('button', { name: 'Place order' });
    this.error = page.getByRole('alert');
    this.confirmation = page.getByTestId('order-confirmation');
    this.items = page.getByTestId('cart-item');
    this.total = page.getByTestId('cart-total');
  }

  async goto() {
    // TODO: open /checkout.html
  }

  async placeOrder(name, email, address) {
    // TODO: fill the three fields and click "Place order"
  }
}

test('an invalid email is rejected', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  // TODO
});

test('a name made of spaces is rejected', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  // TODO
});

test('the cart is emptied after an order', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  await page.goto('/');
  // TODO: add a Rubber Duck, go to checkout, check the summary, order, check the cart is empty
});
`,
        typescript: `import { test, expect, type Page, type Locator } from '@playwright/test';

class CheckoutPage {
  readonly fullName: Locator;
  readonly email: Locator;
  readonly address: Locator;
  readonly placeOrderButton: Locator;
  readonly error: Locator;
  readonly confirmation: Locator;
  readonly items: Locator;
  readonly total: Locator;

  constructor(readonly page: Page) {
    this.fullName = page.getByLabel('Full name');
    this.email = page.getByLabel('Email');
    this.address = page.getByLabel('Address');
    this.placeOrderButton = page.getByRole('button', { name: 'Place order' });
    this.error = page.getByRole('alert');
    this.confirmation = page.getByTestId('order-confirmation');
    this.items = page.getByTestId('cart-item');
    this.total = page.getByTestId('cart-total');
  }

  async goto(): Promise<void> {
    // TODO: open /checkout.html
  }

  async placeOrder(name: string, email: string, address: string): Promise<void> {
    // TODO: fill the three fields and click "Place order"
  }
}

test('an invalid email is rejected', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  // TODO
});

test('a name made of spaces is rejected', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  // TODO
});

test('the cart is emptied after an order', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  await page.goto('/');
  // TODO: add a Rubber Duck, go to checkout, check the summary, order, check the cart is empty
});
`,
        python: `from playwright.sync_api import Page, expect


class CheckoutPage:
    def __init__(self, page: Page):
        self.page = page
        self.full_name = page.get_by_label("Full name")
        self.email = page.get_by_label("Email")
        self.address = page.get_by_label("Address")
        self.place_order_button = page.get_by_role("button", name="Place order")
        self.error = page.get_by_role("alert")
        self.confirmation = page.get_by_test_id("order-confirmation")
        self.items = page.get_by_test_id("cart-item")
        self.total = page.get_by_test_id("cart-total")

    def goto(self):
        pass  # TODO: open /checkout.html

    def place_order(self, name, email, address):
        pass  # TODO: fill the three fields and click "Place order"


def test_an_invalid_email_is_rejected(page: Page):
    checkout = CheckoutPage(page)
    # TODO


def test_a_name_made_of_spaces_is_rejected(page: Page):
    checkout = CheckoutPage(page)
    # TODO


def test_the_cart_is_emptied_after_an_order(page: Page):
    checkout = CheckoutPage(page)
    page.goto("/")
    # TODO: add a Rubber Duck, go to checkout, check the summary, order, check the cart is empty
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

class CheckoutPage {
  constructor(page) {
    this.page = page;
    this.fullName = page.getByLabel('Full name');
    this.email = page.getByLabel('Email');
    this.address = page.getByLabel('Address');
    this.placeOrderButton = page.getByRole('button', { name: 'Place order' });
    this.error = page.getByRole('alert');
    this.confirmation = page.getByTestId('order-confirmation');
    this.items = page.getByTestId('cart-item');
    this.total = page.getByTestId('cart-total');
  }

  async goto() {
    await this.page.goto('/checkout.html');
  }

  async placeOrder(name, email, address) {
    await this.fullName.fill(name);
    await this.email.fill(email);
    await this.address.fill(address);
    await this.placeOrderButton.click();
  }
}

test('an invalid email is rejected', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  await checkout.goto();
  await checkout.placeOrder('Ada Lovelace', 'not-an-email', '1 Test Street');
  await expect(checkout.error).toHaveText('Please enter a valid email address.');
  await expect(checkout.confirmation).toBeHidden();
});

test('a name made of spaces is rejected', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  await checkout.goto();
  await checkout.placeOrder('   ', 'ada@example.com', '1 Test Street');
  await expect(checkout.error).toHaveText('Please fill in all fields.');
  await expect(checkout.confirmation).toBeHidden();
});

test('the cart is emptied after an order', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Rubber Duck to cart' }).click();
  await page.getByRole('link', { name: 'Checkout' }).click();
  await expect(checkout.items).toHaveCount(1);
  await expect(checkout.items).toContainText('Rubber Duck');
  await expect(checkout.total).toHaveText('Total: $7.50');
  await checkout.placeOrder('Ada Lovelace', 'ada@example.com', '1 Test Street');
  await expect(checkout.confirmation).toContainText('Thank you, Ada Lovelace!');
  await expect(page.getByTestId('cart-count')).toHaveText('0');
  await expect(page.getByText('Your cart is empty')).toBeVisible();
});
`,
        typescript: `import { test, expect, type Page, type Locator } from '@playwright/test';

class CheckoutPage {
  readonly fullName: Locator;
  readonly email: Locator;
  readonly address: Locator;
  readonly placeOrderButton: Locator;
  readonly error: Locator;
  readonly confirmation: Locator;
  readonly items: Locator;
  readonly total: Locator;

  constructor(readonly page: Page) {
    this.fullName = page.getByLabel('Full name');
    this.email = page.getByLabel('Email');
    this.address = page.getByLabel('Address');
    this.placeOrderButton = page.getByRole('button', { name: 'Place order' });
    this.error = page.getByRole('alert');
    this.confirmation = page.getByTestId('order-confirmation');
    this.items = page.getByTestId('cart-item');
    this.total = page.getByTestId('cart-total');
  }

  async goto(): Promise<void> {
    await this.page.goto('/checkout.html');
  }

  async placeOrder(name: string, email: string, address: string): Promise<void> {
    await this.fullName.fill(name);
    await this.email.fill(email);
    await this.address.fill(address);
    await this.placeOrderButton.click();
  }
}

test('an invalid email is rejected', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  await checkout.goto();
  await checkout.placeOrder('Ada Lovelace', 'not-an-email', '1 Test Street');
  await expect(checkout.error).toHaveText('Please enter a valid email address.');
  await expect(checkout.confirmation).toBeHidden();
});

test('a name made of spaces is rejected', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  await checkout.goto();
  await checkout.placeOrder('   ', 'ada@example.com', '1 Test Street');
  await expect(checkout.error).toHaveText('Please fill in all fields.');
  await expect(checkout.confirmation).toBeHidden();
});

test('the cart is emptied after an order', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Rubber Duck to cart' }).click();
  await page.getByRole('link', { name: 'Checkout' }).click();
  await expect(checkout.items).toHaveCount(1);
  await expect(checkout.items).toContainText('Rubber Duck');
  await expect(checkout.total).toHaveText('Total: $7.50');
  await checkout.placeOrder('Ada Lovelace', 'ada@example.com', '1 Test Street');
  await expect(checkout.confirmation).toContainText('Thank you, Ada Lovelace!');
  await expect(page.getByTestId('cart-count')).toHaveText('0');
  await expect(page.getByText('Your cart is empty')).toBeVisible();
});
`,
        python: `from playwright.sync_api import Page, expect


class CheckoutPage:
    def __init__(self, page: Page):
        self.page = page
        self.full_name = page.get_by_label("Full name")
        self.email = page.get_by_label("Email")
        self.address = page.get_by_label("Address")
        self.place_order_button = page.get_by_role("button", name="Place order")
        self.error = page.get_by_role("alert")
        self.confirmation = page.get_by_test_id("order-confirmation")
        self.items = page.get_by_test_id("cart-item")
        self.total = page.get_by_test_id("cart-total")

    def goto(self):
        self.page.goto("/checkout.html")

    def place_order(self, name, email, address):
        self.full_name.fill(name)
        self.email.fill(email)
        self.address.fill(address)
        self.place_order_button.click()


def test_an_invalid_email_is_rejected(page: Page):
    checkout = CheckoutPage(page)
    checkout.goto()
    checkout.place_order("Ada Lovelace", "not-an-email", "1 Test Street")
    expect(checkout.error).to_have_text("Please enter a valid email address.")
    expect(checkout.confirmation).to_be_hidden()


def test_a_name_made_of_spaces_is_rejected(page: Page):
    checkout = CheckoutPage(page)
    checkout.goto()
    checkout.place_order("   ", "ada@example.com", "1 Test Street")
    expect(checkout.error).to_have_text("Please fill in all fields.")
    expect(checkout.confirmation).to_be_hidden()


def test_the_cart_is_emptied_after_an_order(page: Page):
    checkout = CheckoutPage(page)
    page.goto("/")
    page.get_by_role("button", name="Add Rubber Duck to cart").click()
    page.get_by_role("link", name="Checkout").click()
    expect(checkout.items).to_have_count(1)
    expect(checkout.items).to_contain_text("Rubber Duck")
    expect(checkout.total).to_have_text("Total: $7.50")
    checkout.place_order("Ada Lovelace", "ada@example.com", "1 Test Street")
    expect(checkout.confirmation).to_contain_text("Thank you, Ada Lovelace!")
    expect(page.get_by_test_id("cart-count")).to_have_text("0")
    expect(page.get_by_text("Your cart is empty")).to_be_visible()
`,
      },
    }),
    pw({
      id: 'data-driven-login', title: 'Data-Driven Login Tests', difficulty: 'hard', concept: 'data-driven',
      blurb: 'One test body, a table of inputs: cover every way a login can be rejected.',
      instructions: `# Data-Driven Login Tests

Copy-pasting the same test five times with different input is a maintenance trap. A **data-driven** test keeps
the steps in one place and reads its input and expected result from a **table**. Adding a case is then one line.

Cover all these ways a login must be **rejected** on \`/login.html\`:

| Case | Username | Password | Expected alert |
|---|---|---|---|
| empty username | *(empty)* | \`forge123\` | \`Username and password are required.\` |
| empty password | \`qa_student\` | *(empty)* | \`Username and password are required.\` |
| wrong password | \`qa_student\` | \`forge124\` | \`Invalid username or password.\` |
| unknown user | \`nobody\` | \`forge123\` | \`Invalid username or password.\` |
| username in capitals | \`QA_STUDENT\` | \`forge123\` | \`Invalid username or password.\` |

In every case the alert must show the expected text **and** no welcome message may appear.

**JavaScript / TypeScript:** loop over an array and call \`test(...)\` inside the loop. Each row becomes its own
test, with its own name, so a failure tells you exactly which case broke:
\`\`\`js
for (const c of cases) {
  test('login is rejected: ' + c.name, async ({ page }) => { /* use c.username ... */ });
}
\`\`\`
**Python:** use \`@pytest.mark.parametrize("username, password, error", CASES)\` and add those parameters to the
test function.`,
      hints: [
        'Each row needs four things: a name for the case, the username, the password and the expected alert text.',
        "Inside the test: `await page.goto('/login.html');` fill both fields with the row's values, click *Sign in*.",
        "Then `await expect(page.getByRole('alert')).toHaveText(c.error); await expect(page.getByTestId('welcome')).toBeHidden();`",
      ],
      variants: ['login-bug', 'username-case-bug', 'required-bug'],
      starter: {
        javascript: `const { test, expect } = require('@playwright/test');

const cases = [
  { name: 'empty username', username: '', password: 'forge123', error: 'Username and password are required.' },
  // TODO: add the other four rows from the table
];

for (const c of cases) {
  test('login is rejected: ' + c.name, async ({ page }) => {
    await page.goto('/login.html');
    // TODO: log in with c.username / c.password, then check the alert and that no welcome appears
  });
}
`,
        typescript: `import { test, expect } from '@playwright/test';

type LoginCase = { name: string; username: string; password: string; error: string };

const cases: LoginCase[] = [
  { name: 'empty username', username: '', password: 'forge123', error: 'Username and password are required.' },
  // TODO: add the other four rows from the table
];

for (const c of cases) {
  test('login is rejected: ' + c.name, async ({ page }) => {
    await page.goto('/login.html');
    // TODO: log in with c.username / c.password, then check the alert and that no welcome appears
  });
}
`,
        python: `import pytest
from playwright.sync_api import Page, expect

CASES = [
    ("", "forge123", "Username and password are required."),
    # TODO: add the other four rows from the table
]


@pytest.mark.parametrize("username, password, error", CASES)
def test_login_is_rejected(page: Page, username, password, error):
    page.goto("/login.html")
    # TODO: log in with username / password, then check the alert and that no welcome appears
`,
      },
      solution: {
        javascript: `const { test, expect } = require('@playwright/test');

const cases = [
  { name: 'empty username', username: '', password: 'forge123', error: 'Username and password are required.' },
  { name: 'empty password', username: 'qa_student', password: '', error: 'Username and password are required.' },
  { name: 'wrong password', username: 'qa_student', password: 'forge124', error: 'Invalid username or password.' },
  { name: 'unknown user', username: 'nobody', password: 'forge123', error: 'Invalid username or password.' },
  { name: 'username in capitals', username: 'QA_STUDENT', password: 'forge123', error: 'Invalid username or password.' },
];

for (const c of cases) {
  test('login is rejected: ' + c.name, async ({ page }) => {
    await page.goto('/login.html');
    await page.getByLabel('Username').fill(c.username);
    await page.getByLabel('Password').fill(c.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toHaveText(c.error);
    await expect(page.getByTestId('welcome')).toBeHidden();
  });
}
`,
        typescript: `import { test, expect } from '@playwright/test';

type LoginCase = { name: string; username: string; password: string; error: string };

const cases: LoginCase[] = [
  { name: 'empty username', username: '', password: 'forge123', error: 'Username and password are required.' },
  { name: 'empty password', username: 'qa_student', password: '', error: 'Username and password are required.' },
  { name: 'wrong password', username: 'qa_student', password: 'forge124', error: 'Invalid username or password.' },
  { name: 'unknown user', username: 'nobody', password: 'forge123', error: 'Invalid username or password.' },
  { name: 'username in capitals', username: 'QA_STUDENT', password: 'forge123', error: 'Invalid username or password.' },
];

for (const c of cases) {
  test('login is rejected: ' + c.name, async ({ page }) => {
    await page.goto('/login.html');
    await page.getByLabel('Username').fill(c.username);
    await page.getByLabel('Password').fill(c.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toHaveText(c.error);
    await expect(page.getByTestId('welcome')).toBeHidden();
  });
}
`,
        python: `import pytest
from playwright.sync_api import Page, expect

CASES = [
    ("", "forge123", "Username and password are required."),
    ("qa_student", "", "Username and password are required."),
    ("qa_student", "forge124", "Invalid username or password."),
    ("nobody", "forge123", "Invalid username or password."),
    ("QA_STUDENT", "forge123", "Invalid username or password."),
]


@pytest.mark.parametrize("username, password, error", CASES)
def test_login_is_rejected(page: Page, username, password, error):
    page.goto("/login.html")
    page.get_by_label("Username").fill(username)
    page.get_by_label("Password").fill(password)
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_role("alert")).to_have_text(error)
    expect(page.get_by_test_id("welcome")).to_be_hidden()
`,
      },
    }),
  ],
};
