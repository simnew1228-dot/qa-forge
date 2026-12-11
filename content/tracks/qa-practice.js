'use strict';
const { quiz } = require('../quiz');

// "QA in the Real World": the practical skills around testing that the language and
// tool tracks do not cover. Scenario quizzes plus a few hands-on exercises that come
// in both JavaScript and Python.

const QUIZ_HINTS = [
  'Read the lesson on the Instructions tab again: every question is answered there.',
  'For "select all that apply" questions, judge every option on its own.',
];

module.exports = {
  id: 'qa-practice',
  title: 'QA in the Real World',
  logo: 'icon:globe',
  color: '#0EA5E9',
  langs: ['javascript', 'python'],
  blurb: 'The everyday skills around testing: HTTP, APIs, Git, CI, test data, performance, security and accessibility.',
  about: `The other tracks teach you languages and tools. This one teaches the world your tests live in:
how the web and HTTP work, how to read a failing request, Git and CI pipelines, API and auth testing,
test data, flaky tests, performance, security, accessibility and test environments.

Most exercises are **scenario quizzes** built from situations you will meet on a real project. A few are
**hands-on code**: you implement a small QA tool in **JavaScript or Python** against ready-made tests.

**Beginner** covers how the web works, HTTP methods and status codes, JSON, REST, DevTools, Git and the command line.
**Intermediate** is everyday API and pipeline work: API test design, checking an API response, cookies and auth,
test data, CI/CD and flaky tests. **Advanced** covers performance numbers, security testing, Docker and device
testing, accessibility, and ends with a QA interview capstone.`,
  concepts: [
    { id: 'web', title: 'How the web works', blurb: 'Client and server, URLs, DNS, HTML, CSS and JavaScript.' },
    { id: 'http', title: 'HTTP & status codes', blurb: 'Methods, requests, responses and what each status code means.' },
    { id: 'rest-devtools', title: 'JSON, REST & DevTools', blurb: 'Valid JSON, REST endpoints and reading requests in the Network panel.' },
    { id: 'git-cli', title: 'Git & the command line', blurb: 'clone, branch, commit, pull requests, exit codes.' },
    { id: 'api', title: 'API testing', blurb: 'Positive, negative and contract tests, headers, tokens, idempotency.' },
    { id: 'auth', title: 'Cookies, sessions & auth', blurb: 'Session cookies, tokens, logout, access control.' },
    { id: 'test-data', title: 'Test data', blurb: 'Unique, isolated, anonymised data that each test controls.' },
    { id: 'ci', title: 'CI/CD & flaky tests', blurb: 'GitHub Actions workflows, artifacts, traces and flaky tests.' },
    { id: 'performance', title: 'Performance testing', blurb: 'Load, stress, spike and soak tests, percentiles and error rate.' },
    { id: 'security', title: 'Security testing', blurb: 'OWASP Top 10, injection, XSS, broken access control.' },
    { id: 'environments', title: 'Docker & compatibility', blurb: 'Containers for test environments, browsers, devices and mobile.' },
    { id: 'accessibility', title: 'Accessibility', blurb: 'WCAG, keyboard, screen readers, alt text and colour contrast.' },
    { id: 'career', title: 'The QA job', blurb: 'Interview questions and real on-the-job decisions.' },
  ],
  exercises: [
    // ============================================================ Beginner
    quiz({
      id: 'how-the-web-works',
      title: 'How the Web Works',
      difficulty: 'easy',
      concept: 'web',
      blurb: 'Client and server, the parts of a URL, and which layer of a page a bug lives in.',
      instructions: `# How the Web Works

Welcome to the last track! It is about the world your tests live in. We start at the very beginning:
what actually happens when you open a web page?

Two computers talk to each other:

- the **client**: your browser (or a mobile app) that *asks* for something
- the **server**: a computer somewhere on the internet that *answers*

\`\`\`text
Browser (client)  --- request:  GET /products/42 --->  Server
Browser (client)  <-- response: 200 OK + the page ---  Server
\`\`\`

Before that, **DNS** (the internet's phone book) turns the name \`shop.example.com\` into the server's IP address.

## Reading a URL
Example: \`https://shop.example.com/products/42?color=red&size=m#reviews\`

| Part | Example | Meaning |
|---|---|---|
| Scheme | \`https\` | How to talk. \`https\` is encrypted (TLS), \`http\` is not |
| Host | \`shop.example.com\` | Which server. DNS turns it into an IP address |
| Port | \`443\` | Which "door" on the server. 443 is the https default, so it is usually hidden |
| Path | \`/products/42\` | Which resource on that server |
| Query string | \`?color=red&size=m\` | Extra parameters: \`key=value\` pairs joined with \`&\` |
| Fragment | \`#reviews\` | A spot inside the page. The browser never sends it to the server |

## What the browser receives
- **HTML**: the structure and content (headings, text, buttons, forms)
- **CSS**: the looks (colours, fonts, layout, how the page adapts to small screens)
- **JavaScript**: the behaviour (what happens on a click, loading data in the background)

Everything that runs in the browser is the **frontend**. The code on the server and the database are the **backend**.

## Why testers care
When something is wrong, your first question is *where* it is wrong:

- the button has the wrong colour: probably **CSS**
- the button looks fine but does nothing when clicked: probably **JavaScript**
- the price is already wrong in the data the server sends: a **backend** bug

Pointing at the right layer makes your bug report land with the right developer.

## Your task
Answer the scenario questions. Each one is a situation from a real project.`,
      hints: QUIZ_HINTS,
      questions: [
        {
          q: 'In this URL, which part is the **query string**?',
          code: 'https://shop.example.com/search?q=shoes&page=2',
          codeLang: 'text',
          options: ['https', 'shop.example.com', '/search', 'q=shoes&page=2'],
          answer: 3,
          why: 'Everything after the `?` is the query string: `key=value` pairs joined with `&`. Here it asks for the search term "shoes" and page 2. Testers change these values on purpose (page=0, page=-1, page=abc) to find bugs.',
          hint: 'Look for the character that starts the extra parameters.',
        },
        {
          q: 'The Buy button is in the right place and has the right colour, but clicking it does nothing. The browser console shows `TypeError: cart is undefined`. Which layer most likely has the bug?',
          options: ['HTML', 'CSS', 'JavaScript', 'DNS'],
          answer: 2,
          why: 'Looks are fine (HTML and CSS did their job), but the behaviour is broken and the console shows a JavaScript error. Copy that error message into the bug report: it tells the developer exactly where to look.',
          hint: 'Which of the three browser layers is responsible for what happens on a click?',
        },
        {
          q: "A product page shows the price 0.00. You check the data the server sent to the browser, and the price in that data is already 0.00. Where is the bug most likely?",
          options: [
            'In the frontend: the browser code displays it wrongly',
            'In the backend: the server already sends the wrong price',
            'In CSS',
            "In the user's internet connection",
          ],
          answer: 1,
          why: 'The frontend can only show what it receives. If the server response already contains the wrong value, the bug is in the backend (or its database). Checking the raw response is the fastest way to split frontend bugs from backend bugs.',
          hint: 'Can the browser show a correct price if the data it received was already wrong?',
        },
        {
          q: 'Which of these happen on the **client** (in the browser)? Select all that apply.',
          options: [
            'Drawing the HTML and applying the CSS',
            'Running JavaScript that reacts to a click',
            'Looking up the product in the shop database',
            'Comparing the password with the one stored for the account',
          ],
          answer: [0, 1],
          why: 'The browser renders the page and runs its JavaScript. Databases and password checks live on the server, where users cannot see or change them. A password check done only in browser JavaScript would be a serious security bug.',
          hint: 'Would a shop let every visitor download its whole database or its stored passwords?',
        },
        {
          q: 'You type `shop.example.com` and the browser says "This site can\'t be reached: DNS_PROBE_FINISHED_NXDOMAIN". What failed?',
          options: [
            'The name could not be translated into an IP address, so no request ever reached a server',
            'The server answered with 500 Internal Server Error',
            "The page's JavaScript crashed",
            'Your password was wrong',
          ],
          answer: 0,
          why: 'NXDOMAIN means "no such domain": the DNS lookup failed. Check for a typo in the host, whether you are on the right network or VPN, and whether the test environment\'s DNS entry exists.',
          hint: 'Which step happens before the browser can even send its request?',
        },
        {
          q: 'What does the **s** in `https` add compared to `http`?',
          options: [
            'Encryption between browser and server, so others on the network cannot read or change the traffic',
            'Faster loading',
            'A different database',
            'Search engine support',
          ],
          answer: 0,
          why: 'https uses TLS to encrypt the connection. A login or payment page served over plain http is a security bug worth reporting.',
          hint: 'Think about what someone on the same cafe Wi-Fi could see.',
        },
      ],
    }),

    quiz({
      id: 'http-status-codes',
      title: 'HTTP Methods and Status Codes',
      difficulty: 'easy',
      concept: 'http',
      blurb: 'GET, POST, PUT, PATCH, DELETE, and what 200, 201, 204, 400, 401, 403, 404 and 500 really mean.',
      instructions: `# HTTP Methods and Status Codes

The browser and the server talk in **HTTP**. Every conversation is one **request** and one **response**.

\`\`\`http
POST /api/users HTTP/1.1
Host: shop.example.com
Content-Type: application/json

{"name": "Ana", "email": "ana@example.com"}
\`\`\`

\`\`\`http
HTTP/1.1 201 Created
Content-Type: application/json
Location: /api/users/42

{"id": 42, "name": "Ana", "email": "ana@example.com"}
\`\`\`

A request has a **method**, a **URL**, **headers** and sometimes a **body**.
A response has a **status code**, **headers** and usually a **body**.

## Methods
| Method | Meaning | Example |
|---|---|---|
| GET | Read something. Must not change anything | \`GET /api/users/42\` |
| POST | Create something (or start an action) | \`POST /api/users\` |
| PUT | Replace something completely | \`PUT /api/users/42\` |
| PATCH | Change part of something | \`PATCH /api/users/42\` |
| DELETE | Remove something | \`DELETE /api/users/42\` |

## Status codes: the first digit tells the story
| Range | Meaning | Common examples |
|---|---|---|
| 1xx | Information, keep going | 101 Switching Protocols |
| 2xx | Success | 200 OK, 201 Created, 204 No Content |
| 3xx | Go somewhere else | 301 Moved Permanently, 302 Found, 304 Not Modified |
| 4xx | The **client** made a mistake | 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 422 Unprocessable, 429 Too Many Requests |
| 5xx | The **server** failed | 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable |

Two that beginners mix up:
- **401** means "I do not know who you are" (not logged in, missing or expired token)
- **403** means "I know who you are, but you are not allowed to do this"

## Why testers care
The status code is a promise. Apps, monitoring tools and other services read it **before** the body.
A failure that answers \`200 OK\` hides the problem; a bad input that crashes the server with \`500\` means
input validation is missing. Both are bugs you can find just by reading responses.

## Your task
Answer the scenario questions.`,
      hints: QUIZ_HINTS,
      questions: [
        {
          q: 'You try to log in with a wrong password and the server answers like this. What is wrong from a tester\'s point of view?',
          code: `HTTP/1.1 200 OK
Content-Type: application/json

{"success": false, "error": "Invalid password"}`,
          codeLang: 'http',
          options: [
            'Nothing: the body explains what happened',
            'The status code says success while the body reports a failure; a failed login should answer with a 4xx code such as 401',
            'The server should have answered 500',
            'Logins must never use JSON',
          ],
          answer: 1,
          why: 'Clients, monitoring and other services trust the status code first. "200 with an error inside" makes failures look like successes in logs and dashboards. Report it: a failed login should be a 4xx (usually 401, sometimes 400).',
          hint: 'What would a monitoring tool that only counts status codes think about this request?',
        },
        {
          q: 'A visitor who is not logged in opens `/admin` and gets **401**. A logged-in normal user opens `/admin` and gets **403**. Is that correct?',
          options: [
            'Yes: 401 means "not authenticated, who are you?", 403 means "authenticated, but not allowed"',
            'No: they are swapped',
            'No: both should be 400',
            'No: both should be 500',
          ],
          answer: 0,
          why: 'Exactly right. 401 = missing or invalid credentials. 403 = valid credentials, but no permission. Mixing them up confuses clients (a 401 usually sends the user back to the login page).',
          hint: 'One of these codes is about identity, the other about permission.',
        },
        {
          q: 'Which of these status codes say the problem is on the **server** side? Select all that apply.',
          options: ['500 Internal Server Error', '503 Service Unavailable', '404 Not Found', '429 Too Many Requests', '502 Bad Gateway'],
          answer: [0, 1, 4],
          why: 'Every 5xx code is a server-side failure. 404 (unknown resource) and 429 (you sent too many requests) are 4xx: the server is working fine and blames the client.',
          hint: 'Look only at the first digit of each code.',
        },
        {
          q: 'A developer made `GET /api/orders/42/delete` delete the order. It works when you click the link. Why is it still a bug worth reporting?',
          options: [
            'GET must be safe (read-only). Browsers, link previews, crawlers and caches call GET URLs on their own, and each of them could delete orders',
            'GET requests cannot contain a number in the path',
            'It should answer 201',
            'It is fine as long as it works',
          ],
          answer: 0,
          why: 'Tools assume GET never changes data: a chat app generating a link preview or a browser prefetching a page would silently delete orders. Deleting should use `DELETE /api/orders/42`.',
          hint: 'What does the method table say GET must never do?',
        },
        {
          q: 'After `DELETE /api/cart/items/7` the server answers `204 No Content`. Your automated test fails with "Unexpected end of JSON input" because it parses the response body. Where is the problem?',
          options: [
            'In the test: 204 means success with an intentionally empty body, so there is no JSON to parse',
            'In the server: a DELETE must answer 200 with a body',
            'In the network: the body got lost',
            'The item was not deleted',
          ],
          answer: 0,
          why: '204 means "done, nothing to send back". The test should assert the status and then, for example, GET the cart to check the item is gone. Not every failing test is a product bug: sometimes the test is wrong.',
          hint: 'Read the name of the status code carefully.',
        },
        {
          q: 'Searching with `?page=abc` makes the server answer **500 Internal Server Error**. What should it answer instead?',
          options: [
            '400 Bad Request (the client sent invalid input), ideally with a helpful error message',
            '500 is correct because the input was bad',
            '302 Found',
            '201 Created',
          ],
          answer: 0,
          why: 'Bad input is the client\'s mistake, so it deserves a 4xx with a clear message. A 500 means the server did not validate the input and crashed: always worth a bug report.',
          hint: 'Whose mistake is a page number that is not a number?',
        },
      ],
    }),

    {
      id: 'status-checker',
      title: 'Status Code Checker',
      kind: 'implement',
      difficulty: 'easy',
      concept: 'http',
      blurb: 'Write the helper every API test needs: classify a status code and explain a mismatch.',
      instructions: `# Status Code Checker

Time to write code! Pick **JavaScript or Python** with the language switcher; the task is the same.

Every API test checks status codes, and a good test explains **what went wrong** when it fails.
Compare these two failure messages:

\`\`\`text
expected 500 to be 201
Expected 201 but got 500 (server error)
\`\`\`

The second one tells you at a glance that the server crashed. Let's build the helper that writes it.

## Part 1: statusCategory(code)
(Python: \`status_category(code)\`.) Return the category of a status code:

| Code | Returns |
|---|---|
| 100 to 199 | \`"informational"\` |
| 200 to 299 | \`"success"\` |
| 300 to 399 | \`"redirect"\` |
| 400 to 499 | \`"client error"\` |
| 500 to 599 | \`"server error"\` |
| anything else (99, 600, 0, -1) | \`"invalid"\` |

## Part 2: checkStatus(actual, expected)
(Python: \`check_status(actual, expected)\`.)
- if \`actual\` equals \`expected\`, return \`"OK"\`
- otherwise return \`"Expected <expected> but got <actual> (<category of actual>)"\`

| Call | Returns |
|---|---|
| \`checkStatus(201, 201)\` | \`"OK"\` |
| \`checkStatus(500, 201)\` | \`"Expected 201 but got 500 (server error)"\` |
| \`checkStatus(404, 200)\` | \`"Expected 200 but got 404 (client error)"\` |

## Boundaries matter
The tests check the edges of every range: 199 and 200, 299 and 300, 599 and 600.
Those are exactly the values where an off-by-one bug (\`<\` instead of \`<=\`) hides.

## Your task
Implement both functions. Use your \`statusCategory\` inside \`checkStatus\`.`,
      hints: [
        'Check one range per `if`: JavaScript `if (code >= 200 && code <= 299) return \'success\';` (Python: `if 200 <= code <= 299: return "success"`).',
        'After all five ranges, return "invalid" for everything that is left.',
        'Build the message with a template string. JavaScript: put backticks around it and write `${expected}`, `${actual}` and `${statusCategory(actual)}` inside. Python: `return f"Expected {expected} but got {actual} ({status_category(actual)})"`.',
      ],
      starter: {
        javascript: `// Returns the category of an HTTP status code.
function statusCategory(code) {
  // TODO: return 'informational' (100-199), 'success' (200-299), 'redirect' (300-399),
  //       'client error' (400-499), 'server error' (500-599), otherwise 'invalid'
  return 'invalid';
}

// Returns 'OK', or a helpful message when the status is not the expected one.
function checkStatus(actual, expected) {
  // TODO: 'OK' when they are equal, otherwise
  //       'Expected <expected> but got <actual> (<category of actual>)'
  return 'OK';
}

module.exports = { statusCategory, checkStatus };
`,
        python: `def status_category(code):
    """Return the category of an HTTP status code."""
    # TODO: return "informational" (100-199), "success" (200-299), "redirect" (300-399),
    #       "client error" (400-499), "server error" (500-599), otherwise "invalid"
    return "invalid"


def check_status(actual, expected):
    """Return "OK", or a helpful message when the status is not the expected one."""
    # TODO: "OK" when they are equal, otherwise
    #       "Expected <expected> but got <actual> (<category of actual>)"
    return "OK"
`,
      },
      tests: {
        javascript: `const { statusCategory, checkStatus } = require('./solution');

const CASES = [
  [100, 'informational'], [199, 'informational'],
  [200, 'success'], [201, 'success'], [204, 'success'], [299, 'success'],
  [300, 'redirect'], [302, 'redirect'], [399, 'redirect'],
  [400, 'client error'], [401, 'client error'], [404, 'client error'], [499, 'client error'],
  [500, 'server error'], [503, 'server error'], [599, 'server error'],
  [99, 'invalid'], [600, 'invalid'], [0, 'invalid'], [-1, 'invalid'],
];

describe('statusCategory', () => {
  for (const [code, category] of CASES) {
    test(\`\${code} is \${category}\`, () => {
      expect(statusCategory(code)).toBe(category);
    });
  }
});

describe('checkStatus', () => {
  test('equal codes give OK', () => {
    expect(checkStatus(201, 201)).toBe('OK');
  });

  test('a server error is explained', () => {
    expect(checkStatus(500, 201)).toBe('Expected 201 but got 500 (server error)');
  });

  test('a client error is explained', () => {
    expect(checkStatus(404, 200)).toBe('Expected 200 but got 404 (client error)');
  });

  test('another success code is still a mismatch', () => {
    expect(checkStatus(200, 201)).toBe('Expected 201 but got 200 (success)');
  });

  test('a redirect is explained', () => {
    expect(checkStatus(302, 200)).toBe('Expected 200 but got 302 (redirect)');
  });
});
`,
        python: `import pytest

from solution import status_category, check_status

CASES = [
    (100, "informational"), (199, "informational"),
    (200, "success"), (201, "success"), (204, "success"), (299, "success"),
    (300, "redirect"), (302, "redirect"), (399, "redirect"),
    (400, "client error"), (401, "client error"), (404, "client error"), (499, "client error"),
    (500, "server error"), (503, "server error"), (599, "server error"),
    (99, "invalid"), (600, "invalid"), (0, "invalid"), (-1, "invalid"),
]


@pytest.mark.parametrize("code, category", CASES)
def test_status_category(code, category):
    assert status_category(code) == category


def test_equal_codes_give_ok():
    assert check_status(201, 201) == "OK"


def test_server_error_is_explained():
    assert check_status(500, 201) == "Expected 201 but got 500 (server error)"


def test_client_error_is_explained():
    assert check_status(404, 200) == "Expected 200 but got 404 (client error)"


def test_another_success_code_is_still_a_mismatch():
    assert check_status(200, 201) == "Expected 201 but got 200 (success)"


def test_redirect_is_explained():
    assert check_status(302, 200) == "Expected 200 but got 302 (redirect)"
`,
      },
      solution: {
        javascript: `// Returns the category of an HTTP status code.
function statusCategory(code) {
  if (code >= 100 && code <= 199) return 'informational';
  if (code >= 200 && code <= 299) return 'success';
  if (code >= 300 && code <= 399) return 'redirect';
  if (code >= 400 && code <= 499) return 'client error';
  if (code >= 500 && code <= 599) return 'server error';
  return 'invalid';
}

// Returns 'OK', or a helpful message when the status is not the expected one.
function checkStatus(actual, expected) {
  if (actual === expected) return 'OK';
  return \`Expected \${expected} but got \${actual} (\${statusCategory(actual)})\`;
}

module.exports = { statusCategory, checkStatus };
`,
        python: `def status_category(code):
    """Return the category of an HTTP status code."""
    if 100 <= code <= 199:
        return "informational"
    if 200 <= code <= 299:
        return "success"
    if 300 <= code <= 399:
        return "redirect"
    if 400 <= code <= 499:
        return "client error"
    if 500 <= code <= 599:
        return "server error"
    return "invalid"


def check_status(actual, expected):
    """Return "OK", or a helpful message when the status is not the expected one."""
    if actual == expected:
        return "OK"
    return f"Expected {expected} but got {actual} ({status_category(actual)})"
`,
      },
    },

    quiz({
      id: 'json-rest-devtools',
      title: 'JSON, REST and DevTools',
      difficulty: 'easy',
      concept: 'rest-devtools',
      blurb: 'Spot invalid JSON, read REST endpoints, and investigate a failing request in the Network panel.',
      instructions: `# JSON, REST and DevTools

## JSON: the language of APIs
Most APIs send data as **JSON**:

\`\`\`json
{
  "id": 42,
  "name": "Ana",
  "active": true,
  "manager": null,
  "tags": ["admin", "beta"],
  "address": {"city": "Lisbon"}
}
\`\`\`

| Type | Example | Watch out |
|---|---|---|
| string | \`"Ana"\` | Always **double** quotes. \`'Ana'\` is not JSON |
| number | \`42\`, \`19.99\` | \`"42"\` in quotes is a string, not a number |
| boolean | \`true\`, \`false\` | \`"false"\` in quotes is a string |
| null | \`null\` | "no value" |
| array | \`["a", "b"]\` | No comma after the last item |
| object | \`{"key": value}\` | Keys are always double-quoted strings |

JSON has **no comments** and **no trailing commas**. Many bugs are just a value with the wrong type: \`"19.99"\` instead of \`19.99\`.

## REST: URLs are nouns, methods are verbs
| Action | Request |
|---|---|
| List users | \`GET /users\` |
| Read user 42 | \`GET /users/42\` |
| Create a user | \`POST /users\` |
| Change part of user 42 | \`PATCH /users/42\` |
| Delete user 42 | \`DELETE /users/42\` |
| Orders of user 42 | \`GET /users/42/orders\` |

## DevTools: the tester's X-ray
Press **F12** (or Ctrl+Shift+I, Cmd+Option+I on a Mac) in Chrome, Edge or Firefox.

- **Console**: JavaScript errors and warnings in red and yellow
- **Network**: every request the page makes. Click one to see its **Headers** (URL, method, status), **Payload** (what was sent) and **Response** (what came back), plus **Timing**
- **Elements**: the live HTML and CSS of the page
- **Application**: cookies and local storage

Useful Network switches: **Fetch/XHR** filter (only API calls), **Preserve log** (keep requests across page loads),
**Disable cache** (always fetch fresh files while DevTools is open).

## Reading a failing request
1. Open DevTools, then the Network panel, and reproduce the bug.
2. Find the red request (status 4xx or 5xx, or "(failed)").
3. Read the status, the request payload and the response body.
4. Put all of it in your bug report. Right-click the request and choose **Copy as cURL** to give developers a one-line way to replay it.

## Your task
Answer the scenario questions.`,
      hints: QUIZ_HINTS,
      questions: [
        {
          q: 'Which of these snippets are **valid JSON**? Select all that apply.',
          code: `A)  {"name": "Ana", "age": 29}
B)  {'name': 'Ana'}
C)  {"tags": ["smoke", "api"],}
D)  [1, 2, 3]
E)  {"active": true, "manager": null}`,
          codeLang: 'text',
          options: ['A', 'B', 'C', 'D', 'E'],
          answer: [0, 3, 4],
          why: 'B uses single quotes and C has a trailing comma after the array: both are invalid JSON (JavaScript would accept them, JSON parsers will not). A top-level array like D is perfectly valid JSON.',
          hint: 'Check every snippet for the two rules from the table: the kind of quotes, and commas at the end.',
        },
        {
          q: 'The contract says `price` is a number and `inStock` is a boolean. `GET /products/7` returns this body. What should a contract test flag? Select all that apply.',
          code: '{"id": 7, "price": "19.99", "inStock": "false"}',
          codeLang: 'json',
          options: [
            'price is a string, not a number',
            'inStock is the string "false", not the boolean false',
            'id should be a string',
            'Nothing: the values look right',
          ],
          answer: [0, 1],
          why: 'Both values are quoted, so they are strings. This matters: in JavaScript the string "false" is truthy, so a frontend doing `if (product.inStock)` would show the product as in stock. Type checks catch bugs that a quick look misses.',
          hint: 'Look at the quotes around each value and compare with the types in the contract.',
        },
        {
          q: 'Which request follows REST conventions for "change the email address of user 42"?',
          options: [
            'PATCH /users/42 with the body {"email": "new@example.com"}',
            'POST /updateUserEmail?id=42',
            'GET /users/42/setEmail?value=new@example.com',
            'DELETE /users/42/email',
          ],
          answer: 0,
          why: 'In REST the URL names the resource (user 42) and the method says what to do with it: PATCH changes part of it. The GET version is the worst: it changes data with a method that must be read-only.',
          hint: 'In REST, which part of the request carries the verb?',
        },
        {
          q: 'A user clicks **Save** and nothing visible happens. Which DevTools panel shows whether a request was sent and what the server answered?',
          options: ['Network', 'Elements', 'Application', 'Performance'],
          answer: 0,
          why: 'The Network panel lists every request with its status, payload and response. If no request appears at all, the bug is in the frontend; if one appears with a 4xx or 5xx, read its response body next.',
          hint: 'You want to see requests and responses.',
        },
        {
          q: 'In the Network panel you find the failing request below. What belongs in your bug report? Select all that apply.',
          code: `POST /api/orders   500 Internal Server Error

Payload:   {"productId": 7, "qty": 0}
Response:  {"error": "NullPointerException at OrderService.java:88"}`,
          codeLang: 'text',
          options: [
            'The method, URL and status code',
            'The payload you sent (qty 0 is a good clue)',
            'The response body with the error message',
            'Only a screenshot of the Elements panel',
            'The environment and the time of the request',
          ],
          answer: [0, 1, 2, 4],
          why: 'Method, URL, status, payload, response, environment and time let a developer reproduce the bug and find it in the server logs. Bonus finding: a 500 for qty 0 means missing validation (it should be a 400), and showing internal stack traces to clients is a security issue on its own.',
          hint: 'Which details would a developer need to replay the request and find it in the logs?',
        },
        {
          q: 'A fix was deployed, but your browser still shows the old behaviour while your colleague sees the new one. The Network panel shows the script was loaded "(disk cache)". What do you try first?',
          options: [
            'Tick "Disable cache" in the Network panel (DevTools stays open) and reload the page',
            'Report a new backend bug right away',
            'Clear the Console',
            'Switch to the Elements panel',
          ],
          answer: 0,
          why: 'Your browser reused an old cached copy of the file. Disable the cache (or do a hard reload) before deciding the fix did not work. If real users would also keep the old file, that caching setup is worth mentioning to the team.',
          hint: 'The word in brackets says where the browser got the file from.',
        },
      ],
    }),

    quiz({
      id: 'git-and-command-line',
      title: 'Git and the Command Line',
      difficulty: 'easy',
      concept: 'git-cli',
      blurb: 'Navigate folders, run tests, read exit codes, and use branches, commits and pull requests.',
      instructions: `# Git and the Command Line

Test code lives in a **Git repository** next to the product code, and you run it from a **terminal**.
You only need a handful of commands to be productive.

## The command line
| Command | What it does |
|---|---|
| \`pwd\` | Show the folder you are in |
| \`ls\` (Windows: \`dir\`) | List the files in this folder |
| \`cd tests\` | Go into the \`tests\` folder (\`cd ..\` goes back up) |
| \`npm test\` or \`pytest\` | Run the test suite |

Every command ends with an **exit code**: \`0\` means success, anything else means failure.
CI servers only look at that number to decide whether a step passed.

## Git: the everyday flow
\`\`\`shell
git clone https://github.com/acme/shop-tests.git   # get a local copy (once)
cd shop-tests
git switch -c add-checkout-tests                   # create a branch for your work
# ... write tests ...
git status                                         # what changed?
git add tests/test_checkout.py                     # stage the file for the next commit
git commit -m "Add checkout tests"                 # save a snapshot with a message
git push -u origin add-checkout-tests              # upload the branch to GitHub
\`\`\`

Then you open a **pull request** (PR) on GitHub: a request to merge your branch into \`main\`.
Teammates review it, CI runs the tests on it automatically, and only then is it merged.

To get your teammates' latest work: \`git pull\`.

## Words to know
- **repository**: the project folder with its full history
- **commit**: a saved snapshot with a message
- **branch**: a separate line of work, so \`main\` stays stable
- **staging** (\`git add\`): choosing which changes go into the next commit
- **merge conflict**: two people changed the same lines; Git asks you to choose

## Your task
Answer the scenario questions.`,
      hints: QUIZ_HINTS,
      questions: [
        {
          q: 'You join a team and need a local copy of their test repository from GitHub. Which command do you run?',
          options: ['git clone <url>', 'git commit', 'git push', 'git merge'],
          answer: 0,
          why: '`git clone` downloads the repository with its full history and sets GitHub up as `origin`, so you can pull and push later.',
          hint: 'You want to copy something that exists on GitHub onto your machine.',
        },
        {
          q: 'This is the output of `git status`. If you now run `git commit -m "Add checkout tests"`, what happens?',
          code: `On branch add-checkout-tests
Changes not staged for commit:
        modified:   tests/test_login.py
Untracked files:
        tests/test_checkout.py`,
          codeLang: 'shell',
          options: [
            'Nothing is committed: no changes are staged yet, so you need git add first',
            'Both files are committed',
            'Only test_checkout.py is committed',
            'The changes are uploaded to GitHub',
          ],
          answer: 0,
          why: 'A commit only contains staged changes. Git will answer "no changes added to commit". Run `git add` for the files you want, then commit. And committing never uploads anything: that is `git push`.',
          hint: 'Look for the word "staged" in the output.',
        },
        {
          q: 'Why create a branch (`git switch -c add-login-tests`) before writing new tests, instead of committing straight to `main`?',
          options: [
            'Your work stays separate until it has been reviewed and merged through a pull request, so main stays stable',
            'Branches make the tests run faster',
            'Git cannot commit to main',
            'Branches automatically delete old tests',
          ],
          answer: 0,
          why: 'Branches let many people work at once without breaking `main`. Most teams protect `main` so changes can only arrive through reviewed pull requests with green CI.',
          hint: 'Think about what happens to everyone else if half-finished work lands in main.',
        },
        {
          q: 'Which statements about pull requests are true? Select all that apply.',
          options: [
            'A pull request asks to merge your branch into another branch, often main',
            'Teammates can review the changes and comment on single lines',
            'CI usually runs the tests on the pull request automatically',
            'Opening a pull request immediately changes main',
            'You must delete your local repository after opening one',
          ],
          answer: [0, 1, 2],
          why: 'A PR is a proposal: nothing reaches `main` until it is merged. Reviewing PRs is also a QA skill: testers often check that new features come with tests.',
          hint: 'Is a pull request a change, or a request for one?',
        },
        {
          q: 'You run the tests and then print the exit code. What does the `1` mean?',
          code: `$ pytest tests/
...
3 failed, 41 passed in 12.31s
$ echo $?
1`,
          codeLang: 'shell',
          options: [
            'A non-zero exit code means the command failed, so a CI pipeline would mark this step as failed',
            'Exactly 1 test failed',
            'The tests ran on Python 1',
            'The command ran once',
          ],
          answer: 0,
          why: '`$?` shows the exit code of the last command (in PowerShell: `$LASTEXITCODE`). 0 is success, anything else is failure. This one number is how CI knows your tests failed.',
          hint: 'Compare with the summary line: 3 tests failed, not 1.',
        },
        {
          q: '`git push` is rejected with "Updates were rejected because the remote contains work that you do not have locally". What is the usual fix?',
          options: [
            'Run git pull to bring in the new commits, resolve any conflicts, then push again',
            'Delete the folder and clone the repository again',
            'Force-push to the shared main branch',
            'Commit again with a different message',
          ],
          answer: 0,
          why: 'Someone pushed to the same branch after you last pulled. Pull first so your history includes their work, then push. Force-pushing a shared branch would wipe out your teammates\' commits.',
          hint: 'The message says the remote has something you do not have yet.',
        },
        {
          q: 'You are in your `work` folder, which contains a `shop-tests` folder. Which command takes you into it?',
          options: ['cd shop-tests', 'ls shop-tests', 'mkdir shop-tests', 'git clone shop-tests'],
          answer: 0,
          why: '`cd` means "change directory". `ls` only lists the contents, and `mkdir` would try to create a new folder.',
          hint: 'Which command in the table changes the folder you are in?',
        },
      ],
    }),

    // ============================================================ Intermediate
    quiz({
      id: 'api-test-design',
      title: 'Designing API Tests',
      difficulty: 'medium',
      concept: 'api',
      blurb: 'Positive, negative and contract tests, headers, bearer tokens and idempotency.',
      instructions: `# Designing API Tests

API tests are fast, stable and find bugs before the UI even exists. A good API test suite has three kinds of tests.

## 1. Positive tests (the happy path)
Valid input, expected success. \`POST /users\` with valid data answers \`201\` and the user really exists afterwards.

## 2. Negative tests (where most bugs hide)
| Idea | Example for POST /users | Expect |
|---|---|---|
| Missing required field | no \`email\` | 400 or 422 with a clear message |
| Wrong type | \`"age": "abc"\` | 400 or 422 |
| Boundary values | name of 0, 1, 255 and 256 characters | the limits work exactly |
| Duplicates | same email twice | 409 Conflict on the second call |
| No or bad auth | no \`Authorization\` header | 401 |
| Not allowed | normal user calls an admin endpoint | 403 |

## 3. Contract (schema) tests
Check the **shape** of every response: required fields are present, every field has the agreed type,
and nothing unexpected (like \`passwordHash\`) leaks out. Frontend and mobile apps break when the shape changes.

## Check more than the status
- **status code**
- **headers**: \`Content-Type: application/json\`
- **body**: values and types
- **side effects**: after \`POST\`, a \`GET\` returns the new resource
- **time**: is it fast enough?

## Headers and tokens
\`\`\`http
GET /api/orders HTTP/1.1
Accept: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
\`\`\`
After logging in, the API gives you an **access token**. Send it in the \`Authorization\` header on every request.
Test what happens when it is missing, expired, or belongs to a different user.

## Idempotency
An operation is **idempotent** when doing it twice has the same effect as doing it once.

| Method | Idempotent? |
|---|---|
| GET, PUT, DELETE | Yes: the second call leaves the server in the same state |
| POST | No: two calls usually create two things |

Networks fail and clients retry. For non-idempotent calls like payments, APIs often accept an
**Idempotency-Key** header: the server remembers the key and does not repeat the action for a retry.

## Your task
Answer the scenario questions.`,
      hints: QUIZ_HINTS,
      questions: [
        {
          q: 'You test `POST /users` (creates a user; `email` is required and must be unique; a token is required). Which of these are **negative** tests? Select all that apply.',
          options: [
            'Create a user with valid data and expect 201',
            'Send the request without an email and expect 400 or 422 with a clear message',
            'Create the same email twice and expect 409 on the second call',
            'Send the request without the Authorization header and expect 401',
            'Fetch the new user with GET /users/{id} and compare the fields',
          ],
          answer: [1, 2, 3],
          why: 'Negative tests feed the API something it must refuse and check that it refuses it correctly. The first and last options are positive tests (the second one is a great side-effect check).',
          hint: 'Which options expect the API to say "no"?',
        },
        {
          q: 'You send exactly this request **twice**. If PUT is implemented correctly, what is true?',
          code: `PUT /users/42 HTTP/1.1
Content-Type: application/json

{"name": "Ana", "email": "ana@example.com"}`,
          codeLang: 'http',
          options: [
            'After the second call user 42 is in the same state as after the first: PUT is idempotent',
            'Two users named Ana now exist',
            'The second call must fail with 409 Conflict',
            'The second call must answer 201 Created',
          ],
          answer: 0,
          why: 'PUT replaces resource 42 with the given data, so repeating it changes nothing more. A good test sends it twice and checks that there is still exactly one, unchanged user 42.',
          hint: 'Look at the idempotency table in the lesson.',
        },
        {
          q: 'A mobile app pays with `POST /payments`. After a network timeout it retries, and the customer is charged twice. Which fix should you ask for, and then test?',
          options: [
            'An Idempotency-Key header: the server stores the key and returns the first result for a repeated request with the same key',
            'Change the payment call to GET',
            'Answer 500 for every second payment',
            'Nothing: customers can ask for a refund',
          ],
          answer: 0,
          why: 'The client cannot know whether the first request arrived, so retrying is reasonable. The server must recognise the retry. Test it by sending the same key twice: one charge, the same response both times. Then send a new key: a new charge.',
          hint: 'POST is not idempotent. Which header from the lesson makes it safe to retry?',
        },
        {
          q: 'What should a good API test catch in this exchange?',
          code: `GET /api/products/7 HTTP/1.1
Accept: application/json

HTTP/1.1 200 OK
Content-Type: text/html

<html><body>Product 7 ...</body></html>`,
          codeLang: 'http',
          options: [
            'The response is HTML although JSON was requested: the contract is broken',
            'Nothing: status 200 means the test passes',
            'The status should be 201',
            'GET requests may not send an Accept header',
          ],
          answer: 0,
          why: 'A test that only checks the status would pass here, but every client expecting JSON would crash. Always assert the Content-Type and the body shape, not just the status. (Often this is a login or error page served by a proxy.)',
          hint: 'Compare what the client asked for with what came back.',
        },
        {
          q: 'Which request header normally carries an access token?',
          options: [
            'Authorization: Bearer eyJhbGciOi...',
            'Content-Type: Bearer eyJhbGciOi...',
            'Accept: Bearer eyJhbGciOi...',
            'Host: eyJhbGciOi...',
          ],
          answer: 0,
          why: 'Tokens go in `Authorization`, usually with the `Bearer` scheme. Content-Type describes the body you send, Accept says what format you want back, and Host names the server.',
          hint: 'The header name is close to the word for "permission to act".',
        },
        {
          q: 'What does a **contract (schema) test** for `GET /users/42` check? Select all that apply.',
          options: [
            'Required fields such as id, name and email are present',
            'Each field has the agreed type (id is a number, email is a string)',
            'Fields that are not in the contract, such as passwordHash, are reported',
            'The response arrived in under 50 ms on your laptop',
          ],
          answer: [0, 1, 2],
          why: 'A contract describes the shape of the data: which fields, which types, nothing extra. Speed is a performance check, and timings from your own laptop are not a reliable measurement anyway.',
          hint: 'A contract is about the shape of the data, not about how quickly it arrives.',
        },
        {
          q: '`POST /orders` answers `201` with the body `{"id": 981}`. Which extra check makes the test much stronger?',
          options: [
            'Call GET /orders/981 and check that the order was really stored with the data you sent',
            'Send the same POST again and expect 201',
            'Check that the response took less than 1 ms',
            'None: 201 already proves everything',
          ],
          answer: 0,
          why: 'A status code is only the server\'s claim. Reading the resource back proves the side effect really happened, with the right data. Many real bugs return 201 but store wrong values.',
          hint: 'How would you prove that the order really exists?',
        },
      ],
    }),

    {
      id: 'check-api-response',
      title: 'Check an API Response',
      kind: 'implement',
      difficulty: 'medium',
      concept: 'api',
      blurb: 'Write a contract check for a user API: status, Content-Type, field types and no leaked password.',
      instructions: `# Check an API Response

Real API tests check much more than the status code. In this exercise you write the checker that an
API test suite calls after every \`GET /users/{id}\`. It collects **every** problem, so one test run shows them all.

A response looks like this (Python: the same structure as a dict):

\`\`\`javascript
{
  status: 200,
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: { id: 42, email: 'ana@example.com', role: 'member' },
}
\`\`\`

Header names are always lower case in \`headers\`; a header may also be missing.

## Your task
Implement \`checkUserResponse(response)\` (Python: \`check_user_response(response)\`).
It returns a **list of problems**; an empty list means the response is fine. Check in this order:

| Check | Problem message |
|---|---|
| status is not 200 | \`status: expected 200, got 404\` (with the real status) |
| content-type is missing or does not contain \`application/json\` (any upper/lower case) | \`content-type: expected application/json\` |
| body is not an object (null, an array, a string...): add this and **stop** | \`body: must be an object\` |
| id is not a whole number of 1 or more | \`id: must be a positive integer\` |
| email is not a string containing \`@\` | \`email: must be a string with @\` |
| role is not one of \`admin\`, \`member\`, \`guest\` | \`role: unknown value\` |
| the body has a \`password\` key (whatever its value) | \`password: must not be in the response\` |

Example: status 500, content-type \`text/html\` and a body that is a string gives three problems:

\`\`\`javascript
['status: expected 200, got 500', 'content-type: expected application/json', 'body: must be an object']
\`\`\`

## Useful tools
| Need | JavaScript | Python |
|---|---|---|
| Header or empty text | \`response.headers['content-type'] ?? ''\` | \`response["headers"].get("content-type", "")\` |
| Lower case | \`text.toLowerCase()\` | \`text.lower()\` |
| Contains | \`text.includes('@')\` | \`"@" in text\` |
| Plain object? | \`body !== null && typeof body === 'object' && !Array.isArray(body)\` | \`isinstance(body, dict)\` |
| Whole number? | \`Number.isInteger(x)\` | \`isinstance(x, int)\` |
| Is a string? | \`typeof x === 'string'\` | \`isinstance(x, str)\` |
| Key present? | \`'password' in body\` | \`"password" in body\` |

Why the last rule? A user API that sends back the password (or its hash) is a security bug.
Contract tests are a cheap way to catch it on every build.`,
      hints: [
        'Start with `const errors = [];` (Python: `errors = []`), push one message per failed check, and `return errors` at the end.',
        'For the body check, return right away after adding "body: must be an object": the field checks would crash on a body that is not an object.',
        'id: JavaScript `if (!Number.isInteger(body.id) || body.id < 1)`. Python: `user_id = body.get("id")` then `if not (isinstance(user_id, int) and user_id >= 1):`. role: keep the allowed roles in a list and check whether it includes `body.role`.',
      ],
      starter: {
        javascript: `const ROLES = ['admin', 'member', 'guest'];

// Returns a list of problems with a GET /users/{id} response ([] = all good).
function checkUserResponse(response) {
  const errors = [];
  // TODO 1: status must be 200          -> 'status: expected 200, got <status>'
  // TODO 2: content-type must contain application/json (any case)
  //                                      -> 'content-type: expected application/json'
  // TODO 3: body must be a plain object  -> 'body: must be an object' and return right away
  // TODO 4: id, email, role and password checks (see the instructions)
  return errors;
}

module.exports = { checkUserResponse };
`,
        python: `ROLES = ("admin", "member", "guest")


def check_user_response(response):
    """Return a list of problems with a GET /users/{id} response ([] = all good)."""
    errors = []
    # TODO 1: status must be 200          -> "status: expected 200, got <status>"
    # TODO 2: content-type must contain application/json (any case)
    #                                      -> "content-type: expected application/json"
    # TODO 3: body must be a dict          -> "body: must be an object" and return right away
    # TODO 4: id, email, role and password checks (see the instructions)
    return errors
`,
      },
      tests: {
        javascript: `const { checkUserResponse } = require('./solution');

const GOOD_BODY = { id: 42, email: 'ana@example.com', role: 'member' };

function makeResponse(changes = {}) {
  return {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: { ...GOOD_BODY },
    ...changes,
  };
}

function withBody(changes) {
  return makeResponse({ body: { ...GOOD_BODY, ...changes } });
}

function withoutField(field) {
  const body = { ...GOOD_BODY };
  delete body[field];
  return makeResponse({ body });
}

describe('a good response', () => {
  test('has no problems', () => {
    expect(checkUserResponse(makeResponse())).toEqual([]);
  });
  test('content-type in capitals is fine', () => {
    expect(checkUserResponse(makeResponse({ headers: { 'content-type': 'Application/JSON' } }))).toEqual([]);
  });
  test('every allowed role is fine', () => {
    for (const role of ['admin', 'member', 'guest']) {
      expect(checkUserResponse(withBody({ role }))).toEqual([]);
    }
  });
});

describe('status', () => {
  test('404 is reported with the real status', () => {
    expect(checkUserResponse(makeResponse({ status: 404 }))).toEqual(['status: expected 200, got 404']);
  });
  test('201 is not 200', () => {
    expect(checkUserResponse(makeResponse({ status: 201 }))).toEqual(['status: expected 200, got 201']);
  });
});

describe('content-type', () => {
  test('missing header', () => {
    expect(checkUserResponse(makeResponse({ headers: {} }))).toEqual(['content-type: expected application/json']);
  });
  test('HTML instead of JSON', () => {
    expect(checkUserResponse(makeResponse({ headers: { 'content-type': 'text/html' } }))).toEqual(['content-type: expected application/json']);
  });
});

describe('body', () => {
  test('null body', () => {
    expect(checkUserResponse(makeResponse({ body: null }))).toEqual(['body: must be an object']);
  });
  test('array body', () => {
    expect(checkUserResponse(makeResponse({ body: [GOOD_BODY] }))).toEqual(['body: must be an object']);
  });
  test('an HTML error page gives three problems', () => {
    const res = { status: 500, headers: { 'content-type': 'text/html' }, body: '<h1>Oops</h1>' };
    expect(checkUserResponse(res)).toEqual([
      'status: expected 200, got 500',
      'content-type: expected application/json',
      'body: must be an object',
    ]);
  });
});

describe('id', () => {
  test('id as text', () => {
    expect(checkUserResponse(withBody({ id: '42' }))).toEqual(['id: must be a positive integer']);
  });
  test('id 0', () => {
    expect(checkUserResponse(withBody({ id: 0 }))).toEqual(['id: must be a positive integer']);
  });
  test('id 1 is the smallest valid id', () => {
    expect(checkUserResponse(withBody({ id: 1 }))).toEqual([]);
  });
  test('negative id', () => {
    expect(checkUserResponse(withBody({ id: -5 }))).toEqual(['id: must be a positive integer']);
  });
  test('decimal id', () => {
    expect(checkUserResponse(withBody({ id: 4.5 }))).toEqual(['id: must be a positive integer']);
  });
  test('missing id', () => {
    expect(checkUserResponse(withoutField('id'))).toEqual(['id: must be a positive integer']);
  });
});

describe('email', () => {
  test('email without @', () => {
    expect(checkUserResponse(withBody({ email: 'ana.example.com' }))).toEqual(['email: must be a string with @']);
  });
  test('email null', () => {
    expect(checkUserResponse(withBody({ email: null }))).toEqual(['email: must be a string with @']);
  });
  test('missing email', () => {
    expect(checkUserResponse(withoutField('email'))).toEqual(['email: must be a string with @']);
  });
});

describe('role', () => {
  test('unknown role', () => {
    expect(checkUserResponse(withBody({ role: 'superuser' }))).toEqual(['role: unknown value']);
  });
  test('role in the wrong case', () => {
    expect(checkUserResponse(withBody({ role: 'Admin' }))).toEqual(['role: unknown value']);
  });
  test('missing role', () => {
    expect(checkUserResponse(withoutField('role'))).toEqual(['role: unknown value']);
  });
});

describe('password', () => {
  test('a leaked password is reported', () => {
    expect(checkUserResponse(withBody({ password: 'secret123' }))).toEqual(['password: must not be in the response']);
  });
  test('even an empty password field is reported', () => {
    expect(checkUserResponse(withBody({ password: null }))).toEqual(['password: must not be in the response']);
  });
});

describe('several problems', () => {
  test('are all reported, in order', () => {
    const res = makeResponse({ status: 201, body: { id: 0, email: 'x', role: 'root', password: 'p' } });
    expect(checkUserResponse(res)).toEqual([
      'status: expected 200, got 201',
      'id: must be a positive integer',
      'email: must be a string with @',
      'role: unknown value',
      'password: must not be in the response',
    ]);
  });
});
`,
        python: `from solution import check_user_response

GOOD_BODY = {"id": 42, "email": "ana@example.com", "role": "member"}


def make_response(**changes):
    response = {
        "status": 200,
        "headers": {"content-type": "application/json; charset=utf-8"},
        "body": dict(GOOD_BODY),
    }
    response.update(changes)
    return response


def with_body(**changes):
    body = dict(GOOD_BODY)
    body.update(changes)
    return make_response(body=body)


def without_field(field):
    body = dict(GOOD_BODY)
    del body[field]
    return make_response(body=body)


def test_good_response_has_no_problems():
    assert check_user_response(make_response()) == []


def test_content_type_in_capitals_is_fine():
    assert check_user_response(make_response(headers={"content-type": "Application/JSON"})) == []


def test_every_allowed_role_is_fine():
    for role in ("admin", "member", "guest"):
        assert check_user_response(with_body(role=role)) == []


def test_status_404_is_reported_with_the_real_status():
    assert check_user_response(make_response(status=404)) == ["status: expected 200, got 404"]


def test_status_201_is_not_200():
    assert check_user_response(make_response(status=201)) == ["status: expected 200, got 201"]


def test_missing_content_type():
    assert check_user_response(make_response(headers={})) == ["content-type: expected application/json"]


def test_html_instead_of_json():
    assert check_user_response(make_response(headers={"content-type": "text/html"})) == ["content-type: expected application/json"]


def test_none_body():
    assert check_user_response(make_response(body=None)) == ["body: must be an object"]


def test_list_body():
    assert check_user_response(make_response(body=[GOOD_BODY])) == ["body: must be an object"]


def test_html_error_page_gives_three_problems():
    response = {"status": 500, "headers": {"content-type": "text/html"}, "body": "<h1>Oops</h1>"}
    assert check_user_response(response) == [
        "status: expected 200, got 500",
        "content-type: expected application/json",
        "body: must be an object",
    ]


def test_id_as_text():
    assert check_user_response(with_body(id="42")) == ["id: must be a positive integer"]


def test_id_zero():
    assert check_user_response(with_body(id=0)) == ["id: must be a positive integer"]


def test_id_one_is_the_smallest_valid_id():
    assert check_user_response(with_body(id=1)) == []


def test_negative_id():
    assert check_user_response(with_body(id=-5)) == ["id: must be a positive integer"]


def test_decimal_id():
    assert check_user_response(with_body(id=4.5)) == ["id: must be a positive integer"]


def test_missing_id():
    assert check_user_response(without_field("id")) == ["id: must be a positive integer"]


def test_email_without_at():
    assert check_user_response(with_body(email="ana.example.com")) == ["email: must be a string with @"]


def test_email_none():
    assert check_user_response(with_body(email=None)) == ["email: must be a string with @"]


def test_missing_email():
    assert check_user_response(without_field("email")) == ["email: must be a string with @"]


def test_unknown_role():
    assert check_user_response(with_body(role="superuser")) == ["role: unknown value"]


def test_role_in_the_wrong_case():
    assert check_user_response(with_body(role="Admin")) == ["role: unknown value"]


def test_missing_role():
    assert check_user_response(without_field("role")) == ["role: unknown value"]


def test_leaked_password_is_reported():
    assert check_user_response(with_body(password="secret123")) == ["password: must not be in the response"]


def test_even_an_empty_password_field_is_reported():
    assert check_user_response(with_body(password=None)) == ["password: must not be in the response"]


def test_several_problems_are_all_reported_in_order():
    response = make_response(status=201, body={"id": 0, "email": "x", "role": "root", "password": "p"})
    assert check_user_response(response) == [
        "status: expected 200, got 201",
        "id: must be a positive integer",
        "email: must be a string with @",
        "role: unknown value",
        "password: must not be in the response",
    ]
`,
      },
      solution: {
        javascript: `const ROLES = ['admin', 'member', 'guest'];

// Returns a list of problems with a GET /users/{id} response ([] = all good).
function checkUserResponse(response) {
  const errors = [];

  if (response.status !== 200) {
    errors.push(\`status: expected 200, got \${response.status}\`);
  }

  const contentType = (response.headers['content-type'] ?? '').toLowerCase();
  if (!contentType.includes('application/json')) {
    errors.push('content-type: expected application/json');
  }

  const body = response.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    errors.push('body: must be an object');
    return errors;
  }

  if (!Number.isInteger(body.id) || body.id < 1) {
    errors.push('id: must be a positive integer');
  }
  if (typeof body.email !== 'string' || !body.email.includes('@')) {
    errors.push('email: must be a string with @');
  }
  if (!ROLES.includes(body.role)) {
    errors.push('role: unknown value');
  }
  if ('password' in body) {
    errors.push('password: must not be in the response');
  }
  return errors;
}

module.exports = { checkUserResponse };
`,
        python: `ROLES = ("admin", "member", "guest")


def check_user_response(response):
    """Return a list of problems with a GET /users/{id} response ([] = all good)."""
    errors = []

    if response["status"] != 200:
        errors.append(f"status: expected 200, got {response['status']}")

    content_type = response["headers"].get("content-type", "").lower()
    if "application/json" not in content_type:
        errors.append("content-type: expected application/json")

    body = response["body"]
    if not isinstance(body, dict):
        errors.append("body: must be an object")
        return errors

    user_id = body.get("id")
    if not (isinstance(user_id, int) and user_id >= 1):
        errors.append("id: must be a positive integer")

    email = body.get("email")
    if not (isinstance(email, str) and "@" in email):
        errors.append("email: must be a string with @")

    if body.get("role") not in ROLES:
        errors.append("role: unknown value")

    if "password" in body:
        errors.append("password: must not be in the response")

    return errors
`,
      },
    },

    quiz({
      id: 'cookies-sessions-auth',
      title: 'Cookies, Sessions and Auth',
      difficulty: 'medium',
      concept: 'auth',
      blurb: 'Session cookies and their flags, tokens, logout, and checking who may see what.',
      instructions: `# Cookies, Sessions and Auth

HTTP has no memory: every request stands alone. So how does a shop know you are logged in?

## Session cookies
After a successful login the server creates a **session** and sends its id in a cookie:

\`\`\`http
HTTP/1.1 200 OK
Set-Cookie: session=8f2c9a1e; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600
\`\`\`

From then on the browser sends \`Cookie: session=8f2c9a1e\` with every request to that site.
Whoever has that value **is** you, so it must be protected:

| Attribute | What it does |
|---|---|
| \`HttpOnly\` | Page JavaScript cannot read the cookie, so an XSS attack cannot steal it |
| \`Secure\` | Only sent over https |
| \`SameSite=Lax\` or \`Strict\` | Not sent along with most requests that come from other sites (protects against CSRF) |
| \`Max-Age\` or \`Expires\` | When the cookie runs out |

You can see all cookies in DevTools under **Application**, then **Cookies**.

## Tokens
Many APIs use **tokens** instead, often a **JWT** (JSON Web Token) sent as \`Authorization: Bearer <token>\`.
A JWT has three parts: \`header.payload.signature\`. The payload is only base64url-encoded, **not encrypted**:
anyone can decode and read it. The signature lets the server notice any change.

## Authentication vs authorization
- **Authentication**: who are you? (password, one-time code, passkey). Failure: **401**
- **Authorization**: what may you do? (your own invoices, not other people's). Failure: **403** (or 404, to hide that it exists)

## Test ideas
| Test | Expect |
|---|---|
| Log out, then replay a request with the old cookie or token | 401: the session is really gone |
| Expired token | 401 |
| Token with one changed character | 401 |
| User A requests \`/api/invoices/<id of user B>\` | 403 or 404, never B's data |
| Session id before and after login | A **new** id after login |
| Many wrong passwords in a row | Rate limit or lockout, not unlimited guesses |

## Your task
Answer the scenario questions.`,
      hints: QUIZ_HINTS,
      questions: [
        {
          q: 'After login on an https shop, the server sends this cookie. Which protections are missing? Select all that apply.',
          code: 'Set-Cookie: session=abc123; Path=/',
          codeLang: 'http',
          options: [
            'HttpOnly, so page JavaScript cannot read the cookie',
            'Secure, so the cookie is only sent over https',
            'SameSite, so the cookie is not sent along with requests from other sites',
            'Content-Type',
          ],
          answer: [0, 1, 2],
          why: 'A session cookie without these flags can be stolen through XSS (no HttpOnly), leak over plain http (no Secure), or be abused through CSRF (no SameSite). Content-Type is a header, not a cookie attribute.',
          hint: 'Compare the cookie with the attribute table in the lesson.',
        },
        {
          q: 'You click Logout. Then you replay a request with your **old** session cookie, and `GET /api/account` still answers 200 with your data. What is the bug?',
          options: [
            'The server did not end the session at logout: the old cookie still works',
            'Nothing: the browser deleted its cookie, which is enough',
            'The status should be 201',
            'The cookie name is too short',
          ],
          answer: 0,
          why: 'Logout must invalidate the session on the server. If it only deletes the cookie in the browser, anyone who copied the cookie earlier (shared computer, stolen through XSS) stays logged in.',
          hint: 'Where must a session really be ended: in the browser or on the server?',
        },
        {
          q: 'Logged in as customer 15, you call `GET /api/invoices/16`, an invoice that belongs to another customer, and get 200 with their invoice. What is this?',
          options: [
            'Broken access control (an IDOR): the server must check that the invoice belongs to the logged-in user',
            'Correct behaviour, because you are logged in',
            'A performance problem',
            'A cookie problem: the cookie is missing HttpOnly',
          ],
          answer: 0,
          why: 'Being logged in (authentication) is not the same as being allowed to see this invoice (authorization). This bug class, Insecure Direct Object Reference, is one of the most common and most serious in real apps. Always try other users\' ids.',
          hint: 'Being logged in answers "who are you?". Which question is still open?',
        },
        {
          q: 'A developer says "our JWT is safe, it is encrypted". You paste a token into a JWT decoder and read its payload. Which statements are true? Select all that apply.',
          code: '{"sub": "15", "role": "user", "exp": 1767225600}',
          codeLang: 'json',
          options: [
            'A standard JWT is signed, not encrypted: anyone can read the payload, so it must not contain secrets',
            'If you change "role" to "admin" without a valid new signature, the server must reject the token with 401',
            'exp is the expiry time: an expired token must be rejected',
            'Because you could read the payload, the signature must be broken',
          ],
          answer: [0, 1, 2],
          why: 'Readable is normal; changeable would be the bug. Great tests: edit the payload and keep the old signature, send an expired token, and send a token with the "none" algorithm. All must be rejected.',
          hint: 'Re-read what the lesson says about the payload and about the signature.',
        },
        {
          q: 'Which of these is an **authorization** check?',
          options: [
            'Checking whether the logged-in user may delete this project',
            'Checking the username and password',
            'Checking the one-time code sent by SMS',
            'Showing the login form',
          ],
          answer: 0,
          why: 'Authorization decides what an already identified user may do. Passwords and one-time codes are authentication: they prove who you are.',
          hint: 'One option is about "what may you do", the others about "who are you".',
        },
        {
          q: 'Before login the site sets `session=AAA`. After a successful login the session cookie is **still** `session=AAA`. Why is that worth reporting?',
          options: [
            'The session id should change at login; otherwise an attacker who made the victim use AAA is logged in as the victim too (session fixation)',
            'It is fine: keeping the same id is faster',
            'Cookie values can never change',
            'The session should be kept in localStorage instead',
          ],
          answer: 0,
          why: 'If an attacker can make a victim\'s browser use a session id the attacker already knows, and that id becomes "logged in", the attacker inherits the session. Issuing a fresh id at login prevents it.',
          hint: 'Who else might already know the value AAA?',
        },
      ],
    }),

    quiz({
      id: 'test-data-management',
      title: 'Managing Test Data',
      difficulty: 'medium',
      concept: 'test-data',
      blurb: 'Unique, isolated test data that each test controls, without real customer data or leaked secrets.',
      instructions: `# Managing Test Data

Many "random" test failures are really **test data** problems: a user that already exists, a product someone
deleted, two tests changing the same account. Good test data is boring, predictable and owned by the test.

## Rules of thumb
1. **Each test creates what it needs.** Do not depend on data that another test (or a person) left behind.
2. **Make values unique** so tests can run in parallel:

\`\`\`python
email = f"user_{uuid.uuid4().hex[:8]}@example.test"
\`\`\`
\`\`\`javascript
const email = \`user_\${Date.now()}@example.test\`;
\`\`\`

3. **Set up fast.** Create data through the API or a seed script, not by clicking through the UI.
   Use the UI only for the thing the test is really about.
4. **Clean up** what you created, or use a disposable environment (a fresh database container per run).
5. **No real personal data.** Production copies must be anonymised or masked (names, emails, addresses,
   payment details) before they reach a test environment. Privacy laws like the GDPR apply to test data too.
6. **No secrets in the repository.** Test account passwords and API keys go into environment variables or CI secrets.

## Choosing values: boundaries
For a rule like "quantity from 1 to 10", test **both sides of each edge**: 0, 1, 10 and 11. Add a typical value (5)
and the odd ones: empty, very long text, \`O'Brien\`, emoji, other alphabets, leading spaces.

## Where data comes from
| Source | Good for |
|---|---|
| Fixtures (files checked into the repo) | Small, fixed reference data |
| Factories or builders in code | Fresh, unique objects per test |
| Seed scripts and API calls | Setting up a known state before a test |
| Synthetic data generators | Large, realistic but fake data sets |
| Masked production copies | Realistic volume and edge cases, after anonymisation |

## Your task
Answer the scenario questions.`,
      hints: QUIZ_HINTS,
      questions: [
        {
          q: 'Tests pass one by one but fail when the suite runs in parallel: two tests both create the user `test@example.com`, and one of them gets 409 Conflict. What is the best fix?',
          options: [
            'Generate unique data per test, for example a random or timestamp suffix in the email',
            'Run the tests in alphabetical order',
            'Add sleep(5) before creating the user',
            'Accept 409 as a success in the assertion',
          ],
          answer: 0,
          why: 'Shared, hard-coded values make tests collide. Unique values let any number of tests run at the same time. Accepting 409 would hide real bugs, and sleeps only make the suite slower.',
          hint: 'The conflict happens because two tests use the same value.',
        },
        {
          q: 'Your team wants a copy of the production database in staging to get realistic data. What must happen first?',
          options: [
            'Anonymise or mask the personal data (names, emails, addresses, payment details) before it leaves production',
            'Nothing: staging is internal',
            'Compress the copy so it is faster to move',
            'Remove all indexes',
          ],
          answer: 0,
          why: 'Test environments have more users, weaker security and more logging than production. Real customer data there is a privacy and legal risk (GDPR and similar laws), and test emails could even reach real people.',
          hint: 'Whose data is in a production database?',
        },
        {
          q: 'Which are good test data practices? Select all that apply.',
          options: [
            'Each test creates (or seeds) the data it needs instead of relying on data left by another test',
            'Clean up the data your test created, or use a fresh disposable environment',
            'Keep test account passwords and API keys in environment variables or CI secrets, not in the repository',
            'Share one admin account that every test modifies',
            'Use real customer emails so the data looks realistic',
          ],
          answer: [0, 1, 2],
          why: 'Isolation, cleanup and keeping secrets out of the repo make tests reliable and safe. A shared account that every test changes is a classic source of flaky tests, and real customer emails are a privacy problem.',
          hint: 'Judge each option on two things: would tests still be independent, and would any real person\'s data or secret be exposed?',
        },
        {
          q: 'All checkout tests use the product with id 1234, which someone created by hand in staging. One morning every checkout test fails with 404. What is the root problem?',
          options: [
            'The tests depend on hand-made data they do not control; they should create their own product (via the API or a seed script) during setup',
            'The API is too slow',
            'The tests should use id 1235 instead',
            'Staging must never be reset',
          ],
          answer: 0,
          why: 'Environments get reset and people delete things. A test that creates its own data in setup works on any fresh environment and documents exactly what it needs.',
          hint: 'Who controls product 1234?',
        },
        {
          q: 'The rule is "customers must be 18 to 65 years old (both included)". Which set of ages tests the boundaries best?',
          options: ['17, 18, 65, 66', '20, 30, 40', '0, 100', '18, 65'],
          answer: 0,
          why: 'Boundary value analysis tests both sides of each edge: the last invalid and the first valid value. Off-by-one bugs (`>` instead of `>=`) only show up exactly there. 18 and 65 alone never check that 17 and 66 are rejected.',
          hint: 'For each edge you want one value just inside and one just outside.',
        },
        {
          q: 'Creating the test user through the sign-up pages takes 40 seconds per test. What is usually better?',
          options: [
            'Create the user through the API or a seed script during setup, and use the UI only for what the test really checks',
            'Record a video of the sign-up instead',
            'Run fewer tests',
            'Reuse yesterday\'s users without checking that they still exist',
          ],
          answer: 0,
          why: 'Set-up through the API takes milliseconds and breaks less often. Keep one dedicated UI test for the sign-up flow itself; every other test can start from a user created behind the scenes.',
          hint: 'Which layer is fastest for creating data?',
        },
      ],
    }),

    quiz({
      id: 'ci-and-flaky-tests',
      title: 'CI Pipelines and Flaky Tests',
      difficulty: 'medium',
      concept: 'ci',
      blurb: 'Read a GitHub Actions workflow, keep reports and traces, and deal with flaky tests.',
      instructions: `# CI Pipelines and Flaky Tests

**Continuous Integration (CI)** runs the build and the tests automatically on every push and pull request.
**Continuous Delivery/Deployment (CD)** then ships the tested build to an environment. If tests are not in CI,
sooner or later nobody runs them.

## Reading a GitHub Actions workflow
Workflows live in \`.github/workflows/*.yml\`:

\`\`\`yaml
name: tests
on:                          # WHEN does it run?
  push:
    branches: [main]
  pull_request:              # on every pull request too
jobs:
  e2e:
    runs-on: ubuntu-latest   # on WHICH machine
    steps:                   # WHAT it does, top to bottom
      - uses: actions/checkout@v4          # get the code
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci                        # install exact dependencies
      - run: npx playwright test           # run the tests
        env:
          API_KEY: \${{ secrets.API_KEY }}  # a secret, never written in the file
      - uses: actions/upload-artifact@v4   # keep the report
        if: always()                       # ...even when the tests failed
        with:
          name: playwright-report
          path: playwright-report/
\`\`\`

- \`uses:\` runs a ready-made action, \`run:\` runs a shell command.
- If a step fails (non-zero exit code), the **later steps are skipped** unless they say \`if: always()\` or \`if: failure()\`.
- \`needs: unit\` on a job makes it wait for the \`unit\` job and run only if that one succeeded.

## Reports and traces
| Artifact | What it gives you |
|---|---|
| JUnit XML | Machine-readable results that CI and dashboards display |
| HTML report | Every test, its steps and its error |
| Screenshots and videos | What the screen looked like when it failed |
| Playwright trace | A step-by-step replay: every action, DOM snapshots, network requests and console logs |

## Flaky tests
A **flaky** test passes and fails without any code change. Common causes:
- fixed waits (\`sleep(2)\`) that are sometimes too short
- tests that depend on run order or on data another test left behind
- real third-party services that are slow or down
- dates, time zones and random values
- animations and elements that are not ready yet

Retries can keep the pipeline moving, but they also **hide** problems. Track every flaky test, find the root cause and fix it.
A suite that nobody trusts is worse than no suite.

## Your task
Answer the scenario questions.`,
      hints: QUIZ_HINTS,
      questions: [
        {
          q: 'A teammate opens a pull request, but no tests run on it. Why?',
          code: `name: tests
on:
  push:
    branches: [main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm test`,
          codeLang: 'yaml',
          options: [
            'The workflow only runs on pushes to main; it needs a pull_request trigger under on:',
            'runs-on must be windows-latest',
            'npm ci does not install packages',
            'The checkout step is missing',
          ],
          answer: 0,
          why: 'The `on:` section decides when a workflow runs. With only `push: branches: [main]`, tests run after code is already merged, which is too late. Add `pull_request:` so every PR is tested before merging.',
          hint: 'Look at the section that decides WHEN the workflow runs.',
        },
        {
          q: 'The tests failed, and the HTML report you need for debugging was not uploaded. Why?',
          code: `    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npx playwright test
      - uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/`,
          codeLang: 'yaml',
          options: [
            'Steps after a failed step are skipped unless they have a condition like if: always()',
            'Artifacts can only be uploaded on the main branch',
            'The path must start with a slash',
            'upload-artifact only works for passing runs, and that cannot be changed',
          ],
          answer: 0,
          why: 'The test step exits with a non-zero code, so GitHub skips the remaining steps. Add `if: always()` (or `if: failure()`) to the upload step: the report matters most exactly when tests fail.',
          hint: 'What does a failing step do to the steps below it?',
        },
        {
          q: 'What is wrong with this step?',
          code: `      - run: pytest --base-url=https://staging.example.com
        env:
          API_KEY: sk_live_8f3b2c71d9e04a`,
          codeLang: 'yaml',
          options: [
            'A secret is written in the repository: anyone who can read the code can use the key. It belongs in a repository secret, read from there into the environment variable',
            'Nothing: environment variables are always secret',
            'pytest cannot read environment variables',
            'The step should use uses: instead of run:',
          ],
          answer: 0,
          why: 'Everything in the repository is visible to everyone with access, forever (it stays in the Git history even after you delete it). Store it under Settings, Secrets, and write `API_KEY: ${{ secrets.API_KEY }}`. A leaked key must be rotated, not just removed.',
          hint: 'Who can read a file that is committed to the repository?',
        },
        {
          q: 'Which are typical causes of **flaky** tests? Select all that apply.',
          options: [
            'Fixed waits like sleep(2) that are sometimes too short',
            'Tests that depend on the order they run in, or on data left by another test',
            'Calls to a real third-party service that is sometimes slow or down',
            'A test that fails every time because the feature is broken',
            'Assumptions about the current date or the time zone',
          ],
          answer: [0, 1, 2, 4],
          why: 'Flaky means "sometimes passes, sometimes fails, same code". A test that fails every time is not flaky: it is doing its job and found a real bug.',
          hint: 'Flaky means the result changes between runs of the same code.',
        },
        {
          q: 'A test fails about once in 20 runs in CI. The team suggests `retries: 3` and moving on. What is the best response?',
          options: [
            'Retries can keep the pipeline usable for now, but track the flaky test and fix the root cause, because a real intermittent bug can hide behind retries',
            'Delete the test',
            'Retries are always the right fix',
            'Run the pipeline less often',
          ],
          answer: 0,
          why: 'Sometimes the flakiness is in the product (a race condition that real users will also hit). Retries are a bandage: report flaky tests separately (Playwright marks them as "flaky"), keep a ticket, and fix the cause.',
          hint: 'What could the one failure in 20 be telling you about the product itself?',
        },
        {
          q: 'A Playwright test failed only in CI. Which artifact lets you step through every action with DOM snapshots, network requests and console logs?',
          options: [
            'The trace (trace.zip, opened with npx playwright show-trace or at trace.playwright.dev)',
            'The JUnit XML file',
            'package.json',
            'The git log',
          ],
          answer: 0,
          why: 'A trace is a full replay of the test. Configure `trace: \'on-first-retry\'` or `\'retain-on-failure\'` and upload it as an artifact: it often explains a CI-only failure within minutes.',
          hint: 'Which artifact in the lesson table is described as a replay?',
        },
        {
          q: 'What does `needs: unit` do here?',
          code: `jobs:
  unit:
    runs-on: ubuntu-latest
    steps:
      - run: npm run test:unit
  e2e:
    needs: unit
    runs-on: ubuntu-latest
    steps:
      - run: npx playwright test`,
          codeLang: 'yaml',
          options: [
            'e2e waits for unit to finish and only runs if unit succeeded',
            'unit and e2e always run at the same time',
            'e2e runs inside the unit job',
            'unit is skipped when e2e fails',
          ],
          answer: 0,
          why: 'Jobs run in parallel by default; `needs` turns them into a chain. Running fast unit tests first and slow end-to-end tests only when those pass saves time and money.',
          hint: 'Without needs, jobs start at the same time. What does needs change?',
        },
      ],
    }),

    // ============================================================ Advanced
    {
      id: 'latency-percentiles',
      title: 'Performance Numbers: p95 and Error Rate',
      kind: 'implement',
      difficulty: 'hard',
      concept: 'performance',
      blurb: 'Compute percentiles and error rate from load test results and check them against an SLA.',
      instructions: `# Performance Numbers: p95 and Error Rate

A feature that works for one user can still fall over with a thousand. Performance testing sends many requests
on purpose and measures what happens.

## Kinds of performance tests
| Test | What it does | Finds |
|---|---|---|
| Load | The expected traffic, for example 500 users for 30 minutes | Whether normal days are fine |
| Stress | More and more traffic until something breaks | The breaking point and how it fails |
| Spike | A sudden jump, for example 200 to 5,000 users in one minute | Autoscaling and queue problems |
| Soak (endurance) | Normal traffic for many hours | Memory leaks, filling disks, slow degradation |

Common tools: **k6**, **JMeter**, **Gatling**, **Locust**. They all report the same key numbers.

## Why the average lies
Ten requests: nine take 100 ms, one takes 5,000 ms. The average is 590 ms, which describes **nobody**.
Percentiles describe real users:

- **p50** (median): half of the requests were this fast or faster
- **p95**: 95% were this fast or faster; 1 request in 20 was slower
- **p99**: the slowest 1%, often your most active users

Performance goals (an **SLA** or **SLO**) are therefore written like "p95 under 800 ms and error rate at most 1%".

## Computing a percentile (nearest-rank method)
1. Sort the timings from smallest to largest.
2. \`rank = ceil(p * n / 100)\` where \`n\` is the number of timings (round **up**).
3. The answer is the value at position \`rank\`, counting from 1.

20 timings, p95: rank = ceil(95 * 20 / 100) = 19, so the 19th smallest value.

## Your task
Implement three functions (Python names in brackets). Each result is an object like \`{ ms: 120, ok: true }\`
(Python: \`{"ms": 120, "ok": True}\`).

1. \`percentile(values, p)\` (\`percentile\`): nearest-rank percentile for p from 1 to 100.
   Return \`null\` (Python: \`None\`) for an empty list. **Do not change** the list you were given.
2. \`errorRate(results)\` (\`error_rate\`): the percentage of results with \`ok\` false, rounded to 2 decimals.
   0 for an empty list. 1 failure in 8 is \`12.5\`, 1 in 3 is \`33.33\`.
3. \`checkSla(results, maxP95, maxErrorRate)\` (\`check_sla(results, max_p95, max_error_rate)\`) returns:

\`\`\`javascript
{ passed: false, p95: 900, errorRate: 5, problems: ['p95'] }
\`\`\`
   (Python keys: \`"passed"\`, \`"p95"\`, \`"error_rate"\`, \`"problems"\`.)
   \`p95\` is the p95 of all the \`ms\` values. Add \`'p95'\` to \`problems\` when p95 is **above** maxP95, then
   \`'error rate'\` when the error rate is **above** maxErrorRate. Exactly on the limit passes.
   \`passed\` is true when there are no problems.

## A JavaScript trap
\`[5, 1000, 40].sort()\` gives \`[1000, 40, 5]\`: by default JavaScript sorts **as text**!
Sort numbers with \`[...values].sort((a, b) => a - b)\`; the \`[...values]\` copy keeps the original unchanged.
(Python: \`sorted(values)\` returns a sorted copy.)`,
      hints: [
        'Percentile: sort a copy, then `rank = Math.ceil(p * values.length / 100)` (Python: `math.ceil(p * len(values) / 100)` after `import math`) and return `sorted[rank - 1]`, because lists start at index 0.',
        'Error rate: count the results whose ok is false, then `failed * 100 / results.length`. Round with `Math.round(rate * 100) / 100` (Python: `round(rate, 2)`).',
        'checkSla: compute `p95 = percentile(results.map((r) => r.ms), 95)` (Python: `percentile([r["ms"] for r in results], 95)`) and the error rate, then build the problems list with two `if`s using `>` (not `>=`).',
      ],
      starter: {
        javascript: `// Nearest-rank percentile. Returns null for an empty list.
function percentile(values, p) {
  // TODO: sort a COPY of the values as numbers,
  //       rank = ceil(p * n / 100), return the value at that rank (counting from 1)
  return null;
}

// Percentage of results with ok === false, rounded to 2 decimals (0 for no results).
function errorRate(results) {
  // TODO
  return 0;
}

// Checks p95 latency and error rate against the limits.
function checkSla(results, maxP95, maxErrorRate) {
  // TODO: { passed, p95, errorRate, problems } with problems 'p95' and/or 'error rate'
  return { passed: true, p95: null, errorRate: 0, problems: [] };
}

module.exports = { percentile, errorRate, checkSla };
`,
        python: `import math


def percentile(values, p):
    """Nearest-rank percentile. Returns None for an empty list."""
    # TODO: sort a copy of the values,
    #       rank = ceil(p * n / 100), return the value at that rank (counting from 1)
    return None


def error_rate(results):
    """Percentage of results with ok False, rounded to 2 decimals (0 for no results)."""
    # TODO
    return 0


def check_sla(results, max_p95, max_error_rate):
    """Check p95 latency and error rate against the limits."""
    # TODO: {"passed", "p95", "error_rate", "problems"} with problems "p95" and/or "error rate"
    return {"passed": True, "p95": None, "error_rate": 0, "problems": []}
`,
      },
      tests: {
        javascript: `const { percentile, errorRate, checkSla } = require('./solution');

// 20 response times in ms, in the order they arrived. The 2400 ms request failed.
const TIMES = [120, 95, 300, 180, 150, 110, 105, 2400, 130, 140, 125, 160, 170, 90, 100, 115, 135, 145, 155, 900];
const RESULTS = TIMES.map((ms) => ({ ms, ok: ms !== 2400 }));

describe('percentile', () => {
  test('empty list gives null', () => {
    expect(percentile([], 95)).toBeNull();
  });
  test('a single value is every percentile', () => {
    expect(percentile([42], 95)).toBe(42);
    expect(percentile([42], 50)).toBe(42);
  });
  test('p50 of 20 timings is the 10th smallest', () => {
    expect(percentile(TIMES, 50)).toBe(135);
  });
  test('p95 of 20 timings is the 19th smallest', () => {
    expect(percentile(TIMES, 95)).toBe(900);
  });
  test('p100 is the slowest', () => {
    expect(percentile(TIMES, 100)).toBe(2400);
  });
  test('the rank is rounded up', () => {
    const ten = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(percentile(ten, 90)).toBe(9);
    expect(percentile(ten, 91)).toBe(10);
    expect(percentile(ten, 1)).toBe(1);
  });
  test('numbers are sorted as numbers, not as text', () => {
    expect(percentile([5, 1000, 40, 300], 25)).toBe(5);
    expect(percentile([5, 1000, 40, 300], 75)).toBe(300);
  });
  test('the input list is not changed', () => {
    const values = [300, 5, 1000, 40];
    percentile(values, 50);
    expect(values).toEqual([300, 5, 1000, 40]);
  });
});

describe('errorRate', () => {
  test('no results means 0', () => {
    expect(errorRate([])).toBe(0);
  });
  test('all ok means 0', () => {
    expect(errorRate([{ ms: 10, ok: true }, { ms: 20, ok: true }])).toBe(0);
  });
  test('1 failure in 20 is 5 percent', () => {
    expect(errorRate(RESULTS)).toBe(5);
  });
  test('1 failure in 8 is 12.5 percent', () => {
    const results = Array.from({ length: 8 }, (_, i) => ({ ms: 100, ok: i !== 3 }));
    expect(errorRate(results)).toBe(12.5);
  });
  test('1 failure in 3 is rounded to 33.33', () => {
    expect(errorRate([{ ms: 1, ok: false }, { ms: 2, ok: true }, { ms: 3, ok: true }])).toBe(33.33);
  });
  test('all failed is 100', () => {
    expect(errorRate([{ ms: 1, ok: false }, { ms: 2, ok: false }])).toBe(100);
  });
});

describe('checkSla', () => {
  test('exactly on both limits passes', () => {
    expect(checkSla(RESULTS, 900, 5)).toEqual({ passed: true, p95: 900, errorRate: 5, problems: [] });
  });
  test('p95 above the limit fails', () => {
    expect(checkSla(RESULTS, 899, 5)).toEqual({ passed: false, p95: 900, errorRate: 5, problems: ['p95'] });
  });
  test('error rate above the limit fails', () => {
    expect(checkSla(RESULTS, 900, 4.99)).toEqual({ passed: false, p95: 900, errorRate: 5, problems: ['error rate'] });
  });
  test('both problems are reported in order', () => {
    expect(checkSla(RESULTS, 800, 1)).toEqual({ passed: false, p95: 900, errorRate: 5, problems: ['p95', 'error rate'] });
  });
  test('a fast, healthy run passes', () => {
    const fast = [{ ms: 50, ok: true }, { ms: 70, ok: true }, { ms: 60, ok: true }];
    expect(checkSla(fast, 100, 0)).toEqual({ passed: true, p95: 70, errorRate: 0, problems: [] });
  });
});
`,
        python: `from solution import percentile, error_rate, check_sla

# 20 response times in ms, in the order they arrived. The 2400 ms request failed.
TIMES = [120, 95, 300, 180, 150, 110, 105, 2400, 130, 140, 125, 160, 170, 90, 100, 115, 135, 145, 155, 900]
RESULTS = [{"ms": ms, "ok": ms != 2400} for ms in TIMES]


def test_empty_list_gives_none():
    assert percentile([], 95) is None


def test_a_single_value_is_every_percentile():
    assert percentile([42], 95) == 42
    assert percentile([42], 50) == 42


def test_p50_of_20_timings_is_the_10th_smallest():
    assert percentile(TIMES, 50) == 135


def test_p95_of_20_timings_is_the_19th_smallest():
    assert percentile(TIMES, 95) == 900


def test_p100_is_the_slowest():
    assert percentile(TIMES, 100) == 2400


def test_the_rank_is_rounded_up():
    ten = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    assert percentile(ten, 90) == 9
    assert percentile(ten, 91) == 10
    assert percentile(ten, 1) == 1


def test_numbers_are_sorted_as_numbers():
    assert percentile([5, 1000, 40, 300], 25) == 5
    assert percentile([5, 1000, 40, 300], 75) == 300


def test_the_input_list_is_not_changed():
    values = [300, 5, 1000, 40]
    percentile(values, 50)
    assert values == [300, 5, 1000, 40]


def test_no_results_means_zero_errors():
    assert error_rate([]) == 0


def test_all_ok_means_zero_errors():
    assert error_rate([{"ms": 10, "ok": True}, {"ms": 20, "ok": True}]) == 0


def test_1_failure_in_20_is_5_percent():
    assert error_rate(RESULTS) == 5


def test_1_failure_in_8_is_12_5_percent():
    results = [{"ms": 100, "ok": i != 3} for i in range(8)]
    assert error_rate(results) == 12.5


def test_1_failure_in_3_is_rounded_to_33_33():
    assert error_rate([{"ms": 1, "ok": False}, {"ms": 2, "ok": True}, {"ms": 3, "ok": True}]) == 33.33


def test_all_failed_is_100():
    assert error_rate([{"ms": 1, "ok": False}, {"ms": 2, "ok": False}]) == 100


def test_exactly_on_both_limits_passes():
    assert check_sla(RESULTS, 900, 5) == {"passed": True, "p95": 900, "error_rate": 5, "problems": []}


def test_p95_above_the_limit_fails():
    assert check_sla(RESULTS, 899, 5) == {"passed": False, "p95": 900, "error_rate": 5, "problems": ["p95"]}


def test_error_rate_above_the_limit_fails():
    assert check_sla(RESULTS, 900, 4.99) == {"passed": False, "p95": 900, "error_rate": 5, "problems": ["error rate"]}


def test_both_problems_are_reported_in_order():
    assert check_sla(RESULTS, 800, 1) == {"passed": False, "p95": 900, "error_rate": 5, "problems": ["p95", "error rate"]}


def test_a_fast_healthy_run_passes():
    fast = [{"ms": 50, "ok": True}, {"ms": 70, "ok": True}, {"ms": 60, "ok": True}]
    assert check_sla(fast, 100, 0) == {"passed": True, "p95": 70, "error_rate": 0, "problems": []}
`,
      },
      solution: {
        javascript: `// Nearest-rank percentile. Returns null for an empty list.
function percentile(values, p) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(1, Math.ceil((p * sorted.length) / 100));
  return sorted[rank - 1];
}

// Percentage of results with ok === false, rounded to 2 decimals (0 for no results).
function errorRate(results) {
  if (results.length === 0) return 0;
  const failed = results.filter((r) => !r.ok).length;
  const rate = (failed * 100) / results.length;
  return Math.round(rate * 100) / 100;
}

// Checks p95 latency and error rate against the limits.
function checkSla(results, maxP95, maxErrorRate) {
  const p95 = percentile(results.map((r) => r.ms), 95);
  const rate = errorRate(results);
  const problems = [];
  if (p95 > maxP95) problems.push('p95');
  if (rate > maxErrorRate) problems.push('error rate');
  return { passed: problems.length === 0, p95, errorRate: rate, problems };
}

module.exports = { percentile, errorRate, checkSla };
`,
        python: `import math


def percentile(values, p):
    """Nearest-rank percentile. Returns None for an empty list."""
    if not values:
        return None
    ordered = sorted(values)
    rank = max(1, math.ceil(p * len(ordered) / 100))
    return ordered[rank - 1]


def error_rate(results):
    """Percentage of results with ok False, rounded to 2 decimals (0 for no results)."""
    if not results:
        return 0
    failed = len([r for r in results if not r["ok"]])
    return round(failed * 100 / len(results), 2)


def check_sla(results, max_p95, max_error_rate):
    """Check p95 latency and error rate against the limits."""
    p95 = percentile([r["ms"] for r in results], 95)
    rate = error_rate(results)
    problems = []
    if p95 > max_p95:
        problems.append("p95")
    if rate > max_error_rate:
        problems.append("error rate")
    return {"passed": not problems, "p95": p95, "error_rate": rate, "problems": problems}
`,
      },
    },

    {
      id: 'xss-escaping',
      title: 'Security: Escaping and Reflected Payloads',
      kind: 'implement',
      difficulty: 'hard',
      concept: 'security',
      blurb: 'Learn the OWASP basics, then build an HTML escaper and a scanner that finds unescaped payloads.',
      instructions: `# Security: Escaping and Reflected Payloads

Security testing is not only for specialists. Many serious holes are found by testers who simply type
unexpected input and look closely at what comes back. **Only test systems you are allowed to test.**

## The OWASP Top 10
The **OWASP Top 10** lists the most common web application risks. A few every tester should know:

| Risk | What it looks like | How to test |
|---|---|---|
| Broken access control | User A can read or change user B's data | Swap ids in URLs and requests; call admin endpoints as a normal user |
| Injection (SQL and others) | Input becomes part of a database query | Inputs like \`' OR '1'='1\`; watch for errors or "too much" data |
| Cross-site scripting (XSS) | Input becomes part of the page as HTML or script | Inputs like \`<script>alert(1)</script>\`; does it run? |
| Authentication failures | Unlimited password guesses, weak passwords, sessions that never end | Many wrong logins; logout; expired tokens |
| Security misconfiguration | Stack traces, default passwords, debug pages in production | Read error responses and headers |

## SQL injection in one picture
The code builds a query by gluing text together:

\`\`\`text
SELECT * FROM users WHERE email = '<input>' AND password = '<input>'
\`\`\`

With the email \`' OR '1'='1' --\` the query becomes "...WHERE email = '' OR '1'='1' --..." and the rest is a comment:
it matches every user. The fix is **parameterized queries**, where input is never treated as code.

## XSS and escaping
If a search page shows "You searched for: <your text>" and puts the text into the HTML **as is**, then searching for
\`<script>alert(1)</script>\` runs a script in the victim's browser. The fix is **output escaping**: characters with a
special meaning in HTML are replaced by safe entities, so the browser shows them as text.

| Character | Becomes |
|---|---|
| \`&\` | \`&amp;\` (always first, or you escape your own escapes) |
| \`<\` | \`&lt;\` |
| \`>\` | \`&gt;\` |
| \`"\` | \`&quot;\` |
| \`'\` | \`&#39;\` |

A tester checks this by sending payloads and looking at the **raw HTML** that comes back (DevTools, Network, Response).
If the payload is there unchanged, the page is vulnerable.

## Your task
Implement three functions (Python names in brackets):

1. \`escapeHtml(text)\` (\`escape_html\`): escape the five characters from the table.
   \`escapeHtml('<b>Tom & Jerry</b>')\` returns \`'&lt;b&gt;Tom &amp; Jerry&lt;/b&gt;'\`.
   (Python: do not use \`html.escape\`: it writes \`&#x27;\` for \`'\`, and here the expected form is \`&#39;\`.)
2. \`isReflectedUnsafely(html, payload)\` (\`is_reflected_unsafely\`): true when the payload contains at least one of
   \`<\`, \`>\`, \`"\` or \`'\` **and** appears unchanged somewhere in \`html\`. A payload without those characters
   (like \`shoes\`) has nothing to escape, so it is never unsafe.
3. \`findUnsafePayloads(render, payloads)\` (\`find_unsafe_payloads\`): \`render\` is a function that takes user input and
   returns the HTML of the page, like the app under test would. Call it with every payload and return the payloads
   that are reflected unsafely, in their original order.`,
      hints: [
        'escapeHtml: chain replacements, `&` first. JavaScript: `text.replaceAll(\'&\', \'&amp;\').replaceAll(\'<\', \'&lt;\')...` (Python: `text.replace("&", "&amp;").replace("<", "&lt;")...`).',
        'isReflectedUnsafely: first check whether the payload contains any special character (JavaScript: `[\'<\', \'>\', \'"\', "\'"].some((ch) => payload.includes(ch))`, Python: `any(ch in payload for ch in "<>\\"\'")`), then whether `html.includes(payload)` (Python: `payload in html`).',
        'findUnsafePayloads: JavaScript `payloads.filter((p) => isReflectedUnsafely(render(p), p))`. Python: `[p for p in payloads if is_reflected_unsafely(render(p), p)]`.',
      ],
      starter: {
        javascript: `// Escapes & < > " ' so the text is shown as text inside HTML.
function escapeHtml(text) {
  // TODO: replace & first, then < > " '
  return text;
}

// True when the payload has a special character and appears unchanged in the HTML.
function isReflectedUnsafely(html, payload) {
  // TODO
  return false;
}

// Sends every payload through render() and returns those that come back unescaped.
function findUnsafePayloads(render, payloads) {
  // TODO
  return [];
}

module.exports = { escapeHtml, isReflectedUnsafely, findUnsafePayloads };
`,
        python: `def escape_html(text):
    """Escape & < > " ' so the text is shown as text inside HTML."""
    # TODO: replace & first, then < > " '
    return text


def is_reflected_unsafely(html, payload):
    """True when the payload has a special character and appears unchanged in the HTML."""
    # TODO
    return False


def find_unsafe_payloads(render, payloads):
    """Send every payload through render() and return those that come back unescaped."""
    # TODO
    return []
`,
      },
      tests: {
        javascript: `const { escapeHtml, isReflectedUnsafely, findUnsafePayloads } = require('./solution');

// Three versions of a search page, like the app under test could render it.
function properEscape(text) {
  return text.split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;')
    .split('"').join('&quot;').split("'").join('&#39;');
}
const safePage = (q) => '<p>You searched for: ' + properEscape(q) + '</p>';
const rawPage = (q) => '<p>You searched for: ' + q + '</p>';
// Escapes < and > only, then puts the input into an attribute.
const attributePage = (q) => '<input name="q" value="' + q.split('<').join('&lt;').split('>').join('&gt;') + '">';

const SCRIPT = '<script>alert(1)</script>';
const ATTRIBUTE_BREAKOUT = '" onfocus="alert(1)" autofocus="';
const PAYLOADS = [SCRIPT, ATTRIBUTE_BREAKOUT, 'shoes'];

describe('escapeHtml', () => {
  test('plain text is unchanged', () => {
    expect(escapeHtml('Hello tester')).toBe('Hello tester');
  });
  test('empty text stays empty', () => {
    expect(escapeHtml('')).toBe('');
  });
  test('angle brackets', () => {
    expect(escapeHtml('<b>')).toBe('&lt;b&gt;');
  });
  test('ampersand', () => {
    expect(escapeHtml('Tom & Jerry')).toBe('Tom &amp; Jerry');
  });
  test('& is escaped first (no double escaping)', () => {
    expect(escapeHtml('a < b')).toBe('a &lt; b');
  });
  test('double quotes', () => {
    expect(escapeHtml('say "hi"')).toBe('say &quot;hi&quot;');
  });
  test('single quotes', () => {
    expect(escapeHtml("it's")).toBe('it&#39;s');
  });
  test('a full XSS payload', () => {
    expect(escapeHtml('<img src=x onerror="alert(\\'x\\')">'))
      .toBe('&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;');
  });
  test('every occurrence is escaped', () => {
    expect(escapeHtml('<<>>')).toBe('&lt;&lt;&gt;&gt;');
  });
});

describe('isReflectedUnsafely', () => {
  test('a raw script tag in the page is unsafe', () => {
    expect(isReflectedUnsafely(rawPage(SCRIPT), SCRIPT)).toBe(true);
  });
  test('an escaped script tag is safe', () => {
    expect(isReflectedUnsafely(safePage(SCRIPT), SCRIPT)).toBe(false);
  });
  test('a payload that is not in the page at all is safe', () => {
    expect(isReflectedUnsafely('<p>No results</p>', SCRIPT)).toBe(false);
  });
  test('a payload without special characters is never unsafe', () => {
    expect(isReflectedUnsafely(rawPage('shoes'), 'shoes')).toBe(false);
  });
  test('a raw quote is enough to be unsafe', () => {
    expect(isReflectedUnsafely(attributePage(ATTRIBUTE_BREAKOUT), ATTRIBUTE_BREAKOUT)).toBe(true);
  });
  test('a partly escaped payload does not appear unchanged', () => {
    expect(isReflectedUnsafely('<p>&lt;b></p>', '<b>')).toBe(false);
  });
});

describe('findUnsafePayloads', () => {
  test('a page that escapes everything is safe', () => {
    expect(findUnsafePayloads(safePage, PAYLOADS)).toEqual([]);
  });
  test('a page that escapes nothing fails every dangerous payload', () => {
    expect(findUnsafePayloads(rawPage, PAYLOADS)).toEqual([SCRIPT, ATTRIBUTE_BREAKOUT]);
  });
  test('escaping only < and > is not enough inside an attribute', () => {
    expect(findUnsafePayloads(attributePage, PAYLOADS)).toEqual([ATTRIBUTE_BREAKOUT]);
  });
  test('the original order is kept', () => {
    expect(findUnsafePayloads(rawPage, [ATTRIBUTE_BREAKOUT, 'shoes', SCRIPT])).toEqual([ATTRIBUTE_BREAKOUT, SCRIPT]);
  });
  test('render is called with every payload', () => {
    const seen = [];
    findUnsafePayloads((q) => { seen.push(q); return safePage(q); }, PAYLOADS);
    expect(seen).toEqual(PAYLOADS);
  });
  test('no payloads, no findings', () => {
    expect(findUnsafePayloads(rawPage, [])).toEqual([]);
  });
});
`,
        python: `from solution import escape_html, is_reflected_unsafely, find_unsafe_payloads


# Three versions of a search page, like the app under test could render it.
def proper_escape(text):
    return (text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;").replace("'", "&#39;"))


def safe_page(q):
    return "<p>You searched for: " + proper_escape(q) + "</p>"


def raw_page(q):
    return "<p>You searched for: " + q + "</p>"


def attribute_page(q):
    """Escapes < and > only, then puts the input into an attribute."""
    return '<input name="q" value="' + q.replace("<", "&lt;").replace(">", "&gt;") + '">'


SCRIPT = "<script>alert(1)</script>"
ATTRIBUTE_BREAKOUT = '" onfocus="alert(1)" autofocus="'
PAYLOADS = [SCRIPT, ATTRIBUTE_BREAKOUT, "shoes"]


def test_plain_text_is_unchanged():
    assert escape_html("Hello tester") == "Hello tester"


def test_empty_text_stays_empty():
    assert escape_html("") == ""


def test_angle_brackets():
    assert escape_html("<b>") == "&lt;b&gt;"


def test_ampersand():
    assert escape_html("Tom & Jerry") == "Tom &amp; Jerry"


def test_ampersand_is_escaped_first():
    assert escape_html("a < b") == "a &lt; b"


def test_double_quotes():
    assert escape_html('say "hi"') == "say &quot;hi&quot;"


def test_single_quotes():
    assert escape_html("it's") == "it&#39;s"


def test_a_full_xss_payload():
    assert escape_html("<img src=x onerror=\\"alert('x')\\">") == "&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;"


def test_every_occurrence_is_escaped():
    assert escape_html("<<>>") == "&lt;&lt;&gt;&gt;"


def test_raw_script_tag_is_unsafe():
    assert is_reflected_unsafely(raw_page(SCRIPT), SCRIPT) is True


def test_escaped_script_tag_is_safe():
    assert is_reflected_unsafely(safe_page(SCRIPT), SCRIPT) is False


def test_payload_not_in_the_page_is_safe():
    assert is_reflected_unsafely("<p>No results</p>", SCRIPT) is False


def test_payload_without_special_characters_is_never_unsafe():
    assert is_reflected_unsafely(raw_page("shoes"), "shoes") is False


def test_a_raw_quote_is_enough_to_be_unsafe():
    assert is_reflected_unsafely(attribute_page(ATTRIBUTE_BREAKOUT), ATTRIBUTE_BREAKOUT) is True


def test_partly_escaped_payload_does_not_appear_unchanged():
    assert is_reflected_unsafely("<p>&lt;b></p>", "<b>") is False


def test_page_that_escapes_everything_is_safe():
    assert find_unsafe_payloads(safe_page, PAYLOADS) == []


def test_page_that_escapes_nothing_fails_every_dangerous_payload():
    assert find_unsafe_payloads(raw_page, PAYLOADS) == [SCRIPT, ATTRIBUTE_BREAKOUT]


def test_escaping_only_angle_brackets_is_not_enough_in_an_attribute():
    assert find_unsafe_payloads(attribute_page, PAYLOADS) == [ATTRIBUTE_BREAKOUT]


def test_the_original_order_is_kept():
    assert find_unsafe_payloads(raw_page, [ATTRIBUTE_BREAKOUT, "shoes", SCRIPT]) == [ATTRIBUTE_BREAKOUT, SCRIPT]


def test_render_is_called_with_every_payload():
    seen = []

    def spy(q):
        seen.append(q)
        return safe_page(q)

    find_unsafe_payloads(spy, PAYLOADS)
    assert seen == PAYLOADS


def test_no_payloads_no_findings():
    assert find_unsafe_payloads(raw_page, []) == []
`,
      },
      solution: {
        javascript: `// Escapes & < > " ' so the text is shown as text inside HTML.
function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const SPECIAL = ['<', '>', '"', "'"];

// True when the payload has a special character and appears unchanged in the HTML.
function isReflectedUnsafely(html, payload) {
  const hasSpecial = SPECIAL.some((ch) => payload.includes(ch));
  return hasSpecial && html.includes(payload);
}

// Sends every payload through render() and returns those that come back unescaped.
function findUnsafePayloads(render, payloads) {
  return payloads.filter((p) => isReflectedUnsafely(render(p), p));
}

module.exports = { escapeHtml, isReflectedUnsafely, findUnsafePayloads };
`,
        python: `SPECIAL = ("<", ">", '"', "'")


def escape_html(text):
    """Escape & < > " ' so the text is shown as text inside HTML."""
    return (text.replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace('"', "&quot;")
            .replace("'", "&#39;"))


def is_reflected_unsafely(html, payload):
    """True when the payload has a special character and appears unchanged in the HTML."""
    has_special = any(ch in payload for ch in SPECIAL)
    return has_special and payload in html


def find_unsafe_payloads(render, payloads):
    """Send every payload through render() and return those that come back unescaped."""
    return [p for p in payloads if is_reflected_unsafely(render(p), p)]
`,
      },
    },

    quiz({
      id: 'docker-and-devices',
      title: 'Docker, Browsers and Devices',
      difficulty: 'hard',
      concept: 'environments',
      blurb: 'Run test environments in containers, and decide which browsers and devices to test on.',
      instructions: `# Docker, Browsers and Devices

## "It works on my machine"
Bugs often depend on the environment: a different database version, a missing setting, another browser.
Testers need environments that are **the same every time** and test on the platforms real users have.

## Docker in five minutes
- An **image** is a read-only package: an app plus everything it needs (runtime, libraries, settings).
- A **container** is a running (or stopped) instance of an image. You can start many containers from one image.
- A **Dockerfile** is the recipe to build an image; **Docker Compose** starts several containers together.

\`\`\`shell
docker run -d -p 8080:3000 shop-app:1.4   # start in the background; host port 8080 -> container port 3000
docker ps                                 # list running containers
docker logs <container>                   # what the container printed
docker exec -it <container> sh            # open a shell inside it
docker compose up -d                      # start everything in docker-compose.yml
docker compose down                       # stop and remove it again
\`\`\`

\`\`\`yaml
# docker-compose.yml
services:
  app:
    image: shop-app:1.4
    ports:
      - "8080:3000"
    environment:
      DATABASE_URL: postgres://shop:shop@db:5432/shop
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: shop
\`\`\`

With this file every tester and every CI run gets the same app version with the same PostgreSQL version, from scratch.
Playwright even ships an official image with all browsers installed, so tests run identically everywhere.

## Compatibility testing
You cannot test every combination, so let **data** decide: analytics show which browsers, systems and screen sizes your users have.

| Dimension | Examples |
|---|---|
| Browser engines | Chromium (Chrome, Edge), Firefox (Gecko), Safari (WebKit) |
| Operating systems | Windows, macOS, Android, iOS |
| Screen sizes | Phone, tablet, laptop, large monitor; portrait and landscape |
| Network | Fast Wi-Fi, slow mobile data, offline |

Chrome and Edge share the Chromium engine, so they behave alike. Safari, and every browser on an iPhone, uses WebKit:
always include it if you have iPhone users.

## Mobile-specific risks
Touch instead of mouse (no hover), small tap targets, rotating the screen, the on-screen keyboard covering fields,
slow or lost connections, interruptions (calls, notifications, switching apps), and permissions (camera, location).
Emulators and DevTools device mode are great for quick checks, but **real devices** catch what emulators miss.

## Your task
Answer the scenario questions.`,
      hints: QUIZ_HINTS,
      questions: [
        {
          q: 'What is the difference between a Docker **image** and a **container**?',
          options: [
            'An image is a read-only package; a container is a running (or stopped) instance created from it',
            'They are two names for the same thing',
            'A container is the recipe file that describes how to build an image',
            'An image is a full virtual machine with its own operating system kernel',
          ],
          answer: 0,
          why: 'Think of the image as a class and the container as an object. You can start ten identical containers from one image, throw them away and start fresh: perfect for clean test environments. The recipe is the Dockerfile.',
          hint: 'Which one can you start several copies of?',
        },
        {
          q: 'A developer started the app with this command. Which address do you open in your browser?',
          code: 'docker run -d -p 8080:3000 shop-app:1.4',
          codeLang: 'shell',
          options: [
            'http://localhost:8080, because host port 8080 is forwarded to port 3000 inside the container',
            'http://localhost:3000',
            'http://shop-app:1.4',
            'None: a container cannot be reached from the host',
          ],
          answer: 0,
          why: 'The `-p` option is `host:container`. The app listens on 3000 inside the container, and Docker forwards your machine\'s port 8080 to it. Mixing up the two sides is a classic "the app does not start" false alarm.',
          hint: 'In -p, which side of the colon is your own machine?',
        },
        {
          q: 'Your team adds the `docker-compose.yml` from the lesson to the test repository. What does `docker compose up -d` give testers? Select all that apply.',
          options: [
            'The app and a PostgreSQL 16 database start together, with the same versions on every machine and in CI',
            'The containers run in the background (-d means detached)',
            'A clean environment that can be thrown away with docker compose down and recreated',
            'Automatically written tests for the app',
          ],
          answer: [0, 1, 2],
          why: 'Compose gives everyone the same, reproducible environment in one command. It runs software; it does not write tests.',
          hint: 'Docker runs software. Does it also create test cases?',
        },
        {
          q: 'The API container starts and stops again after a few seconds. Which command shows what it printed before it stopped?',
          options: ['docker logs <container>', 'docker images', 'docker pull shop-app:1.4', 'docker compose down'],
          answer: 0,
          why: '`docker logs` shows the output of a container, even a stopped one (find it with `docker ps -a`). Often it is a missing environment variable or a database that is not reachable yet.',
          hint: 'You want to read the output of a container.',
        },
        {
          q: 'Analytics: 62% Chrome on desktop, 24% Safari on iPhone, 9% Edge, 5% Firefox. You have time for two full regression runs. Which two?',
          options: [
            'Chrome on desktop and Safari on an iPhone',
            'Edge and Firefox',
            'Chrome and Edge',
            'Firefox and Safari on a Mac',
          ],
          answer: 0,
          why: 'Those two cover 86% of users and the two most important engines (Chromium and mobile WebKit). Chrome plus Edge would test the same engine twice and ignore a quarter of your users.',
          hint: 'Cover the most users and different browser engines.',
        },
        {
          q: 'Which are mobile-specific things worth testing that a desktop browser run would miss? Select all that apply.',
          options: [
            'A slow or dropped connection (mobile data, going offline in a tunnel)',
            'Rotating the screen while filling in a form',
            'Interruptions: an incoming call or switching apps in the middle of a payment',
            'Buttons that are too small or too close together to tap reliably',
            'The text inside the page\'s title tag',
          ],
          answer: [0, 1, 2, 3],
          why: 'Network, rotation, interruptions and touch are where mobile apps break. The page title is the same on every device, so a desktop run already covers it.',
          hint: 'Which option is the same on every device?',
        },
        {
          q: 'In Chrome DevTools device mode the page looks fine at iPhone size, but a customer on a real iPhone sends a screenshot of a broken layout. How can both be true?',
          options: [
            'Device mode only emulates screen size, touch and user agent inside Chromium; a real iPhone renders with WebKit, which can behave differently',
            'DevTools device mode is always wrong',
            'The customer edited the screenshot',
            'iPhones do not support CSS',
          ],
          answer: 0,
          why: 'Emulation changes the viewport, not the engine. Reproduce on a real device, a device cloud, or at least WebKit (Playwright can run WebKit), and note the exact device and iOS version in the bug report.',
          hint: 'Which browser engine runs inside Chrome, and which one on an iPhone?',
        },
      ],
    }),

    {
      id: 'contrast-checker',
      title: 'Accessibility: Colour Contrast Checker',
      kind: 'implement',
      difficulty: 'hard',
      concept: 'accessibility',
      blurb: 'Learn the basics of accessibility testing, then compute WCAG contrast ratios and levels.',
      instructions: `# Accessibility: Colour Contrast Checker

About one in six people lives with a disability. **Accessibility** (a11y) means everyone can use the product:
people who use a screen reader, only a keyboard, zoom, captions, or who see colours differently.
In many countries it is also a legal requirement.

## WCAG
The **Web Content Accessibility Guidelines** (WCAG 2.2) have levels **A**, **AA** and **AAA**; most laws and
companies aim for **AA**. Its principles spell **POUR**: Perceivable, Operable, Understandable, Robust.

## Quick checks every tester can do
| Check | How |
|---|---|
| Keyboard only | Unplug the mouse. Can you reach and use everything with Tab, Shift+Tab, Enter, Space and arrows? Is the focus always visible? Do you ever get trapped? |
| Images | Meaningful images need an \`alt\` text that says what they show; decorative ones get \`alt=""\` |
| Forms | Every field has a visible \`<label>\`; errors are announced in text, not only shown in red |
| Structure | One \`h1\`, headings in order, real \`<button>\` and \`<a>\` elements |
| ARIA | Native HTML first. ARIA only fills gaps, like \`aria-label="Close"\` on an icon-only button |
| Zoom | 200% zoom: nothing cut off or overlapping |
| Screen reader | NVDA (Windows) or VoiceOver (Mac, iPhone): does it announce what you see? |
| Contrast | Text must stand out from its background, see below |

Automatic tools such as **axe** or **Lighthouse** find about a third of the problems. The rest needs a human.

## Contrast ratio
WCAG measures contrast as a ratio from **1:1** (same colour) to **21:1** (black on white).

| Text | AA needs | AAA needs |
|---|---|---|
| Normal text | 4.5 or more | 7 or more |
| Large text (24px, or 18.66px bold) | 3 or more | 4.5 or more |

The popular grey \`#777777\` on white is 4.48: it **fails** AA for normal text. \`#767676\` is 4.54 and passes.

## How the ratio is computed
1. Split \`#RRGGBB\` into three numbers from 0 to 255 (\`#1A2B3C\` is 26, 43, 60). The short form \`#abc\` means \`#aabbcc\`.
2. For each channel: \`s = value / 255\`, then \`s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4\`.
3. Luminance \`L = 0.2126 * R + 0.7152 * G + 0.0722 * B\` (using the channel results).
4. Ratio \`= (lighter L + 0.05) / (darker L + 0.05)\`, rounded to 2 decimals.

## Your task
Implement three functions (Python names in brackets):

1. \`hexToRgb(hex)\` (\`hex_to_rgb\`): \`'#1A2B3C'\` gives \`[26, 43, 60]\` (Python: the tuple \`(26, 43, 60)\`).
   Upper or lower case, 6 or 3 digits after \`#\`. Anything else (no \`#\`, wrong length, a letter after f)
   must throw an Error (Python: raise \`ValueError\`).
2. \`contrastRatio(hex1, hex2)\` (\`contrast_ratio\`): the ratio rounded to 2 decimals, in either order.
3. \`wcagLevel(ratio, largeText)\` (\`wcag_level(ratio, large_text)\`): \`'AAA'\`, \`'AA'\` or \`'fail'\` using the table.`,
      hints: [
        'hexToRgb: check the format with a regular expression like `/^#([0-9a-f]{3}|[0-9a-f]{6})$/i` (Python: check `startswith("#")`, the length, and that every digit is in "0123456789abcdefABCDEF"). Turn "ab" into a number with `parseInt("ab", 16)` (Python: `int("ab", 16)`).',
        'For 3 digits, double each one: "abc" becomes "aabbcc". Then read the pairs at positions 0, 2 and 4.',
        'wcagLevel: pick the two limits first: `const aa = largeText ? 3 : 4.5; const aaa = largeText ? 4.5 : 7;` (Python: `aa = 3 if large_text else 4.5`), then `if ratio >= aaa` return "AAA", `if ratio >= aa` return "AA", otherwise "fail".',
      ],
      starter: {
        javascript: `// '#1A2B3C' -> [26, 43, 60]. Also accepts '#abc'. Throws an Error for anything else.
function hexToRgb(hex) {
  // TODO
  return [0, 0, 0];
}

// WCAG contrast ratio of two colours, rounded to 2 decimals (1 to 21).
function contrastRatio(hex1, hex2) {
  // TODO: luminance of each colour, then (lighter + 0.05) / (darker + 0.05)
  return 1;
}

// 'AAA', 'AA' or 'fail' for normal or large text.
function wcagLevel(ratio, largeText) {
  // TODO
  return 'fail';
}

module.exports = { hexToRgb, contrastRatio, wcagLevel };
`,
        python: `def hex_to_rgb(hex_color):
    """'#1A2B3C' -> (26, 43, 60). Also accepts '#abc'. Raises ValueError for anything else."""
    # TODO
    return (0, 0, 0)


def contrast_ratio(hex1, hex2):
    """WCAG contrast ratio of two colours, rounded to 2 decimals (1 to 21)."""
    # TODO: luminance of each colour, then (lighter + 0.05) / (darker + 0.05)
    return 1


def wcag_level(ratio, large_text):
    """'AAA', 'AA' or 'fail' for normal or large text."""
    # TODO
    return "fail"
`,
      },
      tests: {
        javascript: `const { hexToRgb, contrastRatio, wcagLevel } = require('./solution');

describe('hexToRgb', () => {
  test('upper-case hex', () => {
    expect(hexToRgb('#1A2B3C')).toEqual([26, 43, 60]);
  });
  test('lower-case hex', () => {
    expect(hexToRgb('#0ea5e9')).toEqual([14, 165, 233]);
  });
  test('black and white', () => {
    expect(hexToRgb('#000000')).toEqual([0, 0, 0]);
    expect(hexToRgb('#FFFFFF')).toEqual([255, 255, 255]);
  });
  test('short form #abc means #aabbcc', () => {
    expect(hexToRgb('#abc')).toEqual([170, 187, 204]);
    expect(hexToRgb('#FFF')).toEqual([255, 255, 255]);
  });
  test('missing # is rejected', () => {
    expect(() => hexToRgb('1A2B3C')).toThrow();
  });
  test('wrong length is rejected', () => {
    expect(() => hexToRgb('#12345')).toThrow();
    expect(() => hexToRgb('#1234567')).toThrow();
  });
  test('letters after f are rejected', () => {
    expect(() => hexToRgb('#12345g')).toThrow();
  });
  test('empty text is rejected', () => {
    expect(() => hexToRgb('')).toThrow();
  });
});

describe('contrastRatio', () => {
  test('black on white is 21', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 2);
  });
  test('the order of the colours does not matter', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 2);
  });
  test('the same colour twice is 1', () => {
    expect(contrastRatio('#0EA5E9', '#0ea5e9')).toBeCloseTo(1, 2);
  });
  test('#777777 on white is 4.48', () => {
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
  test('#767676 on white is 4.54', () => {
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
  });
  test('short form works too', () => {
    expect(contrastRatio('#595959', '#fff')).toBeCloseTo(7, 2);
  });
  test('light blue on white is only 2.77', () => {
    expect(contrastRatio('#0EA5E9', '#ffffff')).toBeCloseTo(2.77, 2);
  });
  test('a dark colour on light grey', () => {
    expect(contrastRatio('#1a2b3c', '#f0f0f0')).toBeCloseTo(12.67, 2);
  });
});

describe('wcagLevel', () => {
  test('normal text', () => {
    expect(wcagLevel(21, false)).toBe('AAA');
    expect(wcagLevel(7, false)).toBe('AAA');
    expect(wcagLevel(6.99, false)).toBe('AA');
    expect(wcagLevel(4.5, false)).toBe('AA');
    expect(wcagLevel(4.48, false)).toBe('fail');
  });
  test('large text', () => {
    expect(wcagLevel(4.5, true)).toBe('AAA');
    expect(wcagLevel(4.49, true)).toBe('AA');
    expect(wcagLevel(3, true)).toBe('AA');
    expect(wcagLevel(2.99, true)).toBe('fail');
  });
  test('grey #777777 fails for normal text but passes AA for large text', () => {
    const ratio = contrastRatio('#777777', '#ffffff');
    expect(wcagLevel(ratio, false)).toBe('fail');
    expect(wcagLevel(ratio, true)).toBe('AA');
  });
});
`,
        python: `import pytest

from solution import hex_to_rgb, contrast_ratio, wcag_level


def test_upper_case_hex():
    assert hex_to_rgb("#1A2B3C") == (26, 43, 60)


def test_lower_case_hex():
    assert hex_to_rgb("#0ea5e9") == (14, 165, 233)


def test_black_and_white():
    assert hex_to_rgb("#000000") == (0, 0, 0)
    assert hex_to_rgb("#FFFFFF") == (255, 255, 255)


def test_short_form():
    assert hex_to_rgb("#abc") == (170, 187, 204)
    assert hex_to_rgb("#FFF") == (255, 255, 255)


@pytest.mark.parametrize("bad", ["1A2B3C", "#12345", "#1234567", "#12345g", ""])
def test_invalid_colours_are_rejected(bad):
    with pytest.raises(ValueError):
        hex_to_rgb(bad)


def test_black_on_white_is_21():
    assert contrast_ratio("#000000", "#ffffff") == pytest.approx(21, abs=0.005)


def test_the_order_of_the_colours_does_not_matter():
    assert contrast_ratio("#ffffff", "#000000") == pytest.approx(21, abs=0.005)


def test_the_same_colour_twice_is_1():
    assert contrast_ratio("#0EA5E9", "#0ea5e9") == pytest.approx(1, abs=0.005)


def test_grey_777777_on_white_is_4_48():
    assert contrast_ratio("#777777", "#ffffff") == pytest.approx(4.48, abs=0.005)


def test_grey_767676_on_white_is_4_54():
    assert contrast_ratio("#767676", "#FFFFFF") == pytest.approx(4.54, abs=0.005)


def test_short_form_works_too():
    assert contrast_ratio("#595959", "#fff") == pytest.approx(7, abs=0.005)


def test_light_blue_on_white_is_only_2_77():
    assert contrast_ratio("#0EA5E9", "#ffffff") == pytest.approx(2.77, abs=0.005)


def test_a_dark_colour_on_light_grey():
    assert contrast_ratio("#1a2b3c", "#f0f0f0") == pytest.approx(12.67, abs=0.005)


def test_normal_text_levels():
    assert wcag_level(21, False) == "AAA"
    assert wcag_level(7, False) == "AAA"
    assert wcag_level(6.99, False) == "AA"
    assert wcag_level(4.5, False) == "AA"
    assert wcag_level(4.48, False) == "fail"


def test_large_text_levels():
    assert wcag_level(4.5, True) == "AAA"
    assert wcag_level(4.49, True) == "AA"
    assert wcag_level(3, True) == "AA"
    assert wcag_level(2.99, True) == "fail"


def test_grey_fails_for_normal_text_but_passes_aa_for_large_text():
    ratio = contrast_ratio("#777777", "#ffffff")
    assert wcag_level(ratio, False) == "fail"
    assert wcag_level(ratio, True) == "AA"
`,
      },
      solution: {
        javascript: `// '#1A2B3C' -> [26, 43, 60]. Also accepts '#abc'. Throws an Error for anything else.
function hexToRgb(hex) {
  if (typeof hex !== 'string' || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) {
    throw new Error(\`invalid colour: \${hex}\`);
  }
  let digits = hex.slice(1);
  if (digits.length === 3) {
    digits = digits.split('').map((d) => d + d).join('');
  }
  return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
}

function channel(value) {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

// WCAG contrast ratio of two colours, rounded to 2 decimals (1 to 21).
function contrastRatio(hex1, hex2) {
  const a = luminance(hex1);
  const b = luminance(hex2);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  return Math.round(ratio * 100) / 100;
}

// 'AAA', 'AA' or 'fail' for normal or large text.
function wcagLevel(ratio, largeText) {
  const aa = largeText ? 3 : 4.5;
  const aaa = largeText ? 4.5 : 7;
  if (ratio >= aaa) return 'AAA';
  if (ratio >= aa) return 'AA';
  return 'fail';
}

module.exports = { hexToRgb, contrastRatio, wcagLevel };
`,
        python: `HEX_DIGITS = "0123456789abcdefABCDEF"


def hex_to_rgb(hex_color):
    """'#1A2B3C' -> (26, 43, 60). Also accepts '#abc'. Raises ValueError for anything else."""
    if not isinstance(hex_color, str) or not hex_color.startswith("#"):
        raise ValueError(f"invalid colour: {hex_color!r}")
    digits = hex_color[1:]
    if len(digits) not in (3, 6) or not all(d in HEX_DIGITS for d in digits):
        raise ValueError(f"invalid colour: {hex_color!r}")
    if len(digits) == 3:
        digits = "".join(d * 2 for d in digits)
    return tuple(int(digits[i:i + 2], 16) for i in (0, 2, 4))


def channel(value):
    s = value / 255
    return s / 12.92 if s <= 0.04045 else ((s + 0.055) / 1.055) ** 2.4


def luminance(hex_color):
    r, g, b = hex_to_rgb(hex_color)
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)


def contrast_ratio(hex1, hex2):
    """WCAG contrast ratio of two colours, rounded to 2 decimals (1 to 21)."""
    a = luminance(hex1)
    b = luminance(hex2)
    ratio = (max(a, b) + 0.05) / (min(a, b) + 0.05)
    return round(ratio, 2)


def wcag_level(ratio, large_text):
    """'AAA', 'AA' or 'fail' for normal or large text."""
    aa = 3 if large_text else 4.5
    aaa = 4.5 if large_text else 7
    if ratio >= aaa:
        return "AAA"
    if ratio >= aa:
        return "AA"
    return "fail"
`,
      },
    },

    quiz({
      id: 'qa-interview',
      title: 'Capstone: The QA Interview',
      difficulty: 'hard',
      concept: 'career',
      blurb: 'Realistic interview questions and on-the-job decisions that pull the whole track together.',
      instructions: `# Capstone: The QA Interview

You made it to the last exercise. This one mixes everything from this track the way a job interview,
or a busy week on a real team, does.

## How interviewers think
Most QA interviews are not about memorised definitions. They want to see **how you think**:

- **Ask before you test.** What does it do, who uses it, what would hurt most if it broke?
- **Think in categories.** Positive, negative, boundaries, security, performance, accessibility, compatibility.
- **Prioritise by risk.** You never have time for everything; say what you would test first and why.
- **Communicate.** A bug nobody understands is a bug nobody fixes. Severity, impact, steps, evidence.
- **Own quality, do not police it.** You give the team the information to decide; you do not block alone.

## A strong answer to "How would you test a login?"
> Positive: valid login, remember me, login after a password reset. Negative: wrong password, unknown user, empty
> fields, very long input, locked account. Security: rate limiting, the same error message for unknown users and wrong
> passwords, an injection attempt, https only, a session cookie with HttpOnly and Secure, logout really ends the session.
> Accessibility: works with the keyboard, labels, error messages announced. Compatibility: the main browsers and a phone.
> Performance: login time under load. And at the API level, the same checks without the UI.

## On the job
Releases happen with known bugs, tests fail for reasons outside the product, and priorities change daily.
The best testers stay calm, gather facts, and make risks visible.

## Your task
Answer the scenario questions. Each one is something you are likely to be asked, or to face, in your first QA job.
Good luck!`,
      hints: QUIZ_HINTS,
      questions: [
        {
          q: 'Interviewer: "How would you test a login API?" Which answer shows the strongest QA thinking?',
          options: [
            'Positive and negative cases (wrong password, unknown user, empty fields, locked account), contract checks, security checks (rate limiting, injection attempts, token expiry, logout) and response time under load',
            'Log in with a valid user and check for status 200',
            'Automate it with Playwright through the UI, since that covers the API too',
            'Ask the developers whether it works',
          ],
          answer: 0,
          why: 'Interviewers look for structure: several categories, negative cases, security and performance. Naming categories first and then concrete examples is a pattern that works for any "how would you test X" question.',
          hint: 'Which answer covers the most categories from the lesson?',
        },
        {
          q: 'Which of these login inputs are **SQL-injection** attempts? Select all that apply.',
          code: `A)  anna.kowalska@example.com
B)  ' OR '1'='1' --
C)  O'Brien
D)  admin'; DROP TABLE users; --
E)  <script>alert(1)</script>`,
          codeLang: 'text',
          options: ['A', 'B', 'C', 'D', 'E'],
          answer: [1, 3],
          why: 'B tries to make the WHERE clause always true and D tries to run a second statement; both close the quote and add SQL. C is a real surname: it must simply work (if it causes an error, that error is itself a hint of injection risk). E is an XSS payload, aimed at the browser, not the database.',
          hint: 'An SQL-injection attempt closes the quote and then adds SQL keywords or operators. Real names can contain apostrophes too.',
        },
        {
          q: 'Marketing plans a flash sale at 9:00: traffic will jump from 200 to 5,000 users within one minute. Which kind of performance test simulates exactly that?',
          options: ['Spike test', 'Soak test', 'Load test at normal traffic', 'Unit test'],
          answer: 0,
          why: 'A spike test applies a sudden jump and checks that autoscaling, queues and caches cope, and that the system recovers afterwards.',
          hint: 'Which test in the performance lesson is about a sudden jump?',
        },
        {
          q: 'In production the API server\'s memory grows slowly, and after about 10 hours it crashes. Which test would most likely have found this before release?',
          options: ['Soak (endurance) test', 'Spike test', 'Smoke test', 'Contrast check'],
          answer: 0,
          why: 'Memory leaks only show up over time. A soak test runs normal traffic for many hours while you watch memory, connections and response times.',
          hint: 'The problem needs hours to appear.',
        },
        {
          q: 'A load test report says this. The SLA is "p95 under 800 ms". What do you report?',
          code: `requests: 120,000   errors: 0.2%
avg: 180 ms   p50: 120 ms   p95: 2,400 ms   p99: 4,900 ms`,
          codeLang: 'text',
          options: [
            'The SLA is not met: about 1 request in 20 takes 2.4 seconds or longer, even though the average looks fine',
            'All good: the average is 180 ms',
            'All good: the median is 120 ms',
            'Only the error rate matters, and 0.2% is fine',
          ],
          answer: 0,
          why: 'Averages and medians hide the slow tail. With p95 at 2,400 ms, thousands of these 120,000 requests were slow. The goal is written in p95 for exactly this reason.',
          hint: 'Which number does the SLA talk about?',
        },
        {
          q: 'You post the comment `<img src=x onerror=alert(1)>` and from then on an alert box pops up for **everyone** who opens the page. What did you find?',
          options: [
            'Stored XSS: high severity, because any script could run in every visitor\'s browser; the output must be escaped',
            'A harmless pop-up glitch',
            'SQL injection',
            'A performance problem',
          ],
          answer: 0,
          why: 'The payload is saved and then served to other users unescaped. Instead of an alert, an attacker could act as the visitor or redirect them anywhere. Report it as high severity with the exact payload and page.',
          hint: 'The payload was saved and runs in other people\'s browsers.',
        },
        {
          q: 'An icon-only button (a trash can) has no text, and a screen reader announces it only as "button". What fix do you suggest?',
          options: [
            'Give it an accessible name, for example aria-label="Delete item" or visually hidden text',
            'Make the icon bigger',
            'Add a tooltip that appears on mouse hover only',
            'Change the icon colour to red',
          ],
          answer: 0,
          why: 'Screen reader users hear the accessible name, not the picture. A hover-only tooltip helps neither keyboard nor screen reader users. Test the fix by listening to it with NVDA or VoiceOver.',
          hint: 'What does a screen reader read out loud?',
        },
        {
          q: 'The release is tomorrow. There are 400 manual test cases and time for about 80. What do you do?',
          options: [
            'Prioritise by risk: core flows such as login, checkout and payment, recently changed areas and past bug hotspots, and tell the team what will not be covered',
            'Run the first 80 test cases in the list',
            'Insist that the release waits until all 400 have run',
            'Skip testing and rely on user feedback',
          ],
          answer: 0,
          why: 'Risk-based testing spends limited time where failures would hurt most or are most likely. Making the uncovered areas visible lets the team accept the remaining risk consciously.',
          hint: 'Where would a failure hurt the business most?',
        },
        {
          q: 'An hour before the release you find a bug. The developer says "it is minor, ship it". What does a good QA engineer do?',
          options: [
            'Report it clearly with its impact and severity, and let the team or product owner make an informed go/no-go decision',
            'Block the release on your own',
            'Say nothing to avoid conflict',
            'Fix the code yourself directly in production',
          ],
          answer: 0,
          why: 'Your job is to make the risk visible and understood, quickly and with facts. The decision belongs to the people accountable for the release, and a known minor bug is often fine to ship with a follow-up ticket.',
          hint: 'Who decides about a release, and what do they need from you?',
        },
        {
          q: 'Interviewer: "A test passes on your machine but fails in CI. What do you do?" Which are sensible first steps? Select all that apply.',
          options: [
            'Read the CI log and download the report or trace artifact',
            'Compare the environments: browser and runtime versions, environment variables, time zone, screen size',
            'Check whether it depends on test data or run order by running it alone and in the full suite',
            'Mark it as skipped forever',
            'Re-run it until it passes and close the ticket',
          ],
          answer: [0, 1, 2],
          why: 'Gather evidence, compare environments, then isolate. Skipping or re-running until green hides the problem, and it might be a real bug that users will hit.',
          hint: 'Which options help you find the cause, and which only make the red go away?',
        },
      ],
    }),
  ],
};
