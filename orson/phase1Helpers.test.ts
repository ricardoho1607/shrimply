import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acceptOrsonActivity,
  ORSON_ACTIVITY_LABELS,
} from '../shared/orsonAgentContract';
import { agentActivityLabel } from '../shared/orsonAgentPresentation';
import {
  buildOrsonFollowUpChips,
  buildOrsonMobileRoute,
  buildOrsonShareText,
  buildOrsonWebHref,
  buildWhatsAppShareUrl,
  deriveOrsonThreadTitle,
  mergeOrsonThreads,
  sanitizeThreadMessages,
  type OrsonThreadRecord,
} from './phase1Helpers';
import {
  buildFirestoreThreadDoc,
  parseFirestoreThreadDoc,
  parseStoredThreads,
  upsertThreadInList,
  removeThreadFromList,
} from './threadStore';

test('scenario_analysis activity step is accepted and localized in English and Indonesian', () => {
  assert.equal(ORSON_ACTIVITY_LABELS.scenario_analysis, 'Analyzing farm scenarios');
  assert.equal(agentActivityLabel('scenario_analysis', 'en'), 'Analyzing farm scenarios');
  assert.equal(agentActivityLabel('scenario_analysis', 'id'), 'Menganalisis skenario tambak');
  const accepted = acceptOrsonActivity(null, {
    type: 'status_step',
    requestId: 'req-1',
    sequence: 1,
    step: 'scenario_analysis',
    state: 'running',
  });
  assert.equal(accepted?.step, 'scenario_analysis');
});

test('deep link builders encode pond, cycle, and prompt cleanly for web and mobile', () => {
  const webHref = buildOrsonWebHref({ pondId: 'pond 1', prompt: 'Check DO & pH' });
  assert.equal(webHref, '/dashboard/ai?pondId=pond+1&prompt=Check+DO+%26+pH');
  const mobileRoute = buildOrsonMobileRoute({ pondId: 'pond-1', prompt: 'Check DO' });
  assert.deepEqual(mobileRoute, {
    pathname: '/AIChat',
    params: { pondId: 'pond-1', prompt: 'Check DO' },
  });
});

test('follow-up chips adapt to water, feed, health replies and respect pond scope and language', () => {
  const waterChips = buildOrsonFollowUpChips({
    message: 'Morning DO dropped to 3.8 mg/L after heavy rain.',
    pondName: 'SIM-A1',
    language: 'en',
  });
  assert.equal(waterChips.length, 3);
  assert.equal(waterChips[0].id, 'water-trend');
  assert.match(waterChips[0].prompt, /Pond SIM-A1/);
  assert.equal(waterChips[1].mode, 'draft');

  const feedChipsId = buildOrsonFollowUpChips({
    message: 'Total pakan minggu ini naik dan FCR 1.42.',
    pondName: 'SIM-B1',
    language: 'id',
  });
  assert.equal(feedChipsId[0].id, 'feed-runway');
  assert.match(feedChipsId[1].prompt, /Kolam SIM-B1/);
});

test('share text and WhatsApp URL format reply cleanly without em dashes', () => {
  const text = buildOrsonShareText('Morning DO is 4.1 mg/L.\n\n\n\nIncrease aeration.', {
    pondName: 'SIM-A1',
    language: 'en',
    timestamp: new Date('2026-12-30T07:30:00Z'),
  });
  assert.ok(text.includes('*Orson AI (Shrimply)* | SIM-A1'));
  assert.ok(text.includes('Morning DO is 4.1 mg/L.\n\nIncrease aeration.'));
  assert.ok(!text.includes('—'));
  const waUrl = buildWhatsAppShareUrl(text);
  assert.ok(waUrl.startsWith('https://wa.me/?text='));
});

test('thread store merges remote and local threads by updatedAt and isolates companyId', () => {
  const local: OrsonThreadRecord[] = [{
    id: 't1',
    companyId: 'farm-a',
    title: 'Local older',
    createdAt: 100,
    updatedAt: 200,
    messages: sanitizeThreadMessages([{ id: 'm1', type: 'user', message: 'Hi', timestamp: new Date(100) }]),
  }];
  const remote: OrsonThreadRecord[] = [{
    id: 't1',
    companyId: 'farm-a',
    title: 'Remote newer',
    createdAt: 100,
    updatedAt: 300,
    messages: sanitizeThreadMessages([{ id: 'm1', type: 'user', message: 'Hi updated', timestamp: new Date(100) }]),
  }, {
    id: 't2',
    companyId: 'farm-a',
    title: 'Other device thread',
    createdAt: 250,
    updatedAt: 250,
    messages: sanitizeThreadMessages([{ id: 'm2', type: 'user', message: 'Check B1', timestamp: new Date(250) }]),
  }];

  const merged = mergeOrsonThreads(local, remote);
  assert.deepEqual(merged.map((t) => t.id), ['t1', 't2']);
  assert.equal(merged[0].title, 'Remote newer');

  const docData = buildFirestoreThreadDoc(merged[0]);
  assert.equal(parseFirestoreThreadDoc('t1', docData, 'farm-b'), null);
  assert.equal(parseFirestoreThreadDoc('t1', docData, 'farm-a')?.title, 'Remote newer');

  const upserted = upsertThreadInList(merged, { ...merged[1], updatedAt: 500 });
  assert.equal(upserted[0].id, 't2');
  assert.equal(removeThreadFromList(upserted, 't2').length, 1);

  const restored = parseStoredThreads(JSON.stringify(upserted), 'farm-a');
  assert.equal(restored.length, 2);
  assert.equal(deriveOrsonThreadTitle([{ type: 'user', message: '   How is Pond A1 morning DO today?   ' }]), 'How is Pond A1 morning DO today?');
});
