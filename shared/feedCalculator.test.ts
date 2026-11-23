import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateFeedPlan, getShrimplyCalculatorFeedRate, parseFeedCalculatorNumber } from './feedCalculator';

test('calculates daily and per-feeding amounts from known biomass', () => {
  const biomass = { mode: 'biomass', biomassKg: 2000 } as const;
  assert.deepEqual(calculateFeedPlan(biomass, 2.5, 4), { biomassKg: 2000, dailyFeedKg: 50, feedPerMealKg: 12.5 });
  assert.deepEqual(calculateFeedPlan(biomass, getShrimplyCalculatorFeedRate(14), 4), { biomassKg: 2000, dailyFeedKg: 66, feedPerMealKg: 16.5 });
});

test('uses the Shrimply curve and its supported mean-weight range', () => {
  assert.equal(getShrimplyCalculatorFeedRate(1.64), null);
  assert.equal(getShrimplyCalculatorFeedRate(1.65), 6.5);
  assert.equal(getShrimplyCalculatorFeedRate(6.25), 4.85);
  assert.equal(getShrimplyCalculatorFeedRate(35), 2.1);
  assert.equal(getShrimplyCalculatorFeedRate(35.01), null);
  assert.equal(getShrimplyCalculatorFeedRate(null), null);
});

test('estimates biomass from survival and subtracts previous harvests', () => {
  const population = { mode: 'population', stockedCount: 100000, survivalPercent: 80, harvestedCount: 20000, weightG: 15 } as const;
  assert.deepEqual(calculateFeedPlan(population, 3, 3), { biomassKg: 900, dailyFeedKg: 27, feedPerMealKg: 9 });
  assert.deepEqual(calculateFeedPlan({ ...population, harvestedCount: 80000 }, 3, 3), { biomassKg: 0, dailyFeedKg: 0, feedPerMealKg: 0 });
});

test('accepts decimal commas and rejects missing or invalid inputs', () => {
  assert.equal(parseFeedCalculatorNumber('3,3'), 3.3);
  assert.equal(parseFeedCalculatorNumber(''), null);
  assert.equal(parseFeedCalculatorNumber('2.000,5'), null);
  assert.equal(parseFeedCalculatorNumber('3.5', true), null);
});

test('identifies the field that prevents a calculation', () => {
  const biomass = { mode: 'biomass', biomassKg: 2000 } as const;
  const population = { mode: 'population', stockedCount: 100000, survivalPercent: 80, harvestedCount: 0, weightG: 15 } as const;
  assert.deepEqual(calculateFeedPlan({ ...biomass, biomassKg: null }, 3, 4), { error: 'biomass' });
  assert.deepEqual(calculateFeedPlan({ ...population, stockedCount: 0 }, 3, 4), { error: 'stocked' });
  assert.deepEqual(calculateFeedPlan({ ...population, survivalPercent: 101 }, 3, 4), { error: 'survival' });
  assert.deepEqual(calculateFeedPlan({ ...population, harvestedCount: null }, 3, 4), { error: 'harvested' });
  assert.deepEqual(calculateFeedPlan({ ...population, weightG: 0 }, 3, 4), { error: 'weight' });
  assert.deepEqual(calculateFeedPlan(biomass, null, 4), { error: 'feedRate' });
  assert.deepEqual(calculateFeedPlan(biomass, 101, 4), { error: 'feedRate' });
  assert.deepEqual(calculateFeedPlan(biomass, 3, 0), { error: 'feedings' });
});
