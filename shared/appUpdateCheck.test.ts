import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatAppUpdateBuildLabel,
  registerManualAppUpdateChecker,
  requestManualAppUpdateCheck,
  shouldRunForegroundUpdateCheck,
  withTimeout,
} from './appUpdateCheck';

test('withTimeout returns fast results and falls back cleanly on hung checks', async () => {
  const fast = await withTimeout(async () => ({ updateAvailable: true }), 100, { updateAvailable: false });
  assert.deepEqual(fast, { value: { updateAvailable: true }, timedOut: false });

  const hung = await withTimeout(
    () => new Promise<{ updateAvailable: boolean }>(() => undefined),
    15,
    { updateAvailable: false },
  );
  assert.deepEqual(hung, { value: { updateAvailable: false }, timedOut: true });
});

test('shouldRunForegroundUpdateCheck retries after failures and enforces cooldown after success', () => {
  const now = 1_000_000;
  assert.equal(
    shouldRunForegroundUpdateCheck({ lastCompletedAt: null, lastFailed: false, inFlight: true, promptVisible: false }, now),
    false,
  );
  assert.equal(
    shouldRunForegroundUpdateCheck({ lastCompletedAt: null, lastFailed: false, inFlight: false, promptVisible: true }, now),
    false,
  );
  assert.equal(
    shouldRunForegroundUpdateCheck({ lastCompletedAt: now - 1000, lastFailed: true, inFlight: false, promptVisible: false }, now),
    true,
  );
  assert.equal(
    shouldRunForegroundUpdateCheck({ lastCompletedAt: now - 60_000, lastFailed: false, inFlight: false, promptVisible: false }, now, 300_000),
    false,
  );
  assert.equal(
    shouldRunForegroundUpdateCheck({ lastCompletedAt: now - 300_000, lastFailed: false, inFlight: false, promptVisible: false }, now, 300_000),
    true,
  );
});

test('formatAppUpdateBuildLabel distinguishes embedded builds from OTA IDs', () => {
  assert.equal(formatAppUpdateBuildLabel(null, true), 'Embedded');
  assert.equal(formatAppUpdateBuildLabel('01a2cbf4-e7bb-7a85-a8d0-fc7bda5b3eb0', true), 'Embedded');
  assert.equal(formatAppUpdateBuildLabel('01a2cbf4-e7bb-7a85-a8d0-fc7bda5b3eb0', false), '01a2cbf4');
});

test('manual app update checker delegates when registered and reports unavailable when cleared', async () => {
  registerManualAppUpdateChecker(null);
  assert.deepEqual(await requestManualAppUpdateCheck(), { status: 'unavailable' });

  registerManualAppUpdateChecker(async () => ({ status: 'ota' }));
  assert.deepEqual(await requestManualAppUpdateCheck(), { status: 'ota' });

  registerManualAppUpdateChecker(null);
  assert.deepEqual(await requestManualAppUpdateCheck(), { status: 'unavailable' });
});
