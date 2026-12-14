import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { examplePonds } from './examplePonds.ts';

test('each pond card reflects the last two samples in its own history', () => {
  assert.deepEqual(examplePonds.map(pond => pond.id), ['A1', 'A2', 'A3']);
  for (const { samples, latest, metrics, population, stocked } of examplePonds) {
    assert.equal(latest, samples.at(-1));
    const previous = samples.at(-2);
    assert.ok(samples.every((sample, i) => !i || sample.doc > samples[i - 1].doc));
    assert.equal(metrics.doc, latest.doc);
    assert.equal(metrics.adg, (latest.weight - previous.weight) / (latest.doc - previous.doc));
    assert.equal(metrics.biomass, population * latest.weight / 1000);
    assert.equal(metrics.sr, population / stocked * 100);
  }
});

test('A1 matches the growth, water and feed previews in every language', () => {
  const { latest, water } = examplePonds.find(pond => pond.id === 'A1');
  for (const locale of ['en', 'id', 'th', 'vi']) {
    const { features } = JSON.parse(readFileSync(new URL(`./${locale}.json`, import.meta.url), 'utf8'));
    const metric = id => Number(features.find(feature => feature.id === id).metric);
    assert.equal(metric('growth'), latest.weight);
    assert.equal(metric('water'), water.oxygen);
    assert.equal(metric('feed'), latest.feed);
  }
});
