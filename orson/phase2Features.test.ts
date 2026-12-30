import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptOrsonActivity, ORSON_ACTIVITY_LABELS } from '../shared/orsonAgentContract';
import { agentActivityLabel } from '../shared/orsonAgentPresentation';
import {
  buildMorningRounds,
  buildMorningWaterCommand,
  formatMorningWaterSavedSummary,
  parseCheckedPondIds,
  shouldAutoConfirmMorningWater,
} from './morningRounds';
import { buildOrsonInlineCharts } from './chatCharts';
import {
  getPhotoCategoryMeta,
  isAllowedTriageImage,
  ORSON_PHOTO_CATEGORIES,
} from './photoTriage';

test('visual_triage activity step is accepted and localized', () => {
  assert.equal(ORSON_ACTIVITY_LABELS.visual_triage, 'Inspecting field photo');
  assert.equal(agentActivityLabel('visual_triage', 'en'), 'Inspecting field photo');
  assert.equal(agentActivityLabel('visual_triage', 'id'), 'Memeriksa foto lapangan');
  const accepted = acceptOrsonActivity(null, {
    type: 'status_step',
    requestId: 'req-photo-1',
    sequence: 1,
    step: 'visual_triage',
    state: 'running',
  });
  assert.equal(accepted?.step, 'visual_triage');
});

test('morning rounds ranks critical ponds red, missing/watch amber, and fresh healthy ponds green', () => {
  const now = new Date('2026-10-20T01:00:00.000Z');
  const ponds = [
    {
      id: 'p-green',
      pondName: 'SIM-A1',
      stockingDate: '2026-09-01',
      pondArea: 2500,
      density: 100,
      samplings: [
        { date: '2026-10-19', doMorning: 5.5, doEvening: 6.2, phMorning: 7.8, phEvening: 8.1, temperatureMorning: 28, mbw: 12.0 },
        { date: '2026-10-20', doMorning: 5.4, doEvening: 6.1, phMorning: 7.8, phEvening: 8.0, temperatureMorning: 28, mbw: 12.4 },
      ],
    },
    {
      id: 'p-red',
      pondName: 'SIM-B1',
      stockingDate: '2026-09-01',
      pondArea: 2500,
      density: 100,
      samplings: [
        { date: '2026-10-20', doMorning: 2.8, doEvening: 3.5, phMorning: 7.7, phEvening: 8.0, temperatureMorning: 29 },
      ],
    },
    {
      id: 'p-amber',
      pondName: 'SIM-C1',
      stockingDate: '2026-09-01',
      pondArea: 2500,
      density: 100,
      samplings: [
        { date: '2026-10-18', doMorning: 5.2, phMorning: 7.9 },
      ],
    },
  ];
  const summary = buildMorningRounds(ponds, { now, timeZone: 'Asia/Jakarta', language: 'en' });
  assert.equal(summary.counts.total, 3);
  assert.equal(summary.items[0].pondId, 'p-red');
  assert.equal(summary.items[0].tier, 'red');
  assert.equal(summary.items[1].pondId, 'p-amber');
  assert.equal(summary.items[1].tier, 'amber');
  assert.equal(summary.items[2].pondId, 'p-green');
  assert.equal(summary.items[2].tier, 'green');
  assert.deepEqual(parseCheckedPondIds('["p-red", 123]'), ['p-red']);
});

test('inline chat charts show only requested metrics on summary/trend turns and stay hidden on data-entry drafts', () => {
  const ponds = [
    {
      id: 'p1',
      pondName: 'SIM-A1',
      stockingDate: '2026-09-01',
      pondArea: 2500,
      density: 100,
      samplings: [
        { date: '2026-10-15', doMorning: 5.2, doEvening: 6.1, phMorning: 7.7, phEvening: 8.1, mbw: 10.2, feed: 30 },
        { date: '2026-10-17', doMorning: 4.6, doEvening: 5.9, phMorning: 7.6, phEvening: 8.2, mbw: 11.4, feed: 34 },
        { date: '2026-10-19', doMorning: 4.1, doEvening: 5.5, phMorning: 7.5, phEvening: 8.3, mbw: 12.6, feed: 36 },
      ],
      mortalityRecords: [
        { date: '2026-10-19', count: 45 },
      ],
    },
  ];

  // Unsolicited chart must NOT appear on farm-entry drafts
  assert.deepEqual(
    buildOrsonInlineCharts({
      ponds,
      pondId: 'p1',
      promptText: 'Catat kualitas air pagi Kolam SIM-A1 hari ini: DO pagi 4.5, pH pagi 7.8',
      messageText: 'Draf sudah disiapkan. Tinjau nilai pada kartu, lalu konfirmasi untuk menyimpan.',
      hasOperations: true,
      language: 'id',
    }),
    [],
  );

  // Asking for DO trend shows DO (not MBW!), even when readings are older than 14 days
  const doOnly = buildOrsonInlineCharts({
    ponds,
    pondId: 'p1',
    promptText: 'Show DO trend for SIM-A1',
    messageText: 'Morning DO declined from 5.2 to 4.1 mg/L.',
    language: 'en',
    now: new Date('2026-12-31T01:00:00.000Z'),
  });
  assert.deepEqual(doOnly.map((c) => c.kind), ['do']);

  // Full review mentioning water, growth, feed, and mortality shows all 4
  const full = buildOrsonInlineCharts({
    ponds,
    pondId: 'p1',
    messageText: 'Review Pond SIM-A1 water quality DO, pH, growth MBW, feed, and mortality.',
    language: 'en',
    now: new Date('2026-12-31T01:00:00.000Z'),
  });
  assert.deepEqual(full.map((c) => c.kind), ['do', 'ph', 'mbw', 'feed_mortality']);
  assert.equal(full[2].summary, '10.2g -> 12.6g');
});

test('photo triage validation accepts JPEG/PNG/WebP up to 10 MB and rejects invalid files', () => {
  assert.equal(ORSON_PHOTO_CATEGORIES.length, 4);
  assert.equal(getPhotoCategoryMeta('feed_tray').id, 'feed_tray');
  assert.equal(isAllowedTriageImage('image/jpeg', 1024), true);
  assert.equal(isAllowedTriageImage('image/webp', 10 * 1024 * 1024), true);
  assert.equal(isAllowedTriageImage('image/jpeg', 10 * 1024 * 1024 + 1), false);
  assert.equal(isAllowedTriageImage('application/pdf', 1024), false);
});

test('morning water inline entry builds commands, guards overwrites, and formats summary', () => {
  assert.equal(
    buildMorningWaterCommand('p1', '2026-12-31', { doMorning: '', phMorning: '', temperatureMorning: '', salinity: '' }),
    null,
  );
  const cmd = buildMorningWaterCommand('p1', '2026-12-31', {
    doMorning: '4,8',
    phMorning: '7.8',
    temperatureMorning: '29.5',
    salinity: '',
  });
  assert.ok(cmd);
  assert.equal(cmd.type, 'upsert_water_quality');
  assert.deepEqual(cmd.values, { doMorning: 4.8, phMorning: 7.8, temperatureMorning: 29.5 });

  assert.equal(
    shouldAutoConfirmMorningWater({
      id: 'op1',
      revision: 1,
      state: 'draft',
      expiresAt: Date.now() + 60_000,
      receipts: [],
      rows: [{ command: cmd, title: 'Water quality', target: 'SIM-A1', valid: true, warnings: [], effects: [], before: {} }],
    }),
    true,
  );

  // Existing morning DO reading must NOT auto-confirm silently
  assert.equal(
    shouldAutoConfirmMorningWater({
      id: 'op2',
      revision: 1,
      state: 'draft',
      expiresAt: Date.now() + 60_000,
      receipts: [],
      rows: [{ command: cmd, title: 'Water quality', target: 'SIM-A1', valid: true, warnings: [], effects: [], before: { doMorning: 4.2 } }],
    }),
    false,
  );

  const summaryId = formatMorningWaterSavedSummary('SIM-A1', '2026-12-31', cmd.values, 'id');
  assert.match(summaryId, /SIM-A1.*DO pagi 4\.8 mg\/L.*pH pagi 7\.8.*suhu pagi 29\.5 °C/);
  assert.ok(!summaryId.includes('\u2014'));
});
