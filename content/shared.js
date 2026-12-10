'use strict';
/**
 * "Write the tests" exercises are graded with mutation testing: the learner's
 * tests must pass on the correct code AND fail on every hidden buggy copy
 * ("mutant"). Mutants are text replacements applied to the correct code.
 */

// ------------------------------------------------------------------ password rules
const password = {
  app: {
    python: `def is_valid_password(password):
    """A valid password:
    - has 8 to 64 characters (both ends included)
    - contains at least one digit
    - contains at least one uppercase letter
    """
    if len(password) < 8 or len(password) > 64:
        return False
    has_digit = any(ch.isdigit() for ch in password)
    has_upper = any(ch.isupper() for ch in password)
    return has_digit and has_upper
`,
    javascript: `/**
 * A valid password:
 * - has 8 to 64 characters (both ends included)
 * - contains at least one digit
 * - contains at least one uppercase letter
 */
function isValidPassword(password) {
  if (password.length < 8 || password.length > 64) {
    return false;
  }
  const hasDigit = /[0-9]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  return hasDigit && hasUpper;
}

module.exports = { isValidPassword };
`,
    typescript: `/**
 * A valid password:
 * - has 8 to 64 characters (both ends included)
 * - contains at least one digit
 * - contains at least one uppercase letter
 */
export function isValidPassword(password: string): boolean {
  if (password.length < 8 || password.length > 64) {
    return false;
  }
  const hasDigit = /[0-9]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  return hasDigit && hasUpper;
}
`,
  },
  mutants: [
    { title: 'Minimum length is off by one', hint: 'Is a 7-character password rejected? Is an 8-character one accepted?',
      replaceBy: { python: [['len(password) < 8', 'len(password) < 7']], javascript: [['password.length < 8', 'password.length < 7']], typescript: [['password.length < 8', 'password.length < 7']] } },
    { title: 'Maximum length is not checked', hint: 'Try a password that is far too long (e.g. 65 characters).',
      replaceBy: { python: [[' or len(password) > 64', '']], javascript: [[' || password.length > 64', '']], typescript: [[' || password.length > 64', '']] } },
    { title: 'Maximum length is off by one', hint: 'A password of exactly 64 characters must still be valid.',
      replaceBy: { python: [['len(password) > 64', 'len(password) > 63']], javascript: [['password.length > 64', 'password.length > 63']], typescript: [['password.length > 64', 'password.length > 63']] } },
    { title: 'Digit is not required', hint: 'Test a password that has no numbers at all.',
      replaceBy: { python: [['return has_digit and has_upper', 'return has_upper']], javascript: [['return hasDigit && hasUpper', 'return hasUpper']], typescript: [['return hasDigit && hasUpper', 'return hasUpper']] } },
    { title: 'Uppercase letter is not required', hint: 'Test a password that is all lowercase.',
      replaceBy: { python: [['return has_digit and has_upper', 'return has_digit']], javascript: [['return hasDigit && hasUpper', 'return hasDigit']], typescript: [['return hasDigit && hasUpper', 'return hasDigit']] } },
  ],
  starter: {
    python: `from app import is_valid_password


def test_a_strong_password_is_valid():
    assert is_valid_password("Secret123") is True


# TODO: add more tests. Think about:
#  - the shortest and longest allowed lengths (boundaries!)
#  - passwords missing a digit or an uppercase letter
`,
    javascript: `const { isValidPassword } = require('./app');

test('a strong password is valid', () => {
  expect(isValidPassword('Secret123')).toBe(true);
});

// TODO: add more tests. Think about:
//  - the shortest and longest allowed lengths (boundaries!)
//  - passwords missing a digit or an uppercase letter
`,
    typescript: `import { isValidPassword } from './app';

test('a strong password is valid', () => {
  expect(isValidPassword('Secret123')).toBe(true);
});

// TODO: add more tests. Think about:
//  - the shortest and longest allowed lengths (boundaries!)
//  - passwords missing a digit or an uppercase letter
`,
  },
  solution: {
    python: `from app import is_valid_password


def test_a_strong_password_is_valid():
    assert is_valid_password("Secret123") is True


def test_exactly_8_characters_is_valid():
    assert is_valid_password("Abcdefg1") is True


def test_7_characters_is_too_short():
    assert is_valid_password("Abcdef1") is False


def test_exactly_64_characters_is_valid():
    assert is_valid_password("A1" + "a" * 62) is True


def test_65_characters_is_too_long():
    assert is_valid_password("A1" + "a" * 63) is False


def test_missing_digit_is_invalid():
    assert is_valid_password("NoDigitsHere") is False


def test_missing_uppercase_is_invalid():
    assert is_valid_password("lowercase123") is False
`,
    javascript: `const { isValidPassword } = require('./app');

test('a strong password is valid', () => {
  expect(isValidPassword('Secret123')).toBe(true);
});

test('exactly 8 characters is valid', () => {
  expect(isValidPassword('Abcdefg1')).toBe(true);
});

test('7 characters is too short', () => {
  expect(isValidPassword('Abcdef1')).toBe(false);
});

test('exactly 64 characters is valid', () => {
  expect(isValidPassword('A1' + 'a'.repeat(62))).toBe(true);
});

test('65 characters is too long', () => {
  expect(isValidPassword('A1' + 'a'.repeat(63))).toBe(false);
});

test('missing digit is invalid', () => {
  expect(isValidPassword('NoDigitsHere')).toBe(false);
});

test('missing uppercase is invalid', () => {
  expect(isValidPassword('lowercase123')).toBe(false);
});
`,
  },
};
password.solution.typescript = password.solution.javascript
  .replace("const { isValidPassword } = require('./app');", "import { isValidPassword } from './app';");

// ------------------------------------------------------------------ shipping fee
const shipping = {
  app: {
    python: `def shipping_fee(order_total):
    """Shipping rules:
    - negative totals are invalid: raise ValueError
    - below 50.00            -> 5.00
    - 50.00 up to 99.99      -> 2.50
    - 100.00 and above       -> free (0.00)
    """
    if order_total < 0:
        raise ValueError("order_total cannot be negative")
    if order_total < 50:
        return 5.0
    if order_total < 100:
        return 2.5
    return 0.0
`,
    javascript: `/**
 * Shipping rules:
 * - negative totals are invalid: throw a RangeError
 * - below 50.00            -> 5.00
 * - 50.00 up to 99.99      -> 2.50
 * - 100.00 and above       -> free (0.00)
 */
function shippingFee(orderTotal) {
  if (orderTotal < 0) {
    throw new RangeError('orderTotal cannot be negative');
  }
  if (orderTotal < 50) {
    return 5.0;
  }
  if (orderTotal < 100) {
    return 2.5;
  }
  return 0.0;
}

module.exports = { shippingFee };
`,
    typescript: `/**
 * Shipping rules:
 * - negative totals are invalid: throw a RangeError
 * - below 50.00            -> 5.00
 * - 50.00 up to 99.99      -> 2.50
 * - 100.00 and above       -> free (0.00)
 */
export function shippingFee(orderTotal: number): number {
  if (orderTotal < 0) {
    throw new RangeError('orderTotal cannot be negative');
  }
  if (orderTotal < 50) {
    return 5.0;
  }
  if (orderTotal < 100) {
    return 2.5;
  }
  return 0.0;
}
`,
  },
  mutants: [
    { title: 'Boundary at 50 moved', hint: 'Which fee does an order of exactly 50.00 get?',
      replaceBy: { python: [['order_total < 50', 'order_total <= 50']], javascript: [['orderTotal < 50', 'orderTotal <= 50']], typescript: [['orderTotal < 50', 'orderTotal <= 50']] } },
    { title: 'Boundary at 100 moved', hint: 'Which fee does an order of exactly 100.00 get?',
      replaceBy: { python: [['order_total < 100', 'order_total <= 100']], javascript: [['orderTotal < 100', 'orderTotal <= 100']], typescript: [['orderTotal < 100', 'orderTotal <= 100']] } },
    { title: 'Negative totals are accepted', hint: 'What should happen for a total of -1?',
      replaceBy: { python: [['order_total < 0', 'order_total < -1000000']], javascript: [['orderTotal < 0', 'orderTotal < -1000000']], typescript: [['orderTotal < 0', 'orderTotal < -1000000']] } },
    { title: 'Wrong fee for small orders', hint: 'Check the exact fee for an order of e.g. 10.00.', replace: [['return 5.0', 'return 4.5']] },
    { title: 'Wrong fee for medium orders', hint: 'Check the exact fee for an order of e.g. 75.00.', replace: [['return 2.5', 'return 0.0']] },
  ],
  starter: {
    python: `import pytest
from app import shipping_fee


def test_small_order_pays_5():
    assert shipping_fee(10) == 5.0


# TODO: test every partition AND both sides of every boundary (49.99 / 50 / 99.99 / 100).
# Tip: pytest.raises checks that an error is raised:
#     with pytest.raises(ValueError):
#         shipping_fee(-1)
`,
    javascript: `const { shippingFee } = require('./app');

test('small order pays 5', () => {
  expect(shippingFee(10)).toBe(5);
});

// TODO: test every partition AND both sides of every boundary (49.99 / 50 / 99.99 / 100).
// Tip: check that an error is thrown with
//     expect(() => shippingFee(-1)).toThrow(RangeError);
`,
    typescript: `import { shippingFee } from './app';

test('small order pays 5', () => {
  expect(shippingFee(10)).toBe(5);
});

// TODO: test every partition AND both sides of every boundary (49.99 / 50 / 99.99 / 100).
// Tip: check that an error is thrown with
//     expect(() => shippingFee(-1)).toThrow(RangeError);
`,
  },
  solution: {
    python: `import pytest
from app import shipping_fee


@pytest.mark.parametrize("total, fee", [
    (0, 5.0),
    (10, 5.0),
    (49.99, 5.0),
    (50, 2.5),
    (75, 2.5),
    (99.99, 2.5),
    (100, 0.0),
    (250, 0.0),
])
def test_fee_by_partition_and_boundary(total, fee):
    assert shipping_fee(total) == fee


def test_negative_total_is_rejected():
    with pytest.raises(ValueError):
        shipping_fee(-1)
`,
    javascript: `const { shippingFee } = require('./app');

const cases = [
  [0, 5], [10, 5], [49.99, 5],
  [50, 2.5], [75, 2.5], [99.99, 2.5],
  [100, 0], [250, 0],
];

for (const [total, fee] of cases) {
  test(\`order of \${total} pays \${fee}\`, () => {
    expect(shippingFee(total)).toBe(fee);
  });
}

test('negative total is rejected', () => {
  expect(() => shippingFee(-1)).toThrow(RangeError);
});
`,
  },
};
shipping.solution.typescript = shipping.solution.javascript
  .replace("const { shippingFee } = require('./app');", "import { shippingFee } from './app';")
  .replace('const cases = [', 'const cases: Array<[number, number]> = [');

// ------------------------------------------------------------------ discount decision table
const discount = {
  app: {
    python: `def final_price(total, is_member, coupon=None):
    """Price rules:
    - coupon "SAVE10" takes 10 off orders of 50 or more (ignored below 50)
    - any other non-empty coupon raises ValueError("unknown coupon")
    - members get 5% off, applied AFTER the coupon
    - the result is rounded to 2 decimals
    """
    price = total
    if coupon:
        if coupon != "SAVE10":
            raise ValueError("unknown coupon")
        if total >= 50:
            price = price - 10
    if is_member:
        price = price * 0.95
    return round(price, 2)
`,
    javascript: `/**
 * Price rules:
 * - coupon "SAVE10" takes 10 off orders of 50 or more (ignored below 50)
 * - any other non-empty coupon throws Error("unknown coupon")
 * - members get 5% off, applied AFTER the coupon
 * - the result is rounded to 2 decimals
 */
function finalPrice(total, isMember, coupon) {
  let price = total;
  if (coupon) {
    if (coupon !== 'SAVE10') {
      throw new Error('unknown coupon');
    }
    if (total >= 50) {
      price = price - 10;
    }
  }
  if (isMember) {
    price = price * 0.95;
  }
  return Math.round(price * 100) / 100;
}

module.exports = { finalPrice };
`,
    typescript: `/**
 * Price rules:
 * - coupon "SAVE10" takes 10 off orders of 50 or more (ignored below 50)
 * - any other non-empty coupon throws Error("unknown coupon")
 * - members get 5% off, applied AFTER the coupon
 * - the result is rounded to 2 decimals
 */
export function finalPrice(total: number, isMember: boolean, coupon?: string): number {
  let price = total;
  if (coupon) {
    if (coupon !== 'SAVE10') {
      throw new Error('unknown coupon');
    }
    if (total >= 50) {
      price = price - 10;
    }
  }
  if (isMember) {
    price = price * 0.95;
  }
  return Math.round(price * 100) / 100;
}
`,
  },
  mutants: [
    { title: 'Coupon threshold off by one', hint: 'Does an order of exactly 50 get the coupon discount?', replace: [['total >= 50', 'total > 50']] },
    { title: 'Member discount is 10% instead of 5%', hint: 'Check the exact price for a member without coupon.', replace: [['price * 0.95', 'price * 0.9']] },
    { title: 'Coupon is worth 5 instead of 10', hint: 'Check the exact price with a valid coupon.', replace: [['price - 10', 'price - 5']] },
    { title: 'Unknown coupons are silently accepted', hint: 'What should happen with coupon "FREE100"?',
      replaceBy: { python: [['raise ValueError("unknown coupon")', 'pass']], javascript: [["throw new Error('unknown coupon');", '']], typescript: [["throw new Error('unknown coupon');", '']] } },
    { title: 'Member discount is never applied', hint: 'Test a member AND a non-member with the same total.',
      replaceBy: { python: [['if is_member:', 'if False:']], javascript: [['if (isMember)', 'if (false)']], typescript: [['if (isMember)', 'if (false)']] } },
  ],
  starter: {
    python: `import pytest
from app import final_price

# Decision table (fill in the expected column, then turn every row into a test):
# | total | member | coupon   | expected |
# |-------|--------|----------|----------|
# | 100   | no     | none     | 100.00   |
# | 100   | yes    | none     | ?        |
# | 100   | no     | SAVE10   | ?        |
# | 100   | yes    | SAVE10   | ?        |
# | 50    | no     | SAVE10   | ?        |
# | 49    | no     | SAVE10   | ?        |
# | 100   | no     | FREE100  | error    |


def test_no_discounts():
    assert final_price(100, False) == 100.00
`,
    javascript: `const { finalPrice } = require('./app');

// Decision table (fill in the expected column, then turn every row into a test):
// | total | member | coupon   | expected |
// |-------|--------|----------|----------|
// | 100   | no     | none     | 100.00   |
// | 100   | yes    | none     | ?        |
// | 100   | no     | SAVE10   | ?        |
// | 100   | yes    | SAVE10   | ?        |
// | 50    | no     | SAVE10   | ?        |
// | 49    | no     | SAVE10   | ?        |
// | 100   | no     | FREE100  | error    |

test('no discounts', () => {
  expect(finalPrice(100, false)).toBe(100);
});
`,
    typescript: `import { finalPrice } from './app';

// Decision table (fill in the expected column, then turn every row into a test):
// | total | member | coupon   | expected |
// |-------|--------|----------|----------|
// | 100   | no     | none     | 100.00   |
// | 100   | yes    | none     | ?        |
// | 100   | no     | SAVE10   | ?        |
// | 100   | yes    | SAVE10   | ?        |
// | 50    | no     | SAVE10   | ?        |
// | 49    | no     | SAVE10   | ?        |
// | 100   | no     | FREE100  | error    |

test('no discounts', () => {
  expect(finalPrice(100, false)).toBe(100);
});
`,
  },
  solution: {
    python: `import pytest
from app import final_price


@pytest.mark.parametrize("total, member, coupon, expected", [
    (100, False, None, 100.00),
    (100, True, None, 95.00),
    (100, False, "SAVE10", 90.00),
    (100, True, "SAVE10", 85.50),
    (50, False, "SAVE10", 40.00),
    (49, False, "SAVE10", 49.00),
])
def test_decision_table(total, member, coupon, expected):
    assert final_price(total, member, coupon) == pytest.approx(expected)


def test_unknown_coupon_is_rejected():
    with pytest.raises(ValueError, match="unknown coupon"):
        final_price(100, False, "FREE100")
`,
    javascript: `const { finalPrice } = require('./app');

const table = [
  [100, false, undefined, 100.0],
  [100, true, undefined, 95.0],
  [100, false, 'SAVE10', 90.0],
  [100, true, 'SAVE10', 85.5],
  [50, false, 'SAVE10', 40.0],
  [49, false, 'SAVE10', 49.0],
];

describe('finalPrice decision table', () => {
  for (const [total, member, coupon, expected] of table) {
    test(\`total=\${total} member=\${member} coupon=\${coupon}\`, () => {
      expect(finalPrice(total, member, coupon)).toBeCloseTo(expected, 2);
    });
  }
});

test('unknown coupon is rejected', () => {
  expect(() => finalPrice(100, false, 'FREE100')).toThrow('unknown coupon');
});
`,
  },
};
discount.solution.typescript = discount.solution.javascript
  .replace("const { finalPrice } = require('./app');", "import { finalPrice } from './app';")
  .replace('const table = [', 'const table: Array<[number, boolean, string | undefined, number]> = [');

/** Converts a CommonJS Playwright spec to TypeScript ES-module syntax. */
function pwToTs(js) {
  return js.replace("const { test, expect } = require('@playwright/test');", "import { test, expect } from '@playwright/test';");
}

module.exports = { password, shipping, discount, pwToTs };
