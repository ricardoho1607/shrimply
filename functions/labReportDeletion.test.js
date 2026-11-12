const assert = require('node:assert/strict');
const test = require('node:test');
const { removeConfirmedLabReport } = require('./labReportDeletion');

const lab = (labReportId, reportType, sampleDate, pondCycleId = 'cycle') => ({
  labReportId, reportType, sampleDate, pondCycleId,
});

function fixture(entries) {
  const data = new Map(Object.entries(entries));
  const deletedField = Symbol('delete field');
  const ref = path => ({
    path,
    id: path.split('/').at(-1),
    get parent() { return ref(path.slice(0, path.lastIndexOf('/'))); },
    collection: name => ref(`${path}/${name}`),
    doc: id => ref(`${path}/${id}`),
    orderBy: () => ({ limit: limit => ({ path, limit }) }),
  });
  const snapshot = (path) => ({
    id: path.split('/').at(-1), exists: data.has(path), data: () => data.get(path),
  });
  const db = {
    runTransaction: async callback => {
      const writes = [];
      const result = await callback({
        get: async reference => {
          assert.equal(writes.length, 0, 'Firestore requires all reads before writes');
          if (!reference.limit) return snapshot(reference.path);
          const docs = [...data.keys()].filter(path => path.startsWith(`${reference.path}/`))
            .map(snapshot)
            .sort((a, b) => b.data().sampleDate.localeCompare(a.data().sampleDate))
            .slice(0, reference.limit);
          return { docs };
        },
        delete: reference => writes.push(() => data.delete(reference.path)),
        update: (reference, patch) => writes.push(() => {
          const next = { ...data.get(reference.path) };
          for (const [key, value] of Object.entries(patch)) {
            if (value === deletedField) delete next[key];
            else next[key] = value;
          }
          data.set(reference.path, next);
        }),
      });
      writes.forEach(write => write());
      return result;
    },
  };
  const remove = (authorize = async () => {}) => removeConfirmedLabReport({
    db, reportRef: ref('companies/farm/labReports/remove'), authorize, companyId: 'farm',
    fieldValue: { delete: () => deletedField, serverTimestamp: () => 'now' },
  });
  return { data, remove };
}

const reportPath = 'companies/farm/labReports/remove';
const pondPath = 'companies/farm/ponds/a';
const summaryPath = `${pondPath}/labSummaries`;

test('deleting a confirmed report removes its summary, restores the prior lab status and drops stale Overwatch', async () => {
  const removed = lab('remove', 'plankton', '2026-11-12');
  const prior = lab('prior', 'plankton', '2026-11-08');
  const water = lab('water', 'water_quality', '2026-11-09');
  const { data, remove } = fixture({
    [reportPath]: { status: 'confirmed', entryMode: 'pdf_upload', pondResults: [{ pondId: 'a' }, { pondId: 'a' }] },
    [pondPath]: {
      pondCycleId: 'cycle',
      latestLabStatus: { ...removed, byType: { plankton: removed, water_quality: water } },
      latestPlanktonOverwatch: { sourceType: 'pond_record', sourceId: 'record-with-removed-lab-input' },
    },
    [`${summaryPath}/remove`]: removed,
    [`${summaryPath}/prior`]: prior,
    [`${summaryPath}/water`]: water,
    [`${summaryPath}/old-cycle`]: lab('old-cycle', 'plankton', '2026-11-11', 'previous-cycle'),
  });

  assert.deepEqual(await remove(), { pdfUpload: true });
  assert.equal(data.has(reportPath), false);
  assert.equal(data.has(`${summaryPath}/remove`), false);
  assert.deepEqual(data.get(`${summaryPath}/prior`), prior);
  assert.deepEqual(data.get(pondPath).latestLabStatus, { ...water, byType: { water_quality: water, plankton: prior } });
  assert.equal(data.get(pondPath).latestPlanktonOverwatch, undefined);
  assert.deepEqual(await remove(), { pdfUpload: false });
});

test('deleting the only result clears the current lab status without touching other pond data', async () => {
  const only = lab('remove', 'water_quality', '2026-11-12');
  const { data, remove } = fixture({
    [reportPath]: { status: 'confirmed', entryMode: 'manual', pondResults: [{ pondId: 'a' }] },
    [pondPath]: { pondCycleId: 'cycle', pondName: 'A', latestLabStatus: only },
    [`${summaryPath}/remove`]: only,
  });
  assert.deepEqual(await remove(), { pdfUpload: false });
  assert.deepEqual(data.get(pondPath), { pondCycleId: 'cycle', pondName: 'A', updatedAt: 'now' });
});

test('denied access and non-confirmed reports leave the report untouched', async () => {
  const { data, remove } = fixture({ [reportPath]: { status: 'draft' } });
  await assert.rejects(remove(async () => { throw new Error('denied'); }), /denied/);
  await assert.rejects(remove(), { code: 'failed-precondition' });
  assert.deepEqual(data.get(reportPath), { status: 'draft' });
});
