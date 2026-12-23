'use strict';

const { resolveCompanyTimeZone, getCalendarDayKey, deliverCompanyDailyNotifications } = require('./orsonDailyDelivery');
const VERSION = 1;

/** Search UTC instants, rather than adding 12h, so DST and quarter-hour zones stay correct. */
function nextDeliverySlot(timeZone, after = new Date()) {
  const { timeZone: zone } = resolveCompanyTimeZone(timeZone);
  const formatter = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const quarter = 15 * 60000;
  for (let at = Math.floor(after.getTime() / quarter) * quarter + quarter; at <= after.getTime() + 27 * 3600000; at += quarter) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(at)).map(part => [part.type, part.value]));
    const hour = Number(parts.hour);
    if (parts.minute === '00' && (hour === 6 || hour === 18))
      return { nextCheckAt: at, slotHour: hour, timeZone: zone };
  }
  throw new Error(`No daily delivery slot found for ${zone}`);
}

async function ensureFarmSchedule(db, companyId, company, now = new Date(), replace = false) {
  const ref = db.doc(`orsonDailySchedules/${companyId}`);
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    if (snapshot.exists && !replace && snapshot.data().version === VERSION) return;
    transaction.set(ref, { companyId, version: VERSION, ...nextDeliverySlot(company.timeZone || company.timezone, now) });
  });
}

async function seedSchedules(db, now) {
  const marker = db.doc('system/orsonDailySchedule');
  if ((await marker.get()).data()?.version === VERSION) return;
  let cursor;
  do {
    let query = db.collection('companies').orderBy('__name__').select('timeZone', 'timezone').limit(250);
    if (cursor) query = query.startAfter(cursor);
    const page = await query.get();
    for (const company of page.docs) await ensureFarmSchedule(db, company.id, company.data(), now);
    cursor = page.size === 250 ? page.docs.at(-1) : null;
  } while (cursor);
  await marker.set({ version: VERSION });
}

const DAILY_CONCURRENCY = 8;

async function runWithConcurrency(items, concurrency, worker) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      await worker(items[index], index);
    }
  });
  await Promise.all(runners);
}

async function runScheduledDailySupervisor({ db, now = new Date(), readers = {}, batchSize = 100 }) {
  await seedSchedules(db, now);
  let processedCount = 0, completedCount = 0, failedCount = 0, skippedCount = 0;
  // Updating nextCheckAt removes processed records from the query. No 25-farm truncation.
  while (true) {
    const due = await db.collection('orsonDailySchedules').where('nextCheckAt', '<=', now.getTime())
      .orderBy('nextCheckAt').limit(batchSize).get();
    if (due.empty) break;
    await runWithConcurrency(due.docs, DAILY_CONCURRENCY, async slot => {
      const schedule = slot.data();
      const company = await db.doc(`companies/${slot.id}`).get();
      if (!company.exists) { await slot.ref.delete(); return; }
      const zone = resolveCompanyTimeZone(company.data()).timeZone;
      if (zone !== schedule.timeZone) { await ensureFarmSchedule(db, slot.id, company.data(), now, true); return; }
      const day = getCalendarDayKey(zone, now);
      let completedDay = schedule.completedDay || null;
      // The evening slot is only a retry; don't re-read farm data after morning success.
      if (completedDay === day) skippedCount++;
      else {
        try {
          const result = await deliverCompanyDailyNotifications({ db, companyDoc: company, now, readers });
          if (result.status === 'completed' || result.reason === 'already_completed') { completedDay = day; completedCount++; }
          else if (result.status === 'failed') failedCount++;
          else skippedCount++;
        } catch (error) {
          failedCount++;
          console.error('orson_daily_delivery_failed', { companyId: slot.id, message: error.message });
        }
      }
      // CAS keeps a concurrent timezone edit from restoring an old schedule.
      await db.runTransaction(async transaction => {
        const current = await transaction.get(slot.ref);
        if (current.data()?.nextCheckAt !== schedule.nextCheckAt || current.data()?.timeZone !== schedule.timeZone) return;
        transaction.update(slot.ref, { ...nextDeliverySlot(zone, now), completedDay });
      });
      processedCount++;
    });
    if (due.size < batchSize) break;
  }
  return { processedCount, completedCount, failedCount, skippedCount };
}

module.exports = { nextDeliverySlot, ensureFarmSchedule, runScheduledDailySupervisor };
