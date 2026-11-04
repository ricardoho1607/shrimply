'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
process.env.NODE_ENV = 'test';
const { revisionChanges } = require('./webEfficiency').__test;
const expected = (pond, finance, choices) => ({ webDataRevision: 1, webPondRevision: pond,
  webFinanceRevision: finance, webPondChoicesRevision: choices });

test('revision mapping separates finance, overview and pond choices', () => {
  const pond = { pondName: 'A', cycleId: 'c1', initialPopulation: 100, updatedAt: 1, samplings: [] };
  assert.deepEqual(revisionChanges('finance'), expected(0, 1, 0));
  assert.deepEqual(revisionChanges('harvest'), expected(1, 0, 1));
  assert.deepEqual(revisionChanges('pond', undefined, pond), expected(1, 0, 1));
  assert.deepEqual(revisionChanges('pond', pond, undefined), expected(1, 0, 1));
  for (const patch of [{ updatedAt: 2 }, { samplings: [{ mbw: 2 }] }, { feedHistory: [1] }, { waterQuality: [1] }]) {
    assert.deepEqual(revisionChanges('pond', pond, { ...pond, ...patch }), expected(1, 0, 0));
  }
  for (const patch of [{ pondName: 'B' }, { cycleId: 'c2' }, { initialPopulation: 200 }, { baselineDate: '2026-01-01' }]) {
    assert.deepEqual(revisionChanges('pond', pond, { ...pond, ...patch }), expected(1, 0, 1));
  }
});
