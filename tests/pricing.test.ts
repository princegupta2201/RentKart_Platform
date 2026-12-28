// Run from the project root: node --import tsx --test tests/pricing.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rentFor } from '../src/pricing';

const dailyOnly = { daily: 25000, weekly: null, monthly: null };
const discounted = { daily: 25000, weekly: 150000, monthly: 500000 };

test('one day uses the daily rate, in paise', () => {
  assert.equal(rentFor(1, dailyOnly), 25000);
});

test('daily pricing handles several days without optional packages', () => {
  assert.equal(rentFor(4, dailyOnly), 100000);
});

test('zero rental days do not produce a charge', () => {
  assert.equal(rentFor(0, dailyOnly), 0);
});

test('a seven-day rental uses the cheaper weekly rate', () => {
  assert.equal(rentFor(7, discounted), 150000);
});

test('a weekly package is not charged for a cheaper single day', () => {
  assert.equal(rentFor(1, discounted), 25000);
});

test('a weekly rate above the daily total does not increase the charge', () => {
  assert.equal(rentFor(7, { ...dailyOnly, weekly: 200000 }), 175000);
});

test('a full month uses a cheaper monthly rate', () => {
  assert.equal(rentFor(30, discounted), 500000);
});

test('31 days use a full-month rate and one additional day', () => {
  assert.equal(rentFor(31, discounted), 525000);
});

test('two complete months use two monthly packages', () => {
  assert.equal(rentFor(60, discounted), 1000000);
});

test('daily-only pricing works across the monthly boundary', () => {
  assert.equal(rentFor(31, dailyOnly), 775000);
});

// Current pricing compares whole-day, whole-week and monthly options within
// each block. A future optimization should consider mixed weekly + daily rates.
test.todo('Choose a weekly package plus the remaining daily rate when that is cheaper');
