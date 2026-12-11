'use strict';
const { quiz } = require('../quiz');

/*
 * StayWell: a hotel booking website and its booking API.
 *
 * Planted data defects (found in the execute stage):
 *   SQL  - booking 1006: 5 guests in family room 102 (capacity 4)                      -> BUG-1
 *        - bookings 1003 and 1004: confirmed, same room 101, overlapping nights         -> BUG-2
 *        - booking 1009 (Tokyo): cancelled 44 h before check-in, refunded in full       -> BUG-3
 *        - booking 1014 (New York): no-show, refunded 50 percent instead of nothing     -> BUG-4
 *   Mongo - reviews RV-3, RV-5, RV-7, RV-8: no finished stay, or written before check-out -> BUG-5
 */

// ------------------------------------------------------------------ PostgreSQL dataset
const seedSql = `
CREATE TABLE hotels (
  id int PRIMARY KEY,
  name text NOT NULL,
  city text NOT NULL,
  time_zone text NOT NULL
);
CREATE TABLE rooms (
  id int PRIMARY KEY,
  hotel_id int NOT NULL REFERENCES hotels(id),
  number text NOT NULL,
  room_type text NOT NULL,
  capacity int NOT NULL,
  base_rate numeric(8,2) NOT NULL
);
CREATE TABLE guests (
  id int PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  country text NOT NULL
);
CREATE TABLE bookings (
  id int PRIMARY KEY,
  room_id int NOT NULL REFERENCES rooms(id),
  guest_id int NOT NULL REFERENCES guests(id),
  check_in date NOT NULL,
  check_out date NOT NULL,
  guests int NOT NULL,
  status text NOT NULL,
  total numeric(10,2) NOT NULL,
  created_at timestamptz NOT NULL,
  cancelled_at timestamptz
);
CREATE TABLE payments (
  id int PRIMARY KEY,
  booking_id int NOT NULL REFERENCES bookings(id),
  kind text NOT NULL,
  amount numeric(10,2) NOT NULL,
  paid_at timestamptz NOT NULL
);

INSERT INTO hotels VALUES
  (1, 'StayWell Lisbon Riverside', 'Lisbon', 'Europe/Lisbon'),
  (2, 'StayWell Tokyo Ginza', 'Tokyo', 'Asia/Tokyo'),
  (3, 'StayWell New York Midtown', 'New York', 'America/New_York');

INSERT INTO rooms VALUES
  (1, 1, '101', 'double', 2, 90.00),
  (2, 1, '102', 'family', 4, 140.00),
  (3, 1, '103', 'single', 1, 70.00),
  (4, 2, '501', 'double', 2, 120.00),
  (5, 2, '502', 'twin', 2, 120.00),
  (6, 3, '1204', 'double', 2, 180.00),
  (7, 3, '1206', 'suite', 3, 260.00);

INSERT INTO guests VALUES
  (1, 'Ana Costa', 'ana.costa@example.com', 'PT'),
  (2, 'Kenji Sato', 'kenji.sato@example.com', 'JP'),
  (3, 'Maria Lopez', 'maria.lopez@example.com', 'ES'),
  (4, 'John Smith', 'john.smith@example.com', 'US'),
  (5, 'Fatima Zahra', 'fatima.zahra@example.com', 'MA'),
  (6, 'Lucas Meyer', 'lucas.meyer@example.com', 'DE'),
  (7, 'Priya Nair', 'priya.nair@example.com', 'IN'),
  (8, 'Tom Brown', 'tom.brown@example.com', 'GB');

INSERT INTO bookings VALUES
  (1001, 1, 1, '2027-01-10', '2027-01-13', 2, 'checked_out', 270.00, '2026-12-02 09:12:00+00', NULL),
  (1002, 1, 3, '2027-01-13', '2027-01-15', 2, 'checked_out', 180.00, '2026-12-15 18:40:00+00', NULL),
  (1003, 1, 4, '2027-03-08', '2027-03-12', 2, 'confirmed', 360.00, '2027-02-11 14:03:07.120+00', NULL),
  (1004, 1, 6, '2027-03-10', '2027-03-13', 1, 'confirmed', 270.00, '2027-02-11 14:03:07.180+00', NULL),
  (1005, 1, 8, '2027-03-11', '2027-03-14', 2, 'cancelled', 270.00, '2027-02-01 10:00:00+00', '2027-02-20 10:00:00+00'),
  (1006, 2, 5, '2027-04-02', '2027-04-09', 5, 'confirmed', 980.00, '2027-02-15 08:30:00+00', NULL),
  (1007, 3, 7, '2027-01-20', '2027-01-22', 2, 'cancelled', 140.00, '2026-12-20 12:00:00+00', '2027-01-05 09:00:00+00'),
  (1008, 3, 2, '2027-03-15', '2027-03-17', 1, 'confirmed', 140.00, '2027-02-20 16:45:00+00', NULL),
  (1009, 4, 2, '2027-02-10', '2027-02-13', 2, 'cancelled', 360.00, '2027-01-12 03:00:00+00', '2027-02-08 10:00:00+00'),
  (1010, 4, 3, '2027-02-13', '2027-02-16', 2, 'checked_out', 360.00, '2027-01-20 11:00:00+00', NULL),
  (1011, 5, 1, '2027-03-01', '2027-03-04', 2, 'cancelled', 360.00, '2027-01-25 07:30:00+00', '2027-02-20 09:00:00+00'),
  (1012, 5, 7, '2027-02-05', '2027-02-07', 2, 'cancelled', 240.00, '2027-01-28 13:00:00+00', '2027-02-04 12:00:00+00'),
  (1013, 6, 4, '2027-01-20', '2027-01-23', 2, 'cancelled', 540.00, '2026-12-28 20:00:00+00', '2027-01-18 18:00:00+00'),
  (1014, 6, 8, '2027-02-14', '2027-02-16', 2, 'cancelled', 360.00, '2027-01-30 15:00:00+00', '2027-02-14 22:00:00+00'),
  (1015, 7, 6, '2027-03-10', '2027-03-14', 3, 'confirmed', 1040.00, '2027-02-05 10:10:00+00', NULL),
  (1016, 2, 3, '2028-02-28', '2028-03-01', 4, 'confirmed', 280.00, '2027-02-22 19:00:00+00', NULL),
  (1017, 7, 5, '2027-03-14', '2027-03-16', 2, 'pending', 520.00, '2027-02-28 21:55:00+00', NULL),
  (1018, 1, 2, '2027-02-20', '2027-02-22', 2, 'cancelled', 180.00, '2027-02-01 08:00:00+00', '2027-02-18 15:00:00+00'),
  (1019, 2, 1, '2026-07-10', '2026-07-14', 3, 'cancelled', 600.00, '2026-06-01 10:00:00+00', '2026-07-08 14:30:00+00'),
  (1020, 5, 4, '2027-01-05', '2027-01-07', 2, 'cancelled', 240.00, '2026-12-10 10:00:00+00', '2027-01-05 08:00:00+00'),
  (1021, 6, 7, '2027-02-01', '2027-02-04', 2, 'checked_out', 540.00, '2027-01-10 10:00:00+00', NULL),
  (1022, 7, 8, '2027-02-20', '2027-02-23', 3, 'checked_out', 780.00, '2027-01-15 10:00:00+00', NULL),
  (1023, 4, 1, '2027-02-27', '2027-03-03', 2, 'checked_in', 480.00, '2027-02-02 10:00:00+00', NULL);

INSERT INTO payments VALUES
  (1, 1001, 'deposit', 81.00, '2026-12-02 09:15:00+00'),
  (2, 1002, 'deposit', 54.00, '2026-12-15 18:44:00+00'),
  (3, 1003, 'deposit', 108.00, '2027-02-11 14:05:10+00'),
  (4, 1004, 'deposit', 81.00, '2027-02-11 14:05:11+00'),
  (5, 1005, 'deposit', 81.00, '2027-02-01 10:04:00+00'),
  (6, 1006, 'deposit', 294.00, '2027-02-15 08:33:00+00'),
  (7, 1007, 'deposit', 42.00, '2026-12-20 12:03:00+00'),
  (8, 1008, 'deposit', 42.00, '2027-02-20 16:49:00+00'),
  (9, 1009, 'deposit', 108.00, '2027-01-12 03:02:00+00'),
  (10, 1010, 'deposit', 108.00, '2027-01-20 11:05:00+00'),
  (11, 1011, 'deposit', 108.00, '2027-01-25 07:31:00+00'),
  (12, 1012, 'deposit', 72.00, '2027-01-28 13:04:00+00'),
  (13, 1013, 'deposit', 162.00, '2026-12-28 20:06:00+00'),
  (14, 1014, 'deposit', 108.00, '2027-01-30 15:02:00+00'),
  (15, 1015, 'deposit', 312.00, '2027-02-05 10:12:00+00'),
  (16, 1016, 'deposit', 84.00, '2027-02-22 19:03:00+00'),
  (17, 1018, 'deposit', 54.00, '2027-02-01 08:02:00+00'),
  (18, 1019, 'deposit', 180.00, '2026-06-01 10:05:00+00'),
  (19, 1020, 'deposit', 72.00, '2026-12-10 10:02:00+00'),
  (20, 1021, 'deposit', 162.00, '2027-01-10 10:03:00+00'),
  (21, 1022, 'deposit', 234.00, '2027-01-15 10:04:00+00'),
  (22, 1023, 'deposit', 144.00, '2027-02-02 10:05:00+00'),
  (23, 1001, 'balance', 189.00, '2027-01-13 10:05:00+00'),
  (24, 1002, 'balance', 126.00, '2027-01-15 10:30:00+00'),
  (25, 1010, 'balance', 252.00, '2027-02-16 01:45:00+00'),
  (26, 1021, 'balance', 378.00, '2027-02-04 15:30:00+00'),
  (27, 1022, 'balance', 546.00, '2027-02-23 16:00:00+00'),
  (28, 1005, 'refund', 81.00, '2027-02-20 10:01:00+00'),
  (29, 1007, 'refund', 42.00, '2027-01-05 09:01:00+00'),
  (30, 1009, 'refund', 108.00, '2027-02-08 10:01:00+00'),
  (31, 1011, 'refund', 108.00, '2027-02-20 09:01:00+00'),
  (32, 1012, 'refund', 36.00, '2027-02-04 12:01:00+00'),
  (33, 1013, 'refund', 162.00, '2027-01-18 18:01:00+00'),
  (34, 1014, 'refund', 54.00, '2027-02-14 22:01:00+00'),
  (35, 1018, 'refund', 54.00, '2027-02-18 15:01:00+00'),
  (36, 1019, 'refund', 90.00, '2026-07-08 14:31:00+00');
`;

const SCHEMA = `**Tables you can query** (a fresh copy of the StayWell database for every run):

| Table | Columns |
|---|---|
| \`hotels\` | id, name, city, time_zone (for example \`Asia/Tokyo\`) |
| \`rooms\` | id, hotel_id, number, room_type, capacity, base_rate |
| \`guests\` | id, name, email, country |
| \`bookings\` | id, room_id, guest_id, check_in, check_out, guests, status, total, created_at, cancelled_at |
| \`payments\` | id, booking_id, kind (\`deposit\`, \`balance\` or \`refund\`), amount, paid_at |

Booking statuses: \`pending\`, \`confirmed\`, \`checked_in\`, \`checked_out\`, \`cancelled\`.`;

// ------------------------------------------------------------------ MongoDB dataset
const seedMongo = {
  stays: [
    { _id: 'ST-1', bookingId: 1001, hotel: 'Lisbon Riverside', room: '101', checkedInAt: '2027-01-10T15:42:00Z', checkedOutAt: '2027-01-13T10:05:00Z' },
    { _id: 'ST-2', bookingId: 1002, hotel: 'Lisbon Riverside', room: '101', checkedInAt: '2027-01-13T16:10:00Z', checkedOutAt: '2027-01-15T10:30:00Z' },
    { _id: 'ST-3', bookingId: 1010, hotel: 'Tokyo Ginza', room: '501', checkedInAt: '2027-02-13T07:20:00Z', checkedOutAt: '2027-02-16T01:45:00Z' },
    { _id: 'ST-4', bookingId: 1021, hotel: 'New York Midtown', room: '1204', checkedInAt: '2027-02-01T21:00:00Z', checkedOutAt: '2027-02-04T15:30:00Z' },
    { _id: 'ST-5', bookingId: 1022, hotel: 'New York Midtown', room: '1206', checkedInAt: '2027-02-20T20:15:00Z', checkedOutAt: '2027-02-23T16:00:00Z' },
    { _id: 'ST-6', bookingId: 1023, hotel: 'Tokyo Ginza', room: '501', checkedInAt: '2027-02-27T06:30:00Z', checkedOutAt: null },
  ],
  reviews: [
    { _id: 'RV-1', bookingId: 1001, guestId: 1, rating: 5, title: 'Lovely river view', createdAt: '2027-01-14T09:00:00Z' },
    { _id: 'RV-2', bookingId: 1002, guestId: 3, rating: 4, title: 'Great breakfast', createdAt: '2027-01-16T19:30:00Z' },
    { _id: 'RV-3', bookingId: 1009, guestId: 2, rating: 1, title: 'Never got to stay', createdAt: '2027-02-12T08:00:00Z' },
    { _id: 'RV-4', bookingId: 1010, guestId: 3, rating: 4, title: 'Tiny but spotless', createdAt: '2027-02-16T12:00:00Z' },
    { _id: 'RV-5', bookingId: 1021, guestId: 7, rating: 3, title: 'Noisy street', createdAt: '2027-02-03T23:10:00Z' },
    { _id: 'RV-6', bookingId: 1022, guestId: 8, rating: 5, title: 'Best suite in Midtown', createdAt: '2027-02-24T10:00:00Z' },
    { _id: 'RV-7', bookingId: 1023, guestId: 1, rating: 5, title: 'Friendly staff', createdAt: '2027-02-28T09:00:00Z' },
    { _id: 'RV-8', bookingId: 1004, guestId: 6, rating: 2, title: 'Booking mix-up', createdAt: '2027-02-25T17:45:00Z' },
  ],
};

const COLLECTIONS = `**Collections you can query** (a fresh copy for every run):

| Collection | Example document |
|---|---|
| \`stays\` | \`{ _id: 'ST-1', bookingId: 1001, hotel, room: '101', checkedInAt: '2027-01-10T15:42:00Z', checkedOutAt: '2027-01-13T10:05:00Z' }\` |
| \`reviews\` | \`{ _id: 'RV-1', bookingId: 1001, guestId: 1, rating: 5, title, createdAt: '2027-01-14T09:00:00Z' }\` |

All times are ISO 8601 strings in UTC (they end in \`Z\`), so comparing two of them as text gives the right order.
A guest who is still in the hotel has \`checkedOutAt: null\`.`;

// ------------------------------------------------------------------ price and refund rules (write-tests)
const pricing = {
  app: {
    javascript: `/**
 * StayWell pricing and cancellation rules (used by the booking API).
 *
 * quoteStay(checkIn, nights, guests) -> total price of the stay
 *   - checkIn is a date string 'YYYY-MM-DD'
 *   - nights must be a whole number from 1 to 30, guests a whole number from 1 to 4,
 *     otherwise a RangeError is thrown
 *   - every night is priced on its own date:
 *       high season (1 June to 31 August, both included): 120 per night
 *       any other night: 80 per night
 *   - every guest beyond the second adds 15 per night
 *   - stays of 7 nights or more get 10 percent off the total
 *
 * cancellationRefund(paid, hoursBeforeCheckIn) -> amount given back to the guest
 *   - 48 hours or more before check-in: everything that was paid
 *   - less than 48 hours, but still before check-in: half of it
 *   - at or after the check-in time (a no-show): nothing
 */
const LOW_RATE = 80;
const HIGH_RATE = 120;
const EXTRA_GUEST_FEE = 15;
const MAX_NIGHTS = 30;
const MAX_GUESTS = 4;

function isHighSeason(month) {
  return month >= 6 && month <= 8;
}

function quoteStay(checkIn, nights, guests) {
  if (!Number.isInteger(nights) || nights < 1 || nights > MAX_NIGHTS) {
    throw new RangeError('nights must be a whole number from 1 to 30');
  }
  if (!Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS) {
    throw new RangeError('guests must be a whole number from 1 to 4');
  }
  const first = new Date(checkIn + 'T00:00:00Z');
  let total = 0;
  for (let i = 0; i < nights; i++) {
    const night = new Date(first);
    night.setUTCDate(first.getUTCDate() + i);
    total += isHighSeason(night.getUTCMonth() + 1) ? HIGH_RATE : LOW_RATE;
    total += Math.max(0, guests - 2) * EXTRA_GUEST_FEE;
  }
  if (nights >= 7) {
    total = total * 0.9;
  }
  return Math.round(total * 100) / 100;
}

function cancellationRefund(paid, hoursBeforeCheckIn) {
  if (hoursBeforeCheckIn >= 48) {
    return paid;
  }
  if (hoursBeforeCheckIn > 0) {
    return Math.round(paid * 50) / 100;
  }
  return 0;
}

module.exports = { quoteStay, cancellationRefund };
`,
    python: `"""StayWell pricing and cancellation rules (used by the booking API).

quote_stay(check_in, nights, guests) -> total price of the stay
  - check_in is a date string 'YYYY-MM-DD'
  - nights must be a whole number from 1 to 30, guests a whole number from 1 to 4,
    otherwise a ValueError is raised
  - every night is priced on its own date:
      high season (1 June to 31 August, both included): 120 per night
      any other night: 80 per night
  - every guest beyond the second adds 15 per night
  - stays of 7 nights or more get 10 percent off the total

cancellation_refund(paid, hours_before_check_in) -> amount given back to the guest
  - 48 hours or more before check-in: everything that was paid
  - less than 48 hours, but still before check-in: half of it
  - at or after the check-in time (a no-show): nothing
"""
from datetime import date, timedelta

LOW_RATE = 80
HIGH_RATE = 120
EXTRA_GUEST_FEE = 15
MAX_NIGHTS = 30
MAX_GUESTS = 4


def is_high_season(month):
    return 6 <= month <= 8


def quote_stay(check_in, nights, guests):
    if not isinstance(nights, int) or nights < 1 or nights > MAX_NIGHTS:
        raise ValueError("nights must be a whole number from 1 to 30")
    if not isinstance(guests, int) or guests < 1 or guests > MAX_GUESTS:
        raise ValueError("guests must be a whole number from 1 to 4")
    first = date.fromisoformat(check_in)
    total = 0
    for i in range(nights):
        night = first + timedelta(days=i)
        total += HIGH_RATE if is_high_season(night.month) else LOW_RATE
        total += max(0, guests - 2) * EXTRA_GUEST_FEE
    if nights >= 7:
        total = total * 0.9
    return round(total, 2)


def cancellation_refund(paid, hours_before_check_in):
    if hours_before_check_in >= 48:
        return paid
    if hours_before_check_in > 0:
        return round(paid * 0.5, 2)
    return 0
`,
  },
  mutants: [
    { title: 'Cancelling exactly 48 hours before check-in is charged', hint: 'Test the first boundary of the policy: exactly 48 hours before check-in must still refund everything.',
      replaceBy: { javascript: [['hoursBeforeCheckIn >= 48', 'hoursBeforeCheckIn > 48']], python: [['hours_before_check_in >= 48', 'hours_before_check_in > 48']] } },
    { title: 'Late cancellations are refunded in full', hint: 'Cancel 10 hours before check-in: only half of the deposit may come back.',
      replaceBy: { javascript: [['return Math.round(paid * 50) / 100;', 'return paid;']], python: [['return round(paid * 0.5, 2)', 'return paid']] } },
    { title: 'Cancelling at the exact check-in time still refunds half', hint: 'Test the second boundary: at 0 hours before check-in the guest is a no-show.',
      replaceBy: { javascript: [['hoursBeforeCheckIn > 0', 'hoursBeforeCheckIn >= 0']], python: [['hours_before_check_in > 0', 'hours_before_check_in >= 0']] } },
    { title: 'No-shows are refunded in full', hint: 'What does a guest get back when the check-in time has already passed (negative hours)?',
      replaceBy: { javascript: [['return 0;', 'return paid;']], python: [['return 0', 'return paid']] } },
    { title: 'A 30-night stay is rejected', hint: '30 nights is the longest allowed stay: it must get a price, not an error.',
      replaceBy: { javascript: [['nights > MAX_NIGHTS', 'nights >= MAX_NIGHTS']], python: [['nights > MAX_NIGHTS', 'nights >= MAX_NIGHTS']] } },
    { title: 'A 31-night stay is accepted', hint: 'One night above the maximum must be rejected with an error.',
      replaceBy: { javascript: [['MAX_NIGHTS = 30', 'MAX_NIGHTS = 31']], python: [['MAX_NIGHTS = 30', 'MAX_NIGHTS = 31']] } },
    { title: 'The guest limit is not checked', hint: 'Ask for a quote for 5 guests: it must be rejected.',
      replaceBy: { javascript: [[' || guests > MAX_GUESTS', '']], python: [[' or guests > MAX_GUESTS', '']] } },
    { title: 'The second guest pays the extra-guest fee', hint: 'Compare a quote for 2 guests with the plain night rate: two guests pay nothing extra.',
      replaceBy: { javascript: [['guests - 2', 'guests - 1']], python: [['guests - 2', 'guests - 1']] } },
    { title: 'The whole stay is priced with the season of the check-in date', hint: 'Price a stay that starts in May and ends in June: every night has its own rate.',
      replaceBy: { javascript: [['isHighSeason(night.getUTCMonth() + 1)', 'isHighSeason(first.getUTCMonth() + 1)']], python: [['is_high_season(night.month)', 'is_high_season(first.month)']] } },
    { title: 'August is priced as low season', hint: 'High season ends on 31 August, not on 31 July. Price a night in August.',
      replaceBy: { javascript: [['month <= 8', 'month < 8']], python: [['month <= 8', 'month < 8']] } },
    { title: 'The long-stay discount starts at 8 nights', hint: 'Test the discount boundary: 6 nights (no discount) and exactly 7 nights (10 percent off).',
      replaceBy: { javascript: [['nights >= 7', 'nights > 7']], python: [['nights >= 7', 'nights > 7']] } },
  ],
  starter: {
    javascript: `const { quoteStay, cancellationRefund } = require('./app');

test('3 low-season nights for 2 guests cost 3 x 80', () => {
  expect(quoteStay('2027-03-01', 3, 2)).toBe(240);
});

test('cancelling a week before check-in refunds everything', () => {
  expect(cancellationRefund(200, 168)).toBe(200);
});

// TODO: one test per rule and per boundary. Think about:
//  - nights: 30 is allowed, 31 throws a RangeError
//  - guests: the 3rd guest pays 15 per night, 5 guests throw a RangeError
//  - seasons: a stay that crosses 1 June, and a night in August
//  - the long-stay discount: 6 nights against 7 nights
//  - refunds: exactly 48 hours, a few hours, exactly 0 hours, negative hours (no-show)
`,
    python: `import pytest
from app import quote_stay, cancellation_refund


def test_three_low_season_nights_for_two_guests():
    assert quote_stay("2027-03-01", 3, 2) == 240


def test_cancelling_a_week_before_refunds_everything():
    assert cancellation_refund(200, 168) == 200


# TODO: one test per rule and per boundary. Think about:
#  - nights: 30 is allowed, 31 raises a ValueError
#  - guests: the 3rd guest pays 15 per night, 5 guests raise a ValueError
#  - seasons: a stay that crosses 1 June, and a night in August
#  - the long-stay discount: 6 nights against 7 nights
#  - refunds: exactly 48 hours, a few hours, exactly 0 hours, negative hours (no-show)
`,
  },
  solution: {
    javascript: `const { quoteStay, cancellationRefund } = require('./app');

describe('quoteStay', () => {
  test('3 low-season nights for 2 guests cost 3 x 80', () => {
    expect(quoteStay('2027-03-01', 3, 2)).toBe(240);
  });
  test('each night of a stay across 1 June has its own rate', () => {
    expect(quoteStay('2027-05-30', 3, 2)).toBe(80 + 80 + 120);
  });
  test('31 August is still high season', () => {
    expect(quoteStay('2027-08-31', 1, 2)).toBe(120);
  });
  test('the second guest is free', () => {
    expect(quoteStay('2027-03-01', 2, 2)).toBe(160);
  });
  test('the third guest pays 15 per night', () => {
    expect(quoteStay('2027-03-01', 2, 3)).toBe(190);
  });
  test('4 guests is the maximum', () => {
    expect(quoteStay('2027-03-01', 1, 4)).toBe(110);
  });
  test('5 guests are rejected', () => {
    expect(() => quoteStay('2027-03-01', 1, 5)).toThrow(RangeError);
  });
  test('6 nights get no discount', () => {
    expect(quoteStay('2027-03-01', 6, 2)).toBe(480);
  });
  test('7 nights get 10 percent off', () => {
    expect(quoteStay('2027-03-01', 7, 2)).toBe(504);
  });
  test('30 nights is the longest stay', () => {
    expect(quoteStay('2027-03-01', 30, 2)).toBe(2160);
  });
  test('31 nights are rejected', () => {
    expect(() => quoteStay('2027-03-01', 31, 2)).toThrow(RangeError);
  });
  test('0 nights are rejected', () => {
    expect(() => quoteStay('2027-03-01', 0, 2)).toThrow(RangeError);
  });
  test('29 February 2028 is priced like any other night', () => {
    expect(quoteStay('2028-02-28', 2, 2)).toBe(160);
  });
});

describe('cancellationRefund', () => {
  test('a week before check-in refunds everything', () => {
    expect(cancellationRefund(200, 168)).toBe(200);
  });
  test('exactly 48 hours before refunds everything', () => {
    expect(cancellationRefund(200, 48)).toBe(200);
  });
  test('47 hours before refunds half', () => {
    expect(cancellationRefund(200, 47)).toBe(100);
  });
  test('1 hour before refunds half', () => {
    expect(cancellationRefund(200, 1)).toBe(100);
  });
  test('at the check-in time nothing is refunded', () => {
    expect(cancellationRefund(200, 0)).toBe(0);
  });
  test('a no-show gets nothing back', () => {
    expect(cancellationRefund(200, -5)).toBe(0);
  });
});
`,
    python: `import pytest
from app import quote_stay, cancellation_refund


def test_three_low_season_nights_for_two_guests():
    assert quote_stay("2027-03-01", 3, 2) == 240


def test_each_night_across_1_june_has_its_own_rate():
    assert quote_stay("2027-05-30", 3, 2) == 80 + 80 + 120


def test_31_august_is_still_high_season():
    assert quote_stay("2027-08-31", 1, 2) == 120


def test_the_second_guest_is_free():
    assert quote_stay("2027-03-01", 2, 2) == 160


def test_the_third_guest_pays_15_per_night():
    assert quote_stay("2027-03-01", 2, 3) == 190


def test_4_guests_is_the_maximum():
    assert quote_stay("2027-03-01", 1, 4) == 110


def test_5_guests_are_rejected():
    with pytest.raises(ValueError):
        quote_stay("2027-03-01", 1, 5)


def test_6_nights_get_no_discount():
    assert quote_stay("2027-03-01", 6, 2) == 480


def test_7_nights_get_10_percent_off():
    assert quote_stay("2027-03-01", 7, 2) == pytest.approx(504)


def test_30_nights_is_the_longest_stay():
    assert quote_stay("2027-03-01", 30, 2) == pytest.approx(2160)


def test_31_nights_are_rejected():
    with pytest.raises(ValueError):
        quote_stay("2027-03-01", 31, 2)


def test_0_nights_are_rejected():
    with pytest.raises(ValueError):
        quote_stay("2027-03-01", 0, 2)


def test_29_february_2028_is_priced_like_any_other_night():
    assert quote_stay("2028-02-28", 2, 2) == 160


def test_a_week_before_check_in_refunds_everything():
    assert cancellation_refund(200, 168) == 200


def test_exactly_48_hours_before_refunds_everything():
    assert cancellation_refund(200, 48) == 200


def test_47_hours_before_refunds_half():
    assert cancellation_refund(200, 47) == 100


def test_1_hour_before_refunds_half():
    assert cancellation_refund(200, 1) == 100


def test_at_the_check_in_time_nothing_is_refunded():
    assert cancellation_refund(200, 0) == 0


def test_a_no_show_gets_nothing_back():
    assert cancellation_refund(200, -5) == 0
`,
  },
};

// ------------------------------------------------------------------ overlap detector (implement)
const overlapTestsJs = `const { findOverlaps } = require('./solution');

const b = (id, room, checkIn, checkOut, status = 'confirmed') => ({ id, room, checkIn, checkOut, status });

test('no bookings means no overlaps', () => {
  expect(findOverlaps([])).toEqual([]);
});

test('a single booking never overlaps', () => {
  expect(findOverlaps([b('B1', '101', '2027-03-08', '2027-03-12')])).toEqual([]);
});

test('two bookings that share nights overlap', () => {
  expect(findOverlaps([
    b('B1', '101', '2027-03-08', '2027-03-12'),
    b('B2', '101', '2027-03-10', '2027-03-13'),
  ])).toEqual([['B1', 'B2']]);
});

test('back-to-back stays do not overlap', () => {
  expect(findOverlaps([
    b('B1', '101', '2027-03-08', '2027-03-10'),
    b('B2', '101', '2027-03-10', '2027-03-12'),
  ])).toEqual([]);
});

test('the later booking in the list may start first', () => {
  expect(findOverlaps([
    b('B1', '101', '2027-03-10', '2027-03-13'),
    b('B2', '101', '2027-03-08', '2027-03-11'),
  ])).toEqual([['B1', 'B2']]);
});

test('a short stay inside a long one overlaps', () => {
  expect(findOverlaps([
    b('B1', '101', '2027-03-01', '2027-03-10'),
    b('B2', '101', '2027-03-04', '2027-03-05'),
  ])).toEqual([['B1', 'B2']]);
});

test('the same nights in different rooms do not overlap', () => {
  expect(findOverlaps([
    b('B1', '101', '2027-03-08', '2027-03-12'),
    b('B2', '102', '2027-03-08', '2027-03-12'),
  ])).toEqual([]);
});

test('cancelled bookings do not hold the room', () => {
  expect(findOverlaps([
    b('B1', '101', '2027-03-08', '2027-03-12', 'cancelled'),
    b('B2', '101', '2027-03-08', '2027-03-12'),
    b('B3', '101', '2027-03-09', '2027-03-11', 'cancelled'),
  ])).toEqual([]);
});

test('pending and checked-in bookings hold the room too', () => {
  expect(findOverlaps([
    b('B1', '101', '2027-03-08', '2027-03-12', 'checked_in'),
    b('B2', '101', '2027-03-11', '2027-03-14', 'pending'),
  ])).toEqual([['B1', 'B2']]);
});

test('stays across a month end are compared correctly', () => {
  expect(findOverlaps([
    b('B1', '501', '2027-01-30', '2027-02-02'),
    b('B2', '501', '2027-02-01', '2027-02-03'),
  ])).toEqual([['B1', 'B2']]);
});

test('every overlapping pair is reported, in list order', () => {
  expect(findOverlaps([
    b('B1', '101', '2027-03-08', '2027-03-12'),
    b('B2', '102', '2027-03-08', '2027-03-12'),
    b('B3', '101', '2027-03-09', '2027-03-10'),
    b('B4', '101', '2027-03-11', '2027-03-15'),
    b('B5', '102', '2027-03-12', '2027-03-14'),
  ])).toEqual([['B1', 'B3'], ['B1', 'B4']]);
});
`;

const overlapTestsPy = `from solution import find_overlaps


def b(id, room, check_in, check_out, status="confirmed"):
    return {"id": id, "room": room, "checkIn": check_in, "checkOut": check_out, "status": status}


def pairs(bookings):
    return [list(p) for p in find_overlaps(bookings)]


def test_no_bookings_means_no_overlaps():
    assert pairs([]) == []


def test_a_single_booking_never_overlaps():
    assert pairs([b("B1", "101", "2027-03-08", "2027-03-12")]) == []


def test_two_bookings_that_share_nights_overlap():
    assert pairs([
        b("B1", "101", "2027-03-08", "2027-03-12"),
        b("B2", "101", "2027-03-10", "2027-03-13"),
    ]) == [["B1", "B2"]]


def test_back_to_back_stays_do_not_overlap():
    assert pairs([
        b("B1", "101", "2027-03-08", "2027-03-10"),
        b("B2", "101", "2027-03-10", "2027-03-12"),
    ]) == []


def test_the_later_booking_in_the_list_may_start_first():
    assert pairs([
        b("B1", "101", "2027-03-10", "2027-03-13"),
        b("B2", "101", "2027-03-08", "2027-03-11"),
    ]) == [["B1", "B2"]]


def test_a_short_stay_inside_a_long_one_overlaps():
    assert pairs([
        b("B1", "101", "2027-03-01", "2027-03-10"),
        b("B2", "101", "2027-03-04", "2027-03-05"),
    ]) == [["B1", "B2"]]


def test_the_same_nights_in_different_rooms_do_not_overlap():
    assert pairs([
        b("B1", "101", "2027-03-08", "2027-03-12"),
        b("B2", "102", "2027-03-08", "2027-03-12"),
    ]) == []


def test_cancelled_bookings_do_not_hold_the_room():
    assert pairs([
        b("B1", "101", "2027-03-08", "2027-03-12", "cancelled"),
        b("B2", "101", "2027-03-08", "2027-03-12"),
        b("B3", "101", "2027-03-09", "2027-03-11", "cancelled"),
    ]) == []


def test_pending_and_checked_in_bookings_hold_the_room_too():
    assert pairs([
        b("B1", "101", "2027-03-08", "2027-03-12", "checked_in"),
        b("B2", "101", "2027-03-11", "2027-03-14", "pending"),
    ]) == [["B1", "B2"]]


def test_stays_across_a_month_end_are_compared_correctly():
    assert pairs([
        b("B1", "501", "2027-01-30", "2027-02-02"),
        b("B2", "501", "2027-02-01", "2027-02-03"),
    ]) == [["B1", "B2"]]


def test_every_overlapping_pair_is_reported_in_list_order():
    assert pairs([
        b("B1", "101", "2027-03-08", "2027-03-12"),
        b("B2", "102", "2027-03-08", "2027-03-12"),
        b("B3", "101", "2027-03-09", "2027-03-10"),
        b("B4", "101", "2027-03-11", "2027-03-15"),
        b("B5", "102", "2027-03-12", "2027-03-14"),
    ]) == [["B1", "B3"], ["B1", "B4"]]
`;

// ------------------------------------------------------------------ source documents
const BR_325 = `| Ref | Requirement |
|---|---|
| BR-3.2.5 | When the deposit (30 % of the total) is paid within the hold, the booking shall become *confirmed*. If not, it shall be cancelled automatically and the room released. |`;

const BR_327 = `| Ref | Requirement |
|---|---|
| BR-3.2.7 | A guest may modify the dates or the number of guests of a confirmed booking. Modified bookings shall be re-priced. |`;

const POLICY_71_73 = `**7. Cancellation and refunds**

7.1 Bookings may be cancelled free of charge until 48 hours before check-in. The deposit is refunded in full.

7.2 Cancellations made less than 48 hours before check-in are refunded at 50 % of the deposit.

7.3 Guests who do not arrive on the day of check-in (no-show) are not entitled to any refund.`;

const STORY_SW112 = `**SW-112 Cancel a confirmed booking**

*As a* traveller, *I want* to cancel my booking online, *so that* I get my money back when my plans change.

\`\`\`gherkin
Scenario: Free cancellation
  Given a confirmed booking at StayWell Tokyo Ginza with check-in on 10 February 2027
    And a paid deposit of 108.00
  When the guest cancels on 7 February 2027 at 12:00 Tokyo time
  Then the booking status is "cancelled"
    And a refund of 108.00 is created

Scenario: Late cancellation
  Given a confirmed booking at StayWell Tokyo Ginza with check-in on 10 February 2027
    And a paid deposit of 108.00
  When the guest cancels on 9 February 2027 at 20:00 Tokyo time
  Then the booking status is "cancelled"
    And a refund of 54.00 is created

Scenario: Cancel after the stay
  Given a booking in status "checked_out"
  When the guest tries to cancel it
  Then the request is rejected with 409 Conflict
    And no refund is created
\`\`\``;

const DOCS = [
  {
    id: 'brd-booking',
    type: 'BRD',
    title: 'Booking and modification (BRD v2.3, section 3.2)',
    md: `**StayWell Business Requirements Document v2.3**, section 3.2 *Booking and modification*. Owner: Product (bookings). Status: approved.

| Ref | Requirement |
|---|---|
| BR-3.2.1 | The system shall allow a guest to book one room for 1 to 30 consecutive nights. |
| BR-3.2.2 | The check-out date must be later than the check-in date. |
| BR-3.2.3 | The number of guests must not exceed the capacity of the room. |
| BR-3.2.4 | A new booking shall be created in status *pending* and hold the room for 15 minutes. |
| BR-3.2.5 | When the deposit (30 % of the total) is paid within the hold, the booking shall become *confirmed*. If not, it shall be cancelled automatically and the room released. |
| BR-3.2.6 | A room must never be held by two active bookings for the same night. |
| BR-3.2.7 | A guest may modify the dates or the number of guests of a confirmed booking. Modified bookings shall be re-priced. |

*Check-in and check-out times are defined in the Guest Terms, section 4 (check-in from 15:00, check-out until 11:00, local hotel time).*`,
    plain: [
      'When a guest books, the system must accept stays of 1 to 30 nights in a row and reject anything shorter or longer.',
      'When the check-out date is the same as or before the check-in date, the system must reject the booking.',
      'When the number of guests is larger than the room capacity, the system must reject the booking.',
      'When a booking is created, the system must put it in status pending and keep the room for that guest for 15 minutes.',
      'When the guest pays 30 percent of the total within those 15 minutes, the system must confirm the booking; when the 15 minutes pass without payment, it must cancel the booking and free the room.',
      'When two bookings that are not cancelled would share a room on any night, the system must refuse the second one, also when both arrive at the same moment.',
      'When a guest changes the dates or the number of guests of a confirmed booking, the system must compute a new price. (Open: the document does not say that availability and capacity are checked again, nor what happens to the deposit. Answer from Product: both are re-checked, and the deposit difference is charged or refunded.)',
    ],
    tests: [
      'Book 1 night and 30 nights: accepted. Book 31 nights: rejected.',
      'Book with check-out equal to check-in, and with check-out before check-in: rejected.',
      'Book a double room (capacity 2) for 2 guests: accepted; for 3 guests: rejected.',
      'Create a booking: status pending; a second guest searching the same room and nights does not see it for 15 minutes.',
      'Pay the deposit after 14 minutes: confirmed. Wait 16 minutes without paying: cancelled and the room is free again.',
      'Send two booking requests for the same room and nights at the same moment: exactly one succeeds.',
      'Change a confirmed booking to 3 guests in a room for 2: rejected. Change the dates onto nights that are already taken: rejected. Change into high season: price goes up and the deposit difference is charged.',
    ],
    unlockedBy: 'read-the-documents',
  },
  {
    id: 'stories-cancel-review',
    type: 'User story',
    title: 'SW-112 Cancel a booking and SW-118 Review a stay',
    md: `${STORY_SW112}

**SW-118 Review a stay**

*As a* guest who stayed, *I want* to write a review, *so that* other travellers can choose well.

\`\`\`gherkin
Scenario: Review after check-out
  Given a booking in status "checked_out"
  When the guest submits a review with a rating from 1 to 5
  Then the review is saved with the current time as createdAt

Scenario: Review before the stay has ended
  Given a booking in status "confirmed" or "checked_in"
  When the guest submits a review
  Then the review is rejected with the message "You can review your stay after check-out"
\`\`\``,
    plain: [
      'When a guest cancels a confirmed Tokyo booking more than 48 hours before check-in, the system must set the status to cancelled and refund the whole deposit.',
      'When the guest cancels less than 48 hours before check-in (here about 19 hours), the system must refund half of the deposit.',
      'When someone tries to cancel a booking that is already checked out, the system must answer 409 Conflict and must not create any refund.',
      'When a guest whose booking is checked out writes a review, the system must save it with the time it was written.',
      'When the booking is only confirmed or the guest is still in the hotel, the system must reject the review with a clear message.',
    ],
    tests: [
      'Cancel 3 days before check-in: status cancelled, refund 108.00.',
      'Cancel the evening before check-in: status cancelled, refund 54.00.',
      'Cancel exactly 48 hours before 15:00 Tokyo time (7 February 15:00): refund 108.00 (boundary between the two scenarios).',
      'Cancel a checked-out booking: 409 Conflict, status unchanged, no refund row in payments.',
      'Review a checked-out booking: saved. Review a confirmed or checked-in booking: rejected with the message.',
      'Data check: no stored review belongs to a booking without a finished stay, or is dated before the check-out.',
    ],
    unlockedBy: 'read-the-documents',
  },
  {
    id: 'api-contract',
    type: 'API contract',
    title: 'StayWell Booking API 1.4 (OpenAPI excerpt)',
    md: `\`\`\`yaml
openapi: 3.0.3
info:
  title: StayWell Booking API
  version: 1.4.0
paths:
  /api/rooms/search:
    get:
      summary: Free rooms for the nights and the number of guests
      parameters:
        - { name: checkIn,  in: query, required: true, schema: { type: string, format: date } }
        - { name: checkOut, in: query, required: true, schema: { type: string, format: date } }
        - { name: guests,   in: query, required: true, schema: { type: integer, minimum: 1 } }
      responses:
        '200': { description: Rooms with the total price of the stay }
        '400': { description: Invalid dates or number of guests }
  /api/bookings:
    post:
      summary: Create a booking (status pending, room held for 15 minutes)
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/BookingRequest' }
      responses:
        '201': { description: Booking created, content: { application/json: { schema: { $ref: '#/components/schemas/Booking' } } } }
        '409': { description: The room is not available for these nights }
        '422': { description: Validation error (dates, length of stay, guests above capacity) }
  /api/bookings/{id}/deposit:
    post:
      summary: Pay the 30 % deposit
      responses:
        '200': { description: Booking confirmed }
        '409': { description: Booking is not pending (already paid, expired or cancelled) }
  /api/bookings/{id}:
    patch:
      summary: Change checkIn, checkOut or guests of a confirmed booking
      responses:
        '200': { description: Booking changed and re-priced }
        '409': { description: New nights not available, or booking not confirmed }
  /api/bookings/{id}/cancel:
    post:
      summary: Cancel a booking and refund by the policy
      responses:
        '200': { description: Booking cancelled; body contains the refund amount }
        '409': { description: Booking cannot be cancelled in its current status }
components:
  schemas:
    BookingRequest:
      type: object
      required: [roomId, checkIn, checkOut, guests]
      properties:
        roomId:   { type: integer }
        checkIn:  { type: string, format: date }
        checkOut: { type: string, format: date }
        guests:   { type: integer, minimum: 1, maximum: 4 }
    Booking:
      type: object
      properties:
        id:       { type: integer }
        status:   { type: string, enum: [pending, confirmed, checked_in, checked_out, cancelled] }
        total:    { type: number }
        deposit:  { type: number }
        refund:   { type: number, nullable: true }
\`\`\``,
    plain: [
      'When a client searches, it must send checkIn and checkOut as dates (YYYY-MM-DD) and at least 1 guest; otherwise the API must answer 400.',
      'When a booking is created, the API must answer 201 with the booking in status pending, 409 if the room is taken for those nights, and 422 if the input breaks a rule.',
      'When the deposit is paid for a booking that is not pending, the API must answer 409 and must not charge again.',
      'When a confirmed booking is changed, the API must re-price it and answer 409 if the new nights are taken.',
      'When a booking cannot be cancelled in its status, the API must answer 409; otherwise it must return the refund amount.',
      'The schema allows up to 4 guests for any room: the real limit is the room capacity, so the API must also check capacity (a single room holds 1 guest). The schema alone does not prove it.',
      'The contract has no idempotency key on the deposit call: a retried or double-clicked payment relies only on the 409 rule above.',
    ],
    tests: [
      'GET search with checkOut before checkIn, with guests=0 and with a date like 2027-02-30: 400.',
      'POST a valid booking: 201, status pending, the response matches the Booking schema.',
      'POST 2 guests for single room 103: 422, even though the schema allows up to 4.',
      'POST the deposit twice for the same booking: first 200, second 409, one deposit row in payments.',
      'PATCH a confirmed booking onto nights that are taken: 409. PATCH a checked-out booking: 409.',
      'POST cancel on a checked_out booking: 409 and no refund.',
      'Two POST /api/bookings at the same moment for the same room and nights: one 201, one 409.',
    ],
    unlockedBy: 'approach-and-criteria',
  },
  {
    id: 'state-diagram',
    type: 'State diagram',
    title: 'Booking life cycle (FSD v1.2, figure 5)',
    md: `**Functional Specification v1.2**, figure 5 *Booking life cycle*

\`\`\`
              deposit paid               check-in                check-out
  pending ----------------> confirmed ------------> checked_in ------------> checked_out
     |                       |     |
     | hold expires          |     | no-show: not checked in
     | (15 min) or           |     | by 23:59 hotel time on
     | guest cancels         |     | the check-in day
     |                       |     |
     |        guest cancels  |     |
     v                       v     v
  cancelled <----------------+-----+
\`\`\`

**Notes**

1. Any transition that is not drawn is rejected with *409 Conflict* and leaves the booking unchanged.
2. *cancelled* and *checked_out* are final states.
3. A review may be written only for a booking in *checked_out*.
4. Refunds on the way to *cancelled* follow the Guest Terms, section 7.`,
    plain: [
      'When the deposit is paid for a pending booking, the system must move it to confirmed.',
      'When a pending booking is not paid within 15 minutes, or the guest cancels it, the system must move it to cancelled.',
      'When a confirmed guest cancels, or has not checked in by 23:59 hotel time on the check-in day, the system must move the booking to cancelled.',
      'When the front desk checks a confirmed guest in, and later out, the system must move the booking to checked_in, then checked_out.',
      'When any other change of status is requested, the system must answer 409 Conflict and change nothing.',
      'When a booking is cancelled or checked out, it must never change status again.',
      'When a review is written, the booking must be checked out.',
    ],
    tests: [
      'Happy path in one test: pending, confirmed, checked_in, checked_out.',
      'pending to cancelled twice: once by letting the hold expire, once by cancelling.',
      'confirmed to cancelled twice: guest cancels, and a no-show after 23:59 hotel time.',
      'Invalid transitions: pending to checked_in, cancelled to confirmed, checked_out to cancelled: 409, status unchanged.',
      'Review a booking in each status: only checked_out is accepted.',
    ],
    unlockedBy: 'booking-life-cycle',
  },
  {
    id: 'cancellation-policy',
    type: 'Policy',
    title: 'Guest Terms and Conditions, section 7: Cancellation and refunds',
    md: `**StayWell Guest Terms and Conditions** (version 2026-09), published on the website and linked from every booking confirmation.

${POLICY_71_73}

7.4 Refunds are made to the original payment method within 10 business days.

7.5 Refund amounts are rounded to the nearest cent.

7.6 Bookings that are checked in or checked out cannot be cancelled.`,
    plain: [
      'When a guest cancels 48 hours or more before check-in, the system must refund the whole deposit.',
      'When a guest cancels less than 48 hours before check-in, but before check-in, the system must refund half of the deposit.',
      'When the guest is a no-show, the system must refund nothing.',
      'When a refund is made, it must go back to the card or account that paid, within 10 business days.',
      'When half of a deposit is not a whole number of cents, the system must round it to the nearest cent.',
      'When a booking is checked in or checked out, the system must refuse to cancel it.',
      'Open in the text, answered by the analyst: the 48 hours count back from 15:00 check-in in the hotel\'s own time zone (not the guest\'s, not the server\'s); exactly 48 hours is still free; a cancellation at or after 15:00 on the check-in day counts as a no-show.',
    ],
    tests: [
      'Cancel exactly 48 hours before 15:00 hotel time: full refund.',
      'Cancel 47 hours 59 minutes before: 50 percent.',
      'Cancel 1 minute before 15:00 on the check-in day: 50 percent. Cancel at 15:00 or later: no refund.',
      'Same cancellation moment for a Tokyo, a Lisbon and a New York hotel: each refund is decided in that hotel\'s local time.',
      'A Lisbon stay in July (summer time, UTC+1) cancelled 47.5 hours before: 50 percent, although counting in UTC would say 48.5 hours.',
      'Deposit 99.99 cancelled late: refund 50.00 (rounded to the nearest cent).',
      'Cancel a checked-in booking: rejected, no refund.',
    ],
    unlockedBy: 'dates-and-refund-table',
  },
  {
    id: 'rate-matrix',
    type: 'Fee matrix',
    title: 'Rate, supplement and tax matrix 2027 (standard double room)',
    md: `**Revenue management: rate matrix 2027**, standard double room, all hotels. Approved 2026-10-02.

| Season | Nights (both dates included) | Rate per night |
|---|---|---|
| Low | 1 January to 31 May, 1 September to 31 December | 80.00 |
| High | 1 June to 31 August | 120.00 |

| Supplement or discount | Rule |
|---|---|
| Extra guest | 15.00 per night for each guest beyond the second (maximum 4 guests) |
| Long stay | 10 % off the room total for stays of 7 nights or more |
| City tax | per person per night, paid at the hotel, **not** included in the quote: Lisbon 2.00 (first 7 nights only), Tokyo 1.50, New York 3.50 |

**Calculation rules**

- R1. Each night is priced with the season of its own date (a stay from 30 May to 2 June has 2 low and 1 high nights).
- R2. Supplements are added night by night.
- R3. The long-stay discount is applied to the sum of all nights.
- R4. The final total is rounded half up to 2 decimals. Refunds use the same rounding.`,
    plain: [
      'When a night falls between 1 June and 31 August (both included), the system must charge 120 for it; any other night costs 80.',
      'When a stay crosses a season border, the system must price every night with the season of that night, not of the check-in date.',
      'When there are 3 or 4 guests, the system must add 15 per night for each guest after the second; 5 or more guests are not allowed.',
      'When the stay is 7 nights or longer, the system must take 10 percent off the total.',
      'When the quote is shown, it must not include city tax, which the guest pays at the hotel.',
      'When the total has more than 2 decimals, the system must round it half up to the cent.',
      'Ambiguous: "room total" in the long-stay rule could mean with or without the extra-guest supplements. Revenue confirmed: the discount applies to the whole sum, supplements included.',
    ],
    tests: [
      '3 nights from 2027-03-01 for 2 guests: 240.00.',
      '3 nights from 2027-05-30: 80 + 80 + 120 = 280.00; 1 night on 31 August: 120.00.',
      '2 nights for 3 guests: 190.00; for 4 guests: 220.00; 5 guests: rejected.',
      '6 nights: no discount (480.00); 7 nights: 504.00 (10 percent off).',
      '7 nights for 3 guests in March: (80 + 15) x 7 x 0.9 = 598.50 (discount includes the supplement).',
      'Quote for Lisbon: no city tax in the total.',
      'A stay over 29 February 2028 is priced for every night.',
    ],
    unlockedBy: 'price-refund-tests',
  },
  {
    id: 'data-dictionary',
    type: 'Data dictionary',
    title: 'Booking database: bookings, rooms and payments',
    md: `**Data dictionary, booking database (PostgreSQL)**, schema version 14.

| Table.column | Type | Meaning and rules |
|---|---|---|
| hotels.time_zone | text | IANA time zone of the hotel, for example Asia/Tokyo |
| rooms.capacity | int | maximum number of guests, at least 1 |
| bookings.room_id | int | foreign key to rooms.id |
| bookings.check_in | date | arrival date, in the hotel's local calendar |
| bookings.check_out | date | departure date; later than check_in and at most 30 days after it |
| bookings.guests | int | 1 to rooms.capacity (checked by the API only, no database constraint) |
| bookings.status | text | pending, confirmed, checked_in, checked_out or cancelled |
| bookings.created_at | timestamptz | moment the booking was created (UTC, millisecond precision) |
| bookings.cancelled_at | timestamptz | moment of cancellation (UTC); NULL unless status is cancelled |
| payments.kind | text | deposit, balance or refund |
| payments.amount | numeric(10,2) | always positive; a refund is a separate row with kind refund |

**Known limitations**

1. No database constraint prevents two active bookings for the same room and night. Overlaps are prevented by the API only (ticket SW-140 plans an exclusion constraint).
2. A booking with no refund row has been refunded 0.`,
    plain: [
      'When a booking is stored, check_out must be after check_in and at most 30 days later.',
      'When a booking is stored, its number of guests must be between 1 and the capacity of its room, but only the API enforces this, so wrong data can still get in.',
      'When a booking is not cancelled, cancelled_at must be empty; when it is cancelled, cancelled_at holds the exact moment in UTC.',
      'When check-in times are compared with cancelled_at, the check-in date must first be placed in the hotel\'s time zone.',
      'When money is refunded, it is stored as a separate positive refund row; no row means nothing was refunded.',
      'Nothing in the database stops a double booking: only the API does.',
    ],
    tests: [
      'SQL: active bookings with more guests than their room capacity (should be none).',
      'SQL: pairs of active bookings of the same room whose nights overlap (should be none).',
      'SQL: bookings whose cancelled_at is set but status is not cancelled, or the other way round.',
      'SQL: bookings with check_out not after check_in, or longer than 30 nights.',
      'SQL: every refund recomputed from the policy in the hotel time zone and compared with the refund rows.',
    ],
    unlockedBy: 'sql-capacity',
  },
  {
    id: 'incident-double-booking',
    type: 'Incident report',
    title: 'INC-2026-031: two guests booked into the same room',
    md: `**INC-2026-031 Post-incident review**: SEV-2, status closed, owner: Booking platform team

**Summary.** On 14 November 2026 two guests arrived at StayWell New York Midtown with confirmed bookings for room 1204 for the same nights. One guest was moved to a partner hotel at StayWell's cost.

**Timeline (UTC)**

| Time | Event |
|---|---|
| 2026-10-20 18:22:41.305 | Booking A created for room 1204, 14 to 16 November |
| 2026-10-20 18:22:41.341 | Booking B created for room 1204, 13 to 15 November (36 ms later) |
| 2026-10-20 18:24 | Both deposits paid, both bookings confirmed |
| 2026-11-14 21:10 | Second guest arrives, room occupied; incident opened |

**Root cause.** The availability check (a SELECT) and the INSERT of the booking ran in separate transactions. Two requests arriving within milliseconds both saw the room as free.

**Corrective actions**

1. Lock the room row during the availability check and insert (release 3.8, done).
2. Add a regression test: send parallel booking requests for the same room and nights; exactly one must succeed, the others must get 409 Conflict and no deposit is taken (owner: QA, open).
3. Add a nightly data check that reports overlapping active bookings (owner: QA, open).
4. Add a database exclusion constraint (ticket SW-140, planned).`,
    plain: [
      'When two booking requests for the same room and overlapping nights arrive at the same moment, the system must confirm only one of them.',
      'When the second request loses, the API must answer 409 Conflict and must not take a deposit.',
      'The fix in release 3.8 is only protected if QA adds the regression test; until then the bug can come back unnoticed.',
      'Every night, a data check must report any overlapping active bookings that got through anyway.',
    ],
    tests: [
      'Regression TC-04: 10 parallel POST /api/bookings for room 1204, 14 to 16 November: exactly one 201, nine 409, one deposit.',
      'Partly overlapping parallel requests (13 to 15 and 14 to 16): still only one succeeds.',
      'Parallel requests for two different rooms: both succeed (the lock must not block unrelated rooms).',
      'Nightly SQL overlap check on the bookings table: no rows.',
      'Repeat the parallel test 20 times: a race can pass by luck once, so one green run proves little.',
    ],
    unlockedBy: 'sql-double-booking',
  },
];

const step = (stage, o) => ({ ...o, stage, concept: stage });
const quizStep = (stage, o, artifact) => ({ ...quiz({ ...o, concept: stage }), stage, artifact });

module.exports = {
  id: 'hotel-booking',
  type: 'project',
  kindLabel: 'Web + API',
  level: 'Intermediate',
  title: 'StayWell',
  logo: 'icon:calendar',
  color: '#F59E0B',
  langs: ['quiz', 'sql', 'mongodb', 'javascript', 'python'],
  blurb: 'Test a hotel booking site and its API: dates, money, time zones and double bookings.',
  about: `**StayWell** is a hotel booking website with a public booking API. Guests search rooms by dates and
number of guests, book, pay a deposit, change their stay or cancel it under a refund policy. Behind the
scenes every booking moves through a life cycle, prices change with the season and three hotels live in
three different time zones. That is a lot of room for expensive bugs.

You will test it the way a QA engineer on the team would:

- **Plan**: read the source documents (BRD, policy, user stories, API contract...) with a four-step method, agree on scope, rank the risks (double booking, money,
  dates and time zones, concurrency), choose a mix of UI and API tests and set entry and exit criteria.
- **Design**: model the booking life cycle with state-transition testing, find the date boundaries,
  build the cancellation decision table and write unit tests for the price and refund rules that must
  catch every hidden bug.
- **Execute**: write an overlap detector for the API tests, then hunt real defects in the PostgreSQL
  booking database and in the MongoDB reviews store.
- **Report**: write the bug report for the double booking and give the go or no-go recommendation.`,
  product: {
    name: 'StayWell',
    tagline: 'Book the right room, at the right price, in any time zone.',
    platform: 'Web (desktop and mobile browsers) and a public REST API',
    description: `StayWell runs hotels in **Lisbon**, **Tokyo** and **New York**. Travellers use the website to search
for a room, book it and pay a deposit; travel agencies and the mobile app use the same **booking API**.
The front desk uses an internal tool on the same API to check guests in and out.

| Endpoint | What it does |
|---|---|
| \`GET /api/rooms/search?checkIn=2027-03-10&checkOut=2027-03-12&guests=2\` | Free rooms for those nights and that many guests, with the total price |
| \`POST /api/bookings\` | Creates a **pending** booking that holds the room for 15 minutes |
| \`POST /api/bookings/{id}/deposit\` | Pays the 30 percent deposit: the booking becomes **confirmed** |
| \`PATCH /api/bookings/{id}\` | Changes the dates or the number of guests (availability and price are checked again) |
| \`POST /api/bookings/{id}/cancel\` | Cancels the booking and refunds the deposit by the policy |
| \`POST /api/bookings/{id}/check-in\` and \`/check-out\` | Front desk actions |

| Business rule | Value |
|---|---|
| Check-in and check-out | check-in from 15:00, check-out until 11:00, in the **hotel's local time** |
| Length of stay | 1 to 30 nights; check-out must be after check-in |
| Guests | 1 up to the capacity of the room |
| Seasonal pricing | high season from 1 June to 31 August, each night priced on its own date |
| Deposit | 30 percent of the total, paid to confirm the booking |
| Cancellation | free until 48 hours before check-in, 50 percent refund after that, no refund for no-shows |
| Reviews | only after the stay has ended (booking checked out) |`,
    features: [
      'Room search by dates and number of guests, with seasonal prices',
      'Booking with a 15-minute hold and a 30 percent deposit',
      'Change of dates or guests on an existing booking',
      'Cancellation with a time-based refund policy',
      'Booking life cycle: pending, confirmed, checked_in, checked_out, cancelled',
      'Front desk check-in and check-out',
      'Guest reviews after the stay',
      'Three hotels in three time zones',
    ],
    userStories: [
      {
        as: 'traveller',
        want: 'to search rooms by dates and number of guests',
        so: 'I only see rooms I can really book',
        acceptance: [
          'Check-out must be after check-in, and a stay is 1 to 30 nights',
          'Only rooms with enough capacity and no overlapping booking are listed',
          'The price shown is the total for the stay, with the season of every night applied',
        ],
      },
      {
        as: 'traveller',
        want: 'to book a room and pay a deposit',
        so: 'the room is guaranteed for me',
        acceptance: [
          'A new booking is pending and holds the room for 15 minutes',
          'Paying the 30 percent deposit confirms the booking',
          'Two travellers can never hold the same room for the same night, even when they book at the same second',
        ],
      },
      {
        as: 'traveller',
        want: 'to cancel my booking',
        so: 'I get my money back when my plans change',
        acceptance: [
          'Cancelling 48 hours or more before check-in (15:00 hotel time) refunds the whole deposit',
          'Cancelling later, but before check-in, refunds 50 percent of the deposit',
          'A no-show gets no refund',
          'Checked-in and checked-out bookings cannot be cancelled',
        ],
      },
      {
        as: 'front desk agent',
        want: 'to check guests in and out',
        so: 'the room status is always correct',
        acceptance: [
          'Only confirmed bookings can be checked in',
          'Only checked-in bookings can be checked out',
        ],
      },
      {
        as: 'guest who stayed',
        want: 'to write a review',
        so: 'other travellers can choose well',
        acceptance: [
          'Only a booking that is checked out can be reviewed',
          'The review is dated after the check-out',
        ],
      },
    ],
  },
  docs: DOCS,
  data: { tables: ['hotels', 'rooms', 'guests', 'bookings', 'payments'], collections: ['stays', 'reviews'] },
  concepts: [
    { id: 'plan', title: 'Test planning', blurb: 'Reading source documents, scope, risks, approach, entry and exit criteria.' },
    { id: 'design', title: 'Test design', blurb: 'State transitions, date boundaries, a decision table and unit tests for money rules.' },
    { id: 'execute', title: 'Test execution', blurb: 'An overlap detector, SQL and MongoDB checks that find real defects.' },
    { id: 'report', title: 'Reporting', blurb: 'A bug report for a race condition and the go or no-go call.' },
  ],
  exercises: [
    // =============================================================== PLAN
    quizStep('plan', {
      id: 'read-the-documents',
      title: 'Read the Source Documents',
      difficulty: 'easy',
      blurb: 'Learn the four-step reading method on the BRD, the policy and the user stories.',
      instructions: `# Read the Source Documents

Before you test anything you need to know what **correct** means. In a real team that knowledge is spread
over documents written by different people: a **BRD** (business requirements), a **policy**, **user
stories** with Given/When/Then scenarios, an **API contract**, a **data dictionary**, sometimes an
**incident report**. StayWell's are on the **Documents** tab of the project page.

Documents are written for many readers, so they are never perfect. Testers read them with a method:

| Step | What you do | Example on BR-3.2.2 "The check-out date must be later than the check-in date." |
|---|---|---|
| 1. Skim | mark the actors, every *shall* or *must*, numbers, conditions and outcomes | actor: guest; *must*; check-out, check-in; "later than" |
| 2. Restate | rewrite each rule as one plain sentence: "When ..., the system must ..." | When a guest books, the system must reject a check-out date that is not after the check-in date. |
| 3. Question | list what is ambiguous or missing, and the question you would ask the analyst | Is a same-day booking (0 nights) ever allowed, for example for day use? |
| 4. Derive tests | positive, negative and boundary test ideas | 10 to 11 March: accepted; 10 to 10 March: rejected; 10 to 9 March: rejected |

Step 2 is harder than it looks: the plain sentence must keep **every** condition of the original and add
**nothing** that is not written. Step 3 is where testers save the most money: an ambiguity found now costs
one message to the analyst; found after release it costs refunds, angry guests and a hotfix.

The reading also sets the **scope**: what you will test and, just as important, what you will not.

## Your task
Open the **Documents** tab and read the BRD section 3.2 and the user stories SW-112 and SW-118. Then apply
the method to the excerpts in the questions. Your answers become the **Scope** section of the living test
plan, and completing this step reveals the plain-language version and the test ideas of those documents.`,
      hints: [
        'A correct restatement keeps every condition (who, when, how much, within what time) and adds nothing.',
        'An ambiguity is a phrase two careful readers could understand differently. Ask: whose clock, which hour, what exactly at the border?',
        'Good test ideas come in groups: the example from the document, the boundaries next to it, and the invalid cases.',
      ],
      questions: [
        {
          q: 'Which plain sentence restates **BR-3.2.5** correctly?',
          docTitle: 'BRD v2.3, section 3.2',
          doc: BR_325,
          options: [
            'When a booking is created, the system must charge the full price.',
            'When the guest pays 30 percent of the total within the 15-minute hold, the system must confirm the booking; when the hold ends without payment, it must cancel the booking and free the room.',
            'When the deposit is paid, at any time, the system must confirm the booking.',
            'When the hold ends without payment, the system must keep the room for the guest until midnight.',
          ],
          answer: 1,
          why: 'It keeps every element: the amount (30 percent), the time limit (the hold), both outcomes (confirmed, or cancelled with the room released) and adds nothing.',
          hint: 'Check each option against every clause of the rule, including the "If not" sentence.',
        },
        {
          q: 'What is **ambiguous or missing** in BR-3.2.7? Pick the questions you would ask the analyst. (select all that apply)',
          docTitle: 'BRD v2.3, section 3.2',
          doc: BR_327,
          options: [
            'Must the new dates and number of guests be checked again for availability and room capacity?',
            'What happens to the deposit when the new price is higher or lower?',
            'When the check-in date moves, does the 48-hour free-cancellation deadline move with it?',
            'Which colour is the Modify button?',
          ],
          answer: [0, 1, 2],
          why: 'The rule only says "re-priced". It is silent on availability, capacity, the deposit difference and the cancellation deadline, and each gap can lose money or double-book a room. The button colour changes no behaviour.',
          hint: 'Keep the questions whose answer changes what the system does with rooms or money.',
        },
        {
          q: 'Which questions about the cancellation policy must be answered **before** you can write expected results? (select all that apply)',
          docTitle: 'Guest Terms and Conditions, section 7',
          doc: POLICY_71_73,
          options: [
            'In whose time zone are the 48 hours counted: the hotel\'s, the guest\'s or the server\'s?',
            'From which hour of the check-in day are the 48 hours counted: midnight or the 15:00 check-in time?',
            'Is a cancellation at exactly 48 hours free (7.1) or charged 50 percent (7.2)?',
            'Which font is used in the refund email?',
          ],
          answer: [0, 1, 2],
          why: 'Time zone, reference hour and the exact border each move a cancellation from one refund to another. "Until 48 hours before check-in" does not say any of them. The font changes no money.',
        },
        {
          q: 'Which test ideas follow from **SW-112** and its boundaries? (select all that apply)',
          docTitle: 'User story SW-112',
          doc: STORY_SW112,
          options: [
            'Cancel on 9 February at 20:00 Tokyo time: status cancelled, refund 54.00',
            'Cancel exactly 48 hours before 15:00 Tokyo time on 10 February (7 February at 15:00): refund 108.00',
            'Cancel a checked-out booking: 409 Conflict and no refund row in the database',
            'Cancel a booking and check that the hotel photos still load',
          ],
          answer: [0, 1, 2],
          why: 'The first is a scenario as written (positive), the second is the boundary between the two scenarios, the third is the negative scenario checked down to the data. Photos are unrelated to the story.',
        },
        {
          q: 'After reading the documents, which items are **in scope** for this project? (select all that apply)',
          options: [
            'Room search by dates and guests, in the UI and the API',
            'Booking, deposit payment, changes and cancellation refunds',
            'Load testing the servers of the external payment provider',
            'Booking states and the stored data in PostgreSQL and MongoDB',
          ],
          answer: [0, 1, 3],
          why: 'StayWell owns search, booking, refunds and its own data. The payment provider is a third party: we test our integration with it, not its servers.',
        },
      ],
    }, {
      section: 'Scope',
      md: `**Product under test:** StayWell website and booking API (search, booking, deposit, change, cancellation, check-in and check-out, reviews), plus the data stored in PostgreSQL and MongoDB.

| In scope | Out of scope |
|---|---|
| Room search by dates and guests (UI and API) | Load testing of the external payment provider |
| Booking, 15-minute hold and 30 percent deposit | Hotel marketing pages and the blog |
| Changes and cancellations with the refund policy | Native mobile apps (they use the same API) |
| Booking life cycle and front desk actions | Accounting exports |
| Seasonal prices and the three hotel time zones | |
| Data checks in PostgreSQL (bookings, payments) and MongoDB (stays, reviews) | |

**Open questions answered by the product owner:** the 48 hours count back from 15:00 in the **hotel's** time zone; a cancellation at exactly 48 hours is still free; a cancellation at or after 15:00 on the check-in day is a no-show; a change of dates or guests (BR-3.2.7) re-checks availability and capacity, and the deposit difference is charged or refunded.`,
    }),
    quizStep('plan', {
      id: 'risks',
      title: 'Rank the Risks',
      difficulty: 'easy',
      blurb: 'Find where StayWell can hurt guests and money the most, and test there first.',
      instructions: `# Rank the Risks

You never have time to test everything equally. **Risk-based testing** spends the effort where a failure
would hurt most. For each risk, estimate two things:

- **Likelihood**: how probable is the failure? (complex logic, concurrency and new code are more likely to fail)
- **Impact**: how bad is it if it happens? (money lost, a guest with no room, legal trouble)

| Risk area | Example failure | Likelihood | Impact |
|---|---|---|---|
| Double booking | two guests confirmed for room 101 on the same night | Medium | High |
| Money | a refund that ignores the policy, a deposit charged twice | Medium | High |
| Dates and time zones | the 48 hours counted in UTC instead of Tokyo time | High | High |
| Concurrency | two requests at the same second both succeed | Medium | High |
| Search usability | the date picker opens on the wrong month | Medium | Low |

High likelihood **and** high impact means: test first, test deeper, test at several levels (API, UI and data).

**Concurrency** deserves a special note: a double booking almost never shows up when one tester clicks
through the UI. It appears when two requests arrive at the same moment, so you have to provoke it on
purpose, for example by sending two API requests in parallel.

## Your task
Answer the questions. Your answers become the **Risks** section of the test plan.`,
      hints: [
        'Multiply in your head: high likelihood with high impact beats everything else.',
        'Daylight saving time and the hotel location both change the offset from UTC.',
        'A race condition needs two requests at the same moment, not one after the other.',
      ],
      questions: [
        {
          q: 'Which risk deserves the **most** test effort?',
          options: [
            'The footer shows last year in the copyright line',
            'Two travellers booking room 101 for the same night at the same second are both confirmed',
            'The search page loads 200 ms slower on old phones',
            'A hotel photo is blurry',
          ],
          answer: 1,
          why: 'A double booking leaves a guest without a room at the desk: high impact on money and reputation, and parallel requests make it likely at busy times.',
        },
        {
          q: 'Why are dates and time zones a **high** risk for StayWell? (select all that apply)',
          options: [
            'The 48-hour rule counts back from 15:00 in the hotel\'s local time',
            'Daylight saving time changes the offset from UTC twice a year in Lisbon and New York',
            'The guest\'s browser can be in a different time zone than the hotel',
            'Time zones only matter for airlines',
          ],
          answer: [0, 1, 2],
          why: 'Three hotels, three offsets, two of them with daylight saving, and guests booking from anywhere: one wrong conversion moves a cancellation to the other side of the 48-hour line.',
        },
        {
          q: 'Which test can reveal a **double booking** caused by concurrency?',
          options: [
            'Book room 101 once and check the confirmation email',
            'Send two POST /api/bookings requests for room 101 and the same nights at the same moment, then check that exactly one succeeds',
            'Book two different rooms one after the other',
            'Open the search page in two tabs',
          ],
          answer: 1,
          why: 'Only parallel requests for the same room and nights exercise the race. Afterwards you check both the responses (one 201, one 409) and the database (one active booking).',
        },
        {
          q: 'Which of these are **money** risks? (select all that apply)',
          options: [
            'The deposit is charged twice when the guest double-clicks Pay',
            'A refund does not follow the cancellation policy',
            'A 50 percent refund is rounded the wrong way',
            'Room photos load slowly',
          ],
          answer: [0, 1, 2],
          why: 'All three move money in the wrong amount. Slow photos are a performance and usability risk, not a money risk.',
        },
      ],
    }, {
      section: 'Risks',
      md: `| Risk | Likelihood | Impact | How we test it |
|---|---|---|---|
| Double booking of a room | Medium | High | Parallel API requests for the same room and nights; SQL check for overlapping active bookings |
| Refund does not follow the policy | Medium | High | Decision table and unit tests; SQL check of every refund against the policy |
| 48 hours counted in the wrong time zone | High | High | Boundary tests in each hotel's time zone, including daylight saving dates |
| More guests than the room capacity | Medium | Medium | API tests on create and change; SQL check of guests against capacity |
| Deposit charged twice | Low | High | Repeat the deposit request; check payments per booking |
| Reviews from guests who never stayed | Medium | Low | MongoDB check of reviews against finished stays |
| Date picker usability | Medium | Low | A short exploratory UI session |`,
    }),
    quizStep('plan', {
      id: 'approach-and-criteria',
      title: 'Approach, Entry and Exit Criteria',
      difficulty: 'easy',
      blurb: 'Mix UI, API and data tests, and agree when testing starts and when it is done.',
      instructions: `# Approach, Entry and Exit Criteria

StayWell has a website **and** an API on top of the same rules. A good approach tests each rule at the
cheapest level that can prove it, and keeps a few end-to-end checks on top:

| Level | What we test there | StayWell example |
|---|---|---|
| Unit | pure rules with many combinations | price and refund functions, every boundary |
| API | business flows, states, errors, concurrency | POST /api/bookings twice in parallel, cancel a checked-out booking |
| UI | what only the user sees | the search form, the date picker, the cancel dialog shows the right refund |
| Data | what was really stored | SQL and MongoDB checks of bookings, payments and reviews |

Why not test everything through the UI? It is slow and fragile, and it cannot send two requests at the
same millisecond. Why not only the API? Because a guest never sees the API: a correct refund is useless
if the cancel dialog shows the wrong amount.

**Entry criteria** say when testing can **start** (the build is deployed, test data is loaded...).
**Exit criteria** say when testing is **done** and a release decision can be made (all high-priority
cases run, no open critical bug in booking or money...).

## Your task
Answer the questions. Your answers become the **Approach and criteria** section of the test plan.`,
      hints: [
        'Many combinations belong at the cheapest, fastest level.',
        'Entry criteria are about being ready to test; exit criteria are about being done.',
        'An API can answer 201 Created and still store the wrong data.',
      ],
      questions: [
        {
          q: 'Where should the many combinations of the 48-hour refund rule be tested?',
          options: [
            'Only through the UI, clicking through each case',
            'In unit or API tests with a table of inputs, plus one UI test that the cancel dialog shows the refund',
            'Only in production, by watching real cancellations',
            'Nowhere: reading the code is enough',
          ],
          answer: 1,
          why: 'Fast low-level tests cover every row of the decision table; one UI test proves the result reaches the guest.',
        },
        {
          q: 'Which of these is an **entry** criterion?',
          options: [
            'The build is deployed to the test environment, the test data is loaded and the API documentation is available',
            'No Critical bug is open',
            'All test cases have been executed',
            'The release notes are published',
          ],
          answer: 0,
          why: 'Entry criteria describe what must be ready before testing starts. The other options describe the end of testing or of the release.',
        },
        {
          q: 'Which are good **exit** criteria for StayWell? (select all that apply)',
          options: [
            'All High priority test cases have been executed',
            'No open Critical or Major bug in booking, payment or refund',
            'The tester feels confident',
            'Every bug ever found is fixed, including cosmetic ones',
          ],
          answer: [0, 1],
          why: 'Exit criteria must be measurable and realistic. A feeling is not measurable, and zero cosmetic bugs would block almost every release.',
        },
        {
          q: 'Why do we also check the **database** after an API test?',
          options: [
            'The API can answer 201 Created while the stored booking has the wrong status, dates or amounts',
            'Database checks replace all API tests',
            'Because the UI cannot be tested',
            'To make the test suite slower',
          ],
          answer: 0,
          why: 'The response is only what the server says. The stored data is what the hotel acts on: a second confirmed booking in the table is a double booking, whatever the API said.',
        },
      ],
    }, {
      section: 'Approach and criteria',
      md: `| Level | Focus | Tools |
|---|---|---|
| Unit | price and refund rules, every boundary | Jest, pytest |
| API | life cycle, validation, parallel booking requests | HTTP client tests (JavaScript and Python) |
| UI | search form, booking flow, cancel dialog | a few end-to-end browser tests |
| Data | bookings, payments, stays and reviews | SQL (PostgreSQL), MongoDB queries |

**Entry criteria:** build deployed to the test environment; seed data for the three hotels loaded; API documentation available; payment provider in test mode.

**Exit criteria:** all High priority test cases executed; no open Critical or Major bug in booking, payment or refund; every failed case linked to a bug; the remaining risks accepted by the product owner.`,
    }),

    // =============================================================== DESIGN
    quizStep('design', {
      id: 'booking-life-cycle',
      title: 'Booking Life Cycle',
      difficulty: 'medium',
      blurb: 'Use state-transition testing to cover every valid and invalid status change.',
      instructions: `# Booking Life Cycle

A booking is not just a row: it moves through **states**. **State-transition testing** draws those states,
the **events** that move a booking between them, and then tests every arrow, plus the arrows that must
**not** exist.

| From | Event | To |
|---|---|---|
| pending | deposit paid | confirmed |
| pending | guest cancels, or the 15-minute hold expires | cancelled |
| confirmed | guest cancels (refund by the policy) | cancelled |
| confirmed | check-in day ends without the guest (no-show) | cancelled |
| confirmed | front desk checks the guest in | checked_in |
| checked_in | front desk checks the guest out | checked_out |

Every pair that is **not** in the table is an **invalid transition** and must be rejected, for example
checked_out to cancelled (a guest who stayed cannot ask for the deposit back) or cancelled to confirmed
(a cancelled booking does not come back to life: the room may already be sold again).

| Kind of test | Example |
|---|---|
| Valid transition | pay the deposit of a pending booking: it becomes confirmed |
| Invalid transition | POST /api/bookings/1001/cancel on a checked-out booking: 409 Conflict, status unchanged |
| A path through several states | pending, confirmed, checked_in, checked_out in one test |

Rules that depend on a state belong here too: only a **checked_out** booking may be reviewed.

## Your task
Answer the questions. Your answers add the life-cycle test cases to the **test-case board**.`,
      hints: [
        'A transition is valid only if it appears in the table, exactly in that direction.',
        'For an invalid action the API must say no AND leave the data as it was.',
        'A long path through the happy flow covers several arrows in one test.',
      ],
      questions: [
        {
          q: 'Which transitions are **invalid** and must be rejected? (select all that apply)',
          options: [
            'checked_out to cancelled',
            'pending to checked_in',
            'cancelled to confirmed',
            'confirmed to checked_in',
          ],
          answer: [0, 1, 2],
          why: 'Only confirmed to checked_in is in the table. A pending booking has not paid, a cancelled one may have lost its room, and a finished stay cannot be cancelled.',
        },
        {
          q: 'The front desk tool sends `POST /api/bookings/1001/cancel` for a booking that is already **checked_out**. What is the expected result?',
          options: [
            '200 OK and the status becomes cancelled',
            '409 Conflict (or 422) with a clear error, and the booking stays checked_out with no refund',
            '500 Internal Server Error',
            '404 Not Found',
          ],
          answer: 1,
          why: 'The booking exists (so not 404) but the action is not allowed in its current state. The API must refuse it and change nothing, especially not create a refund.',
        },
        {
          q: 'Which single test path covers the **most** valid transitions?',
          options: [
            'pending, cancelled',
            'pending, confirmed, cancelled',
            'pending, confirmed, checked_in, checked_out',
            'confirmed, checked_in',
          ],
          answer: 2,
          why: 'It walks three arrows (deposit, check-in, check-out). You still need separate paths for the three ways into cancelled.',
        },
        {
          q: 'A guest wants to post a review. In which state must the booking be?',
          options: ['pending', 'confirmed', 'checked_in', 'checked_out'],
          answer: 3,
          why: 'Only a guest whose stay has ended has something to review. A review from a pending, confirmed or still checked-in booking is a data defect.',
        },
        {
          q: 'Two guests send the deposit for **the last free room** on the same nights at the same moment. What must be true afterwards?',
          options: [
            'Both bookings are confirmed: the hotel can sort it out at the desk',
            'Exactly one booking is confirmed and charged; the other request fails with 409 Conflict and nobody else is charged',
            'Both requests fail',
            'The one with the higher total wins, both are charged',
          ],
          answer: 1,
          why: 'One room, one night, one confirmed booking. The loser gets a clear error and no money taken. This is the concurrency test case for the board.',
        },
      ],
    }, {
      testCases: [
        { id: 'TC-01', title: 'Paying the deposit moves a pending booking to confirmed', priority: 'High', type: 'Functional' },
        { id: 'TC-02', title: 'A confirmed booking can be cancelled by the guest', priority: 'High', type: 'Functional' },
        { id: 'TC-03', title: 'Invalid transitions are rejected with 409 and change nothing (for example checked_out to cancelled)', priority: 'High', type: 'Negative' },
        { id: 'TC-04', title: 'Parallel requests for the same room and nights: exactly one booking is confirmed', priority: 'High', type: 'Concurrency' },
        { id: 'TC-05', title: 'Only checked-out guests can post a review', priority: 'Medium', type: 'Functional' },
      ],
    }),
    quizStep('design', {
      id: 'dates-and-refund-table',
      title: 'Date Boundaries and the Refund Table',
      difficulty: 'medium',
      blurb: 'Find the date boundaries and turn the cancellation policy into a decision table.',
      instructions: `# Date Boundaries and the Refund Table

**Boundary value analysis** tests the edges of every range, because that is where \`<\` and \`<=\` get
mixed up. For StayWell the ranges are about dates:

| Input | Boundaries to test |
|---|---|
| Length of stay | 0 nights (same-day check-out: invalid), 1, 30, 31 (invalid) |
| Order of dates | check-out before check-in (invalid) |
| Calendar | a stay over 29 February 2028, a stay across a month end, a stay across 1 June (season change) |
| Guests | 0 (invalid), 1, room capacity, capacity + 1 (invalid) |

A **decision table** lists the conditions of a rule and the action for every combination, so no case is
forgotten. The cancellation policy, measured in hours before check-in at **15:00 hotel local time**:

| Rule | R1 | R2 | R3 |
|---|---|---|---|
| Hours before check-in | 48 or more | less than 48, more than 0 | 0 or less (no-show) |
| Refund of the deposit | 100 percent | 50 percent | none |

Each column becomes at least one test, and each border between columns gets boundary tests: exactly
48 hours, just under 48 hours, and exactly at check-in time.

**Time zones** decide which side of the border you are on. Tokyo is UTC+9, so check-in at 15:00 on 10 February
in Tokyo is 06:00 UTC on 10 February. A cancellation at 10:00 UTC on 8 February is therefore 44 hours before
check-in, not 53.

## Your task
Answer the questions. Your answers add the date and refund test cases to the board.`,
      hints: [
        'Same-day check-in and check-out means zero nights.',
        '2028 is a leap year: count the nights from 28 February to 1 March.',
        'Convert the check-in time to UTC first, then count the hours.',
      ],
      questions: [
        {
          q: 'Which searches must be **rejected**? (select all that apply)',
          options: [
            'Check-in 10 March, check-out 10 March',
            'Check-in 10 March, check-out 9 March',
            'Check-in 1 March, check-out 31 March (30 nights)',
            'Check-in 1 March, check-out 1 April (31 nights)',
          ],
          answer: [0, 1, 3],
          why: 'Zero nights and a check-out before check-in are invalid; 30 nights is the longest valid stay and 31 is one too many.',
        },
        {
          q: 'Which set of values tests the **length of stay** boundaries best?',
          options: ['1, 15, 30', '0, 1, 30, 31', '5, 10, 20', '1 and 31 only'],
          answer: 1,
          why: 'For a range of 1 to 30, test both edges and one step outside each: 0, 1, 30 and 31.',
        },
        {
          q: 'A guest books from **28 February 2028** to **1 March 2028**. How many nights should the price include?',
          options: ['1', '2', '3'],
          answer: 1,
          why: '2028 is a leap year: the nights of 28 and 29 February. A system that forgets 29 February charges one night.',
        },
        {
          q: 'Tokyo hotel (UTC+9), check-in 15:00 local time on 10 February. The guest paid a deposit of **108** and cancels on 8 February at **10:00 UTC**. What is the correct refund?',
          options: ['108', '54', '0'],
          answer: 1,
          why: 'Check-in is 06:00 UTC on 10 February, so the cancellation is 44 hours before: rule R2, 50 percent = 54. Counting in UTC would wrongly give 53 hours and a full refund.',
          hint: 'Convert 15:00 Tokyo time to UTC first, then count the hours.',
        },
        {
          q: 'Which cancellation times are **boundary** tests for the policy? (select all that apply)',
          options: [
            'Exactly 48 hours before check-in',
            '47 hours 59 minutes before check-in',
            'Exactly at the check-in time',
            '10 days before check-in',
          ],
          answer: [0, 1, 2],
          why: 'They sit right on or next to a border between two columns of the table. 10 days before is a good representative of R1, but not a boundary.',
        },
      ],
    }, {
      testCases: [
        { id: 'TC-06', title: 'Check-out on or before check-in is rejected', priority: 'High', type: 'Boundary' },
        { id: 'TC-07', title: '30 nights are accepted, 31 nights are rejected', priority: 'Medium', type: 'Boundary' },
        { id: 'TC-08', title: 'A stay over 29 February 2028 is priced for every night', priority: 'Low', type: 'Boundary' },
        { id: 'TC-09', title: 'Bookings above the room capacity are rejected (create and change)', priority: 'High', type: 'Functional' },
        { id: 'TC-10', title: 'The refund follows the 48-hour rule in the hotel time zone', priority: 'High', type: 'Functional' },
        { id: 'TC-11', title: 'A no-show gets no refund', priority: 'High', type: 'Functional' },
      ],
    }),
    step('design', {
      id: 'price-refund-tests',
      title: 'Price and Refund Rules: Write the Tests',
      kind: 'write-tests',
      difficulty: 'medium',
      blurb: 'Write unit tests for the price and refund functions that catch 11 hidden bugs.',
      instructions: `# Price and Refund Rules: Write the Tests

The booking API computes every price and every refund with two small functions (see **Code under test**).
Money logic is where a one-character slip, \`>\` instead of \`>=\`, costs real money on every booking. So
before any UI test, the team wants fast unit tests that pin down every rule and every boundary from your
decision table.

| Rule | Value |
|---|---|
| Night rate | 80, or 120 in high season (1 June to 31 August); each night is priced on its own date |
| Extra guests | 15 per night for every guest beyond the second |
| Limits | 1 to 30 nights and 1 to 4 guests, otherwise RangeError (JavaScript) or ValueError (Python) |
| Long stays | 7 nights or more: 10 percent off the total |
| Refund | 48 hours or more before check-in: all of it; less, but before check-in: half; at or after check-in: nothing |

| Function | JavaScript | Python |
|---|---|---|
| price of a stay | \`quoteStay(checkIn, nights, guests)\` | \`quote_stay(check_in, nights, guests)\` |
| refund | \`cancellationRefund(paid, hoursBeforeCheckIn)\` | \`cancellation_refund(paid, hours_before_check_in)\` |

A worked example: 3 nights from 30 May for 3 guests are 30 May (80 + 15), 31 May (80 + 15) and
1 June (120 + 15), so \`quoteStay('2027-05-30', 3, 3)\` returns **325**.

Testing an error, in both languages:

\`\`\`js
expect(() => quoteStay('2027-03-01', 31, 2)).toThrow(RangeError);
\`\`\`

\`\`\`python
with pytest.raises(ValueError):
    quote_stay("2027-03-01", 31, 2)
\`\`\`

## How you are graded
1. All your tests must **pass** on the correct code.
2. They must **fail** on 11 hidden buggy copies of it (**mutants**), each with one small change such as
   an off-by-one boundary or a wrong percentage.

## Your task
Write at least 6 tests that pass on the code under test and catch every mutant. Think in boundaries:
each rule in the table has an edge, and each edge deserves a test on both sides.`,
      hints: [
        'Boundaries first: nights 30 and 31, guests 4 and 5, the discount at 6 and 7 nights, refunds at exactly 48 hours and at exactly 0 hours.',
        'For the season, price a stay that starts on 30 May for 3 nights (80 + 80 + 120 = 280) and a single night on 31 August (120).',
        'Check the guest fee from both sides: 2 guests pay only the night rate (2 nights = 160), 3 guests pay 15 more per night (2 nights = 190). For refunds, also try a negative number of hours.',
      ],
      minTests: 6,
      app: pricing.app,
      mutants: pricing.mutants,
      starter: pricing.starter,
      solution: pricing.solution,
      artifact: {
        testCases: [
          { id: 'TC-12', title: 'Seasonal rate switches on 1 June and ends after 31 August, night by night', priority: 'Medium', type: 'Functional' },
          { id: 'TC-13', title: 'The long-stay discount starts at exactly 7 nights', priority: 'Low', type: 'Boundary' },
        ],
      },
    }),

    // =============================================================== EXECUTE
    step('execute', {
      id: 'sql-capacity',
      title: 'Too Many Guests in One Room',
      kind: 'sql',
      difficulty: 'medium',
      blurb: 'JOIN bookings with rooms and find active bookings above the room capacity.',
      instructions: `# Too Many Guests in One Room

The API checks the number of guests when a booking is **created**. But bookings can also be changed
(\`PATCH /api/bookings/{id}\`), imported by travel agencies or edited by an admin tool. Any of these
paths can skip the check. A quick look at the stored data tells you whether a rule really holds.

The capacity lives in \`rooms\`, the number of guests in \`bookings\`, so you **JOIN** the two tables:

\`\`\`sql
SELECT b.id, r.number, b.guests, r.capacity
FROM bookings b
JOIN rooms r ON r.id = b.room_id;
\`\`\`

| booking | room | guests | capacity | OK? |
|---|---|---|---|---|
| 1015 | 1206 (suite) | 3 | 3 | yes: exactly full is allowed |
| 1007 | 103 (single) | 2 | 1 | not a live problem: the booking is cancelled |

## Your task
List every booking that is **not cancelled** and has **more guests than its room's capacity**.
Return the columns **booking id, room number, guests, capacity**, ordered by booking id.

${SCHEMA}`,
      hints: [
        'Join with `JOIN rooms r ON r.id = b.room_id`, then filter with WHERE.',
        "Two conditions: `b.guests > r.capacity` and `b.status <> 'cancelled'`.",
        "SELECT b.id, r.number, b.guests, r.capacity FROM bookings b JOIN rooms r ON r.id = b.room_id WHERE b.guests > r.capacity AND b.status <> 'cancelled' ORDER BY b.id;",
      ],
      seedSql,
      starter: { sql: `-- Every booking with its room. Add the conditions that make it a defect.
SELECT b.id, r.number, b.guests, r.capacity
FROM bookings b
JOIN rooms r ON r.id = b.room_id
-- TODO: WHERE ...
ORDER BY b.id;
` },
      solution: `SELECT b.id AS booking_id, r.number AS room, b.guests, r.capacity
FROM bookings b
JOIN rooms r ON r.id = b.room_id
WHERE b.status <> 'cancelled'
  AND b.guests > r.capacity
ORDER BY b.id;`,
      ordered: true,
      artifact: {
        results: [{ id: 'TC-09', status: 'fail', bug: 'BUG-1' }],
        bugs: [{
          id: 'BUG-1',
          title: 'Booking 1006 is confirmed with 5 guests in family room 102 (capacity 4)',
          severity: 'Major',
          priority: 'High',
          steps: '1. Query the active bookings joined with their rooms.\n2. Compare bookings.guests with rooms.capacity.\n3. Booking 1006 (Lisbon, room 102, 2 to 9 April 2027) has 5 guests.',
          expected: 'No active booking has more guests than its room capacity; create and change requests above capacity are rejected with 422.',
          actual: 'Booking 1006 is confirmed with 5 guests in a room for 4. The change endpoint probably skips the capacity check.',
        }],
      },
    }),
    step('execute', {
      id: 'find-overlaps',
      title: 'An Overlap Detector for the API Tests',
      kind: 'implement',
      difficulty: 'medium',
      blurb: 'Write the helper that decides whether two bookings hold the same room on the same night.',
      instructions: `# An Overlap Detector for the API Tests

The concurrency test (TC-04) fires two booking requests for the same room at the same moment, then reads
\`GET /api/rooms/{id}/bookings\` and must decide: **do any two bookings hold the room on the same night?**
That decision is a small function, and it has to be exactly right, or the test will cry wolf or miss
the bug.

A stay occupies the nights from check-in **up to, but not including**, check-out: the guest leaves in the
morning and the next guest can arrive that afternoon. Two bookings **overlap** when they are for the same
room and

\`\`\`
a.checkIn < b.checkOut  and  b.checkIn < a.checkOut
\`\`\`

| Booking A | Booking B | Overlap? | Why |
|---|---|---|---|
| 8 to 12 March, room 101 | 10 to 13 March, room 101 | yes | the nights of 10 and 11 March are shared |
| 8 to 10 March, room 101 | 10 to 12 March, room 101 | no | back-to-back: A leaves the morning B arrives |
| 1 to 10 March, room 101 | 4 to 5 March, room 101 | yes | B is inside A |
| 8 to 12 March, room 101 | 8 to 12 March, room 102 | no | different rooms |
| 8 to 12 March, cancelled | 8 to 12 March | no | a cancelled booking does not hold the room |

The dates arrive as \`'YYYY-MM-DD'\` strings, and strings in that format compare correctly with \`<\`
(\`'2027-01-31' < '2027-02-01'\` is true), in both JavaScript and Python.

## Your task
Implement \`findOverlaps(bookings)\` in JavaScript or \`find_overlaps(bookings)\` in Python.

- \`bookings\` is a list of objects (dicts in Python) parsed from the API JSON, with the same keys in both
  languages: \`id\`, \`room\`, \`checkIn\`, \`checkOut\`, \`status\`.
- Ignore bookings whose status is \`'cancelled'\`. All other statuses hold the room.
- Return every overlapping pair as a two-item list \`[firstId, secondId]\`, where the first booking comes
  earlier in the input list. Order the pairs by the position of the first booking, then of the second.
- No overlaps: return an empty list.

\`\`\`js
findOverlaps([
  { id: 'B1', room: '101', checkIn: '2027-03-08', checkOut: '2027-03-12', status: 'confirmed' },
  { id: 'B2', room: '101', checkIn: '2027-03-10', checkOut: '2027-03-13', status: 'confirmed' },
]);
// [['B1', 'B2']]
\`\`\``,
      hints: [
        'Two nested loops: the outer one over every index i, the inner one over every index j from i + 1, so each pair is checked once and in list order.',
        "Skip the pair (continue) when the rooms differ or when either booking has status 'cancelled'.",
        'Use strict comparisons: a.checkIn < b.checkOut and b.checkIn < a.checkOut. With <= the back-to-back stays would be reported.',
      ],
      starter: {
        javascript: `/**
 * bookings: [{ id, room, checkIn, checkOut, status }]   dates are 'YYYY-MM-DD' strings
 * Returns every pair of bookings that hold the same room on the same night,
 * as [firstId, secondId], in the order the bookings appear in the list.
 */
function findOverlaps(bookings) {
  const pairs = [];
  // TODO 1: compare every booking with every LATER booking (j starts at i + 1)
  // TODO 2: skip pairs in different rooms, and skip cancelled bookings
  // TODO 3: they overlap when a.checkIn < b.checkOut and b.checkIn < a.checkOut
  return pairs;
}

module.exports = { findOverlaps };
`,
        python: `def find_overlaps(bookings):
    """bookings: a list of dicts with the keys id, room, checkIn, checkOut, status
    (dates are 'YYYY-MM-DD' strings).

    Returns every pair of bookings that hold the same room on the same night,
    as [first_id, second_id], in the order the bookings appear in the list.
    """
    pairs = []
    # TODO 1: compare every booking with every LATER booking (j starts at i + 1)
    # TODO 2: skip pairs in different rooms, and skip cancelled bookings
    # TODO 3: they overlap when a["checkIn"] < b["checkOut"] and b["checkIn"] < a["checkOut"]
    return pairs
`,
      },
      tests: { javascript: overlapTestsJs, python: overlapTestsPy },
      solution: {
        javascript: `/**
 * bookings: [{ id, room, checkIn, checkOut, status }]   dates are 'YYYY-MM-DD' strings
 * Returns every pair of bookings that hold the same room on the same night,
 * as [firstId, secondId], in the order the bookings appear in the list.
 */
function findOverlaps(bookings) {
  const pairs = [];
  for (let i = 0; i < bookings.length; i++) {
    for (let j = i + 1; j < bookings.length; j++) {
      const a = bookings[i];
      const b = bookings[j];
      if (a.room !== b.room) continue;
      if (a.status === 'cancelled' || b.status === 'cancelled') continue;
      if (a.checkIn < b.checkOut && b.checkIn < a.checkOut) {
        pairs.push([a.id, b.id]);
      }
    }
  }
  return pairs;
}

module.exports = { findOverlaps };
`,
        python: `def find_overlaps(bookings):
    """bookings: a list of dicts with the keys id, room, checkIn, checkOut, status
    (dates are 'YYYY-MM-DD' strings).

    Returns every pair of bookings that hold the same room on the same night,
    as [first_id, second_id], in the order the bookings appear in the list.
    """
    pairs = []
    for i in range(len(bookings)):
        for j in range(i + 1, len(bookings)):
            a = bookings[i]
            b = bookings[j]
            if a["room"] != b["room"]:
                continue
            if a["status"] == "cancelled" or b["status"] == "cancelled":
                continue
            if a["checkIn"] < b["checkOut"] and b["checkIn"] < a["checkOut"]:
                pairs.append([a["id"], b["id"]])
    return pairs
`,
      },
      artifact: {
        results: [
          { id: 'TC-01', status: 'pass' },
          { id: 'TC-02', status: 'pass' },
          { id: 'TC-03', status: 'pass' },
          { id: 'TC-06', status: 'pass' },
          { id: 'TC-07', status: 'pass' },
          { id: 'TC-08', status: 'pass' },
          { id: 'TC-12', status: 'pass' },
          { id: 'TC-13', status: 'pass' },
        ],
      },
    }),
    step('execute', {
      id: 'sql-double-booking',
      title: 'Hunt the Double Booking',
      kind: 'sql',
      difficulty: 'hard',
      blurb: 'Self-join the bookings table to find two active bookings for the same room and nights.',
      instructions: `# Hunt the Double Booking

Your overlap detector works on one room in an API test. Now apply the same rule to **every booking ever
stored**. If a race condition slipped through in production, the proof is in the table.

To compare rows of a table with **other rows of the same table**, join it to itself (a **self-join**) with
two aliases:

\`\`\`sql
FROM bookings a
JOIN bookings b ON b.room_id = a.room_id AND a.id < b.id
\`\`\`

\`a.id < b.id\` pairs every two bookings of a room exactly once (1003 with 1004, but not 1004 with 1003,
and never a booking with itself).

| Trap | Why it matters |
|---|---|
| Back-to-back stays | 1001 leaves on 13 January, 1002 arrives on 13 January: that is fine, so the comparison must be strict (\`<\`, not \`<=\`) |
| Cancelled bookings | a cancelled booking does not hold the room, even if its dates overlap |

## Your task
Find every pair of bookings for the **same room** whose nights **overlap**, where **neither booking is
cancelled**. Return **room_id, the id of the first booking, the id of the second booking** (first id
smaller than the second), ordered by the first id, then the second.

The starter query already has the self-join but its overlap test is wrong. Run it first and look at which
"overlaps" it reports.

${SCHEMA}`,
      hints: [
        'Overlap means a.check_in < b.check_out AND b.check_in < a.check_out, with strict comparisons.',
        "Exclude cancelled bookings on both sides: a.status <> 'cancelled' AND b.status <> 'cancelled'.",
        "SELECT a.room_id, a.id, b.id FROM bookings a JOIN bookings b ON b.room_id = a.room_id AND a.id < b.id WHERE a.check_in < b.check_out AND b.check_in < a.check_out AND a.status <> 'cancelled' AND b.status <> 'cancelled' ORDER BY a.id, b.id;",
      ],
      seedSql,
      starter: { sql: `-- A self-join: every booking (a) is paired with every later booking (b) of the same room.
SELECT a.room_id, a.id AS booking_a, b.id AS booking_b
FROM bookings a
JOIN bookings b ON b.room_id = a.room_id AND a.id < b.id
WHERE a.check_in <= b.check_out
  AND b.check_in <= a.check_out
  -- TODO: back-to-back stays are fine, and cancelled bookings do not hold the room
ORDER BY a.id, b.id;
` },
      solution: `SELECT a.room_id, a.id AS booking_a, b.id AS booking_b
FROM bookings a
JOIN bookings b ON b.room_id = a.room_id AND a.id < b.id
WHERE a.check_in < b.check_out
  AND b.check_in < a.check_out
  AND a.status <> 'cancelled'
  AND b.status <> 'cancelled'
ORDER BY a.id, b.id;`,
      ordered: true,
      artifact: {
        results: [{ id: 'TC-04', status: 'fail', bug: 'BUG-2' }],
        bugs: [{
          id: 'BUG-2',
          title: 'Room 101 double-booked: confirmed bookings 1003 and 1004 overlap on 10 and 11 March 2027',
          severity: 'Critical',
          priority: 'High',
          steps: '1. Send two POST /api/bookings requests for room 101 with overlapping nights at the same moment.\n2. Pay both deposits.\n3. Query the bookings table for overlapping active bookings of the same room.',
          expected: 'Exactly one request succeeds; the other gets 409 Conflict and no deposit is taken. At most one active booking per room and night.',
          actual: 'Both bookings are confirmed and both deposits were charged. In the data, 1003 and 1004 were created 60 ms apart: a regression of incident INC-2026-031, whose fix should prevent exactly this.',
        }],
      },
    }),
    step('execute', {
      id: 'sql-refund-policy',
      title: 'Refunds Across Time Zones',
      kind: 'sql',
      difficulty: 'hard',
      blurb: 'Recompute every refund from the policy in the hotel time zone and flag the wrong ones.',
      instructions: `# Refunds Across Time Zones

Every cancelled booking should have been refunded by the policy: **100 percent** of the deposit if it was
cancelled 48 hours or more before check-in, **50 percent** if later but before check-in, **nothing** for a
no-show. Check-in is at **15:00 in the hotel's local time**. Your job is to recompute what each refund
should have been and compare it with what was really paid back.

The hard part is the clock. \`cancelled_at\` is a \`timestamptz\` (an exact moment), but "15:00 on check-in
day" only becomes a moment once you say **where**. PostgreSQL does it in one expression:

\`\`\`sql
(b.check_in + TIME '15:00') AT TIME ZONE h.time_zone   -- 15:00 local time in that hotel, as an exact moment
\`\`\`

Then the hours between the two moments are:

\`\`\`sql
EXTRACT(EPOCH FROM (check_in_moment - b.cancelled_at)) / 3600
\`\`\`

| Hotel | Check-in day | 15:00 local is (UTC) | Cancelled at (UTC) | Hours before | Refund |
|---|---|---|---|---|---|
| Tokyo (UTC+9) | 10 Feb 2027 | 10 Feb 06:00 | 8 Feb 10:00 | 44 | 50 percent |
| New York (UTC-5 in winter) | 20 Jan 2027 | 20 Jan 20:00 | 18 Jan 18:00 | 50 | 100 percent |
| Lisbon (UTC+1 in summer) | 10 Jul 2026 | 10 Jul 14:00 | 8 Jul 14:30 | 47.5 | 50 percent |

Counting 15:00 as UTC gets all three rows wrong. The deposit and the refunds are rows in \`payments\`
(\`kind = 'deposit'\` and \`kind = 'refund'\`); a booking with no refund row was refunded 0.

## Your task
For every **cancelled** booking, compute the expected refund and return only the bookings where the
amount really refunded is **different**. Return **booking id, deposit paid, amount refunded, expected
refund** (round the expected refund to 2 decimals), ordered by booking id.

The starter builds the query in three steps (CTEs). Fix the time zone and finish the TODOs.

${SCHEMA}`,
      hints: [
        'TODO 1: replace the whole hours expression with EXTRACT(EPOCH FROM ((b.check_in + TIME \'15:00\') AT TIME ZONE h.time_zone) - b.cancelled_at) / 3600.',
        'TODO 2: CASE WHEN c.hours_before >= 48 THEN m.paid WHEN c.hours_before > 0 THEN ROUND(m.paid * 0.5, 2) ELSE 0 END AS expected_refund',
        'TODO 3: in the final SELECT add WHERE refunded <> expected_refund. The answer has 2 rows.',
      ],
      seedSql,
      starter: { sql: `WITH cancelled AS (
  -- Step 1: how many hours before check-in was each booking cancelled?
  SELECT b.id,
         -- TODO 1: this counts 15:00 as UTC. Check-in is 15:00 in the HOTEL's time zone (h.time_zone).
         EXTRACT(EPOCH FROM (b.check_in + TIME '15:00') - (b.cancelled_at AT TIME ZONE 'UTC')) / 3600 AS hours_before
  FROM bookings b
  JOIN rooms r ON r.id = b.room_id
  JOIN hotels h ON h.id = r.hotel_id
  WHERE b.status = 'cancelled'
),
money AS (
  -- Step 2: deposit paid and amount refunded per booking (0 when there is no refund row)
  SELECT booking_id,
         SUM(amount) FILTER (WHERE kind = 'deposit') AS paid,
         COALESCE(SUM(amount) FILTER (WHERE kind = 'refund'), 0) AS refunded
  FROM payments
  GROUP BY booking_id
),
checked AS (
  -- Step 3: what the policy says the refund should have been
  SELECT c.id AS booking_id, m.paid, m.refunded,
         m.paid AS expected_refund   -- TODO 2: 48 h or more: paid; more than 0 h: half of paid; otherwise 0
  FROM cancelled c
  JOIN money m ON m.booking_id = c.id
)
SELECT booking_id, paid, refunded, expected_refund
FROM checked
-- TODO 3: keep only the refunds that do not follow the policy
ORDER BY booking_id;
` },
      solution: `WITH cancelled AS (
  SELECT b.id,
         EXTRACT(EPOCH FROM ((b.check_in + TIME '15:00') AT TIME ZONE h.time_zone) - b.cancelled_at) / 3600 AS hours_before
  FROM bookings b
  JOIN rooms r ON r.id = b.room_id
  JOIN hotels h ON h.id = r.hotel_id
  WHERE b.status = 'cancelled'
),
money AS (
  SELECT booking_id,
         SUM(amount) FILTER (WHERE kind = 'deposit') AS paid,
         COALESCE(SUM(amount) FILTER (WHERE kind = 'refund'), 0) AS refunded
  FROM payments
  GROUP BY booking_id
),
checked AS (
  SELECT c.id AS booking_id, m.paid, m.refunded,
         CASE WHEN c.hours_before >= 48 THEN m.paid
              WHEN c.hours_before > 0 THEN ROUND(m.paid * 0.5, 2)
              ELSE 0 END AS expected_refund
  FROM cancelled c
  JOIN money m ON m.booking_id = c.id
)
SELECT booking_id, paid, refunded, expected_refund
FROM checked
WHERE refunded <> expected_refund
ORDER BY booking_id;`,
      ordered: true,
      artifact: {
        results: [
          { id: 'TC-10', status: 'fail', bug: 'BUG-3' },
          { id: 'TC-11', status: 'fail', bug: 'BUG-4' },
        ],
        bugs: [
          {
            id: 'BUG-3',
            title: 'Refund ignores the hotel time zone: Tokyo booking 1009 refunded in full 44 hours before check-in',
            severity: 'Major',
            priority: 'High',
            steps: '1. Book a Tokyo room with check-in on 10 February 2027 and pay the 108 deposit.\n2. Cancel on 8 February 2027 at 10:00 UTC (19:00 Tokyo time).\n3. Check the refund in payments.',
            expected: 'Check-in is 06:00 UTC on 10 February, so the cancellation is 44 hours before: refund 54 (50 percent).',
            actual: 'Refund 108 (100 percent). The 48 hours are counted from 15:00 UTC instead of 15:00 Tokyo time.',
          },
          {
            id: 'BUG-4',
            title: 'No-show booking 1014 refunded 50 percent instead of nothing',
            severity: 'Major',
            priority: 'High',
            steps: '1. Book New York room 1204 with check-in on 14 February 2027 and pay the 108 deposit.\n2. Do not arrive; the booking is cancelled at 22:00 UTC, after the 15:00 local (20:00 UTC) check-in time.\n3. Check the refund in payments.',
            expected: 'A no-show gets no refund: 0.',
            actual: 'A refund of 54 (50 percent) was paid.',
          },
        ],
      },
    }),
    step('execute', {
      id: 'mongo-reviews',
      title: 'Reviews From Guests Who Never Stayed',
      kind: 'mongo',
      difficulty: 'hard',
      blurb: 'Join reviews with stays using $lookup and find reviews without a finished stay.',
      instructions: `# Reviews From Guests Who Never Stayed

Reviews and front-desk stays live in **MongoDB**. The rule from the brief: a review is allowed only
**after the stay has ended**. Fake or early reviews hurt the hotel's rating and break the trust of other
travellers, and they reveal that the API does not check the booking state.

To compare two collections, the aggregation stage **\`$lookup\`** adds the matching documents of another
collection as an array:

\`\`\`js
{ $lookup: { from: 'stays', localField: 'bookingId', foreignField: 'bookingId', as: 'stay' } }
// a review now carries  stay: [ { _id: 'ST-1', checkedOutAt: '2027-01-13T10:05:00Z', ... } ]  or  stay: []
\`\`\`

| Review situation | Valid? |
|---|---|
| matching stay, written after \`checkedOutAt\` | yes |
| no matching stay (\`stay: []\`): the guest never checked in | no |
| stay with \`checkedOutAt: null\`: the guest is still in the hotel | no |
| written before \`checkedOutAt\` | no |

Useful operators: \`$addFields\` adds a computed field, \`{ $arrayElemAt: ['$stay.checkedOutAt', 0] }\` takes the
check-out time of the first (only) stay, and inside \`$match\` you can compare two fields with
\`{ $expr: { $lt: ['$createdAt', '$checkedOutAt'] } }\`. \`{ $not: ['$checkedOutAt'] }\` is true when the
value is missing or null.

## Your task
Return every **invalid** review as \`{ _id, bookingId }\` (no other fields), sorted by \`_id\`.

${COLLECTIONS}`,
      hints: [
        "After the $lookup add: { $addFields: { checkedOutAt: { $arrayElemAt: ['$stay.checkedOutAt', 0] } } }",
        "Then: { $match: { $expr: { $or: [{ $not: ['$checkedOutAt'] }, { $lt: ['$createdAt', '$checkedOutAt'] }] } } }",
        'Finish with { $project: { _id: 1, bookingId: 1 } } and { $sort: { _id: 1 } }. The answer has 4 reviews.',
      ],
      seedMongo,
      starter: { mongodb: `// Reviews and stays are two collections. $lookup joins them; then keep the invalid reviews.
return db.collection('reviews').aggregate([
  { $lookup: { from: 'stays', localField: 'bookingId', foreignField: 'bookingId', as: 'stay' } },
  // TODO 1: take the check-out time of the stay (if there is one)
  // TODO 2: keep reviews with no check-out, or written before the check-out
  // TODO 3: return only _id and bookingId, sorted by _id
]).toArray();
` },
      solution: `return db.collection('reviews').aggregate([
  { $lookup: { from: 'stays', localField: 'bookingId', foreignField: 'bookingId', as: 'stay' } },
  { $addFields: { checkedOutAt: { $arrayElemAt: ['$stay.checkedOutAt', 0] } } },
  { $match: { $expr: { $or: [{ $not: ['$checkedOutAt'] }, { $lt: ['$createdAt', '$checkedOutAt'] }] } } },
  { $project: { _id: 1, bookingId: 1 } },
  { $sort: { _id: 1 } },
]).toArray();`,
      ordered: true,
      artifact: {
        results: [{ id: 'TC-05', status: 'fail', bug: 'BUG-5' }],
        bugs: [{
          id: 'BUG-5',
          title: 'Reviews accepted without a finished stay (RV-3, RV-5, RV-7, RV-8)',
          severity: 'Minor',
          priority: 'Medium',
          steps: '1. Join reviews with stays on bookingId.\n2. Keep reviews with no stay, no check-out, or a createdAt before checkedOutAt.',
          expected: 'Only bookings that are checked out can be reviewed, and every review is dated after the check-out.',
          actual: 'RV-3 (cancelled booking 1009) and RV-8 (future booking 1004) have no stay, RV-7 was written while the guest was still checked in, RV-5 was written before check-out.',
        }],
      },
    }),

    // =============================================================== REPORT
    quizStep('report', {
      id: 'double-booking-report',
      title: 'Report the Double Booking',
      difficulty: 'medium',
      blurb: 'Write a bug report for a race condition that developers can reproduce.',
      instructions: `# Report the Double Booking

A bug that cannot be reproduced does not get fixed. That is doubly true for a **race condition**: it
depends on timing, so "I booked and it was double-booked" will come back as *works on my machine*.

| Part | What to write for BUG-2 |
|---|---|
| Title | what fails, where, under which condition, in one line |
| Environment | test environment, build number, API version |
| Preconditions | room 101 is free from 8 to 13 March 2027 |
| Steps | how to send the two requests **at the same moment** (for example with \`Promise.all\` in JavaScript or two threads in Python) |
| Expected | exactly one booking confirmed; the other request gets 409 Conflict and no deposit is taken |
| Actual | both requests return 201, both deposits are charged |
| Frequency | how often it happens, for example 7 of 20 attempts |
| Evidence | request and response pairs with timestamps, the SQL result, server log lines |
| Severity and priority | how bad it is, and how soon it must be fixed |

**Severity** is the impact on the product (a guest standing at the desk with no room: Critical).
**Priority** is the order of fixing (a booking engine that sells a room twice: fix before release).

## Your task
Answer the questions. Your answers complete the **Bug report** section of the final report.`,
      hints: [
        'A good title can be understood without opening the report.',
        'For a race, timing and frequency are part of the steps.',
        'Evidence is anything a developer can check without asking you.',
      ],
      questions: [
        {
          q: 'Which is the best **title** for BUG-2?',
          options: [
            'Booking is broken',
            'DOUBLE BOOKING!!!',
            'Two parallel POST /api/bookings for the same room and nights both return 201 and both are confirmed',
            'Problem with room 101',
          ],
          answer: 2,
          why: 'It says what fails, where and under which condition. A developer knows what to look for before reading any further.',
        },
        {
          q: 'Which information is **essential** to reproduce the race condition? (select all that apply)',
          options: [
            'That both requests were sent at the same moment, and how (for example Promise.all or two threads)',
            'How often it happens, for example 7 of 20 attempts',
            'The room, the dates and the booking ids involved (1003 and 1004)',
            'Your opinion of the developer who wrote the booking code',
          ],
          answer: [0, 1, 2],
          why: 'Timing, frequency and exact data let anyone reproduce it. Opinions about people never belong in a bug report.',
        },
        {
          q: 'What **severity** and **priority** fit BUG-2?',
          options: [
            'Critical severity, High priority',
            'Minor severity, Low priority',
            'Trivial severity, Medium priority',
            'Major severity, Low priority',
          ],
          answer: 0,
          why: 'A guest without a room, two charged deposits and a damaged reputation: the core promise of a booking engine is broken. It must be fixed before release.',
        },
        {
          q: 'What is the **expected result** in the report?',
          options: [
            'Both bookings are confirmed',
            'Exactly one request returns 201 and is confirmed; the other returns 409 Conflict, and only one deposit is charged',
            'Both requests return 500',
            'The second guest receives an email apology',
          ],
          answer: 1,
          why: 'The expected result must be precise and checkable: status codes, booking state and money.',
        },
        {
          q: 'Which **evidence** should you attach? (select all that apply)',
          options: [
            'The two request and response pairs with their timestamps',
            'The SQL result showing bookings 1003 and 1004 overlapping in room 101',
            'Server log lines for both requests',
            'A screenshot of the StayWell home page',
          ],
          answer: [0, 1, 2],
          why: 'Each one proves a part of the story: what was sent, what was stored and what the server did. The home page proves nothing about this bug.',
        },
      ],
    }, {
      section: 'Bug report',
      md: `**BUG-2: Two parallel POST /api/bookings for the same room and nights both return 201 and both are confirmed**

| Field | Value |
|---|---|
| Severity / priority | Critical / High |
| Environment | test environment, booking API v1 |
| Preconditions | room 101 (Lisbon) is free from 8 to 13 March 2027 |
| Frequency | 7 of 20 attempts |
| Related | regression of incident INC-2026-031 (same race, fixed in release 3.8) |

**Steps to reproduce**
1. Prepare two booking requests for room 101: 8 to 12 March and 10 to 13 March 2027.
2. Send both at the same moment (Promise.all in JavaScript or two threads in Python).
3. Pay the deposit of each booking that was created.
4. Query the bookings table for overlapping active bookings of room 101.

**Expected:** exactly one request returns 201 and is confirmed; the other returns 409 Conflict and no deposit is taken.

**Actual:** both return 201 and both bookings (1003 and 1004) are confirmed; both deposits (108 and 81) were charged. The two bookings were created 60 ms apart.

**Evidence:** request and response pairs with timestamps, the double-booking SQL result, server log lines for both requests.

**Suspected cause:** the availability check and the insert are not atomic (no lock or exclusion constraint on room and nights).`,
    }),
    quizStep('report', {
      id: 'summary-go-no-go',
      title: 'Test Summary and Go or No-Go',
      difficulty: 'medium',
      blurb: 'Summarise the results for the team and recommend whether StayWell can be released.',
      instructions: `# Test Summary and Go or No-Go

At the end of a test cycle the team asks one question: **can we release?** A **test summary report** answers
it with facts, in words a product manager understands in two minutes:

| Part | StayWell |
|---|---|
| What was tested | search, booking, deposit, cancellation, life cycle, reviews; UI, API and data |
| Results | 13 test cases: 8 passed, 5 failed |
| Bugs by severity | 1 Critical, 3 Major, 1 Minor |
| Exit criteria | "no open Critical or Major bug in booking, payment or refund": **not met** |
| Open risks | double booking under load, refunds in the wrong time zone, refunds for no-shows |
| Recommendation | go or no-go, with what must be fixed and retested first |

The recommendation is a professional judgement, not a vote: compare the facts with the **exit criteria**
you agreed in the plan. A high pass rate does not save a release if the failing cases are the ones that
lose money or leave a guest without a room.

## Your task
Answer the questions. Your answers complete the **Summary** section of the final report.`,
      hints: [
        'Pass rate = passed / executed.',
        'Read the exit criteria from the plan again: do any open bugs break them?',
        'Managers need numbers, risks and a recommendation, not your queries.',
      ],
      questions: [
        {
          q: 'What is the **pass rate** of this cycle (8 passed out of 13 executed)?',
          options: ['38 percent', '62 percent', '8 percent', '100 percent'],
          answer: 1,
          why: '8 / 13 = 0.615, about 62 percent. Report the number, but never decide on it alone.',
        },
        {
          q: 'What is your **recommendation**?',
          options: [
            'Go: most tests pass',
            'No-go: a Critical double booking and Major refund defects are open, so the exit criteria are not met; fix BUG-1 to BUG-4 and retest first',
            'Go, if marketing agrees',
            'No-go until every bug, including BUG-5, is fixed and the whole suite has been run twice',
          ],
          answer: 1,
          why: 'The exit criteria say no open Critical or Major bug in booking, payment or refund. BUG-2 is Critical, BUG-1, BUG-3 and BUG-4 are Major. The Minor review bug alone would not block the release.',
        },
        {
          q: 'What belongs in the summary for managers? (select all that apply)',
          options: [
            'Test cases by status and bugs by severity',
            'The open risks in plain words and the recommendation',
            'Every SQL query you wrote',
            'What must be fixed and retested before release',
          ],
          answer: [0, 1, 3],
          why: 'Managers need the facts, the risks, the decision and the way forward. Queries belong in the test evidence, not in the summary.',
        },
        {
          q: 'Which open bug could the product owner reasonably **accept** for this release, with a fix planned for the next one?',
          options: [
            'BUG-2: double booking of room 101',
            'BUG-3: refunds counted in the wrong time zone',
            'BUG-5: reviews accepted without a finished stay',
            'BUG-4: no-shows refunded 50 percent',
          ],
          answer: 2,
          why: 'BUG-5 is Minor: it hurts trust in ratings but loses no money and leaves no guest without a room. It can be accepted as a known issue, ideally with a quick clean-up of the four invalid reviews.',
        },
      ],
    }, {
      section: 'Summary',
      md: `| Metric | Value |
|---|---|
| Test cases executed | 13 of 13 |
| Passed | 8 |
| Failed | 5 |
| Bugs | 5 (1 Critical, 3 Major, 1 Minor) |

**What works:** the booking life cycle and invalid transitions, date validation (same-day, 31 nights, leap day), seasonal prices and the long-stay discount.

**What does not:** parallel requests can double-book a room (BUG-2, Critical); a booking can exceed the room capacity (BUG-1); refunds are counted in UTC instead of the hotel time zone (BUG-3) and no-shows are refunded (BUG-4); reviews are accepted without a finished stay (BUG-5).

**Exit criteria:** not met (open Critical and Major bugs in booking and refunds).

**Recommendation: NO-GO.** Fix BUG-1 to BUG-4, rerun TC-04, TC-09, TC-10 and TC-11 plus a regression of the booking and cancellation flows, and correct the affected bookings and refunds in the data. BUG-5 can ship as a known issue if the product owner accepts it.`,
    }),
  ],
};
