const { HttpsError } = require('firebase-functions/v2/https');
const {
  belongsToCurrentCycle,
  buildStoredOverwatch,
  evaluatePondPlanktonOverwatch,
} = require('./planktonOverwatchContext');

const LAB_MAX_POND_RESULTS = 200;
const isDocumentId = (id) => typeof id === 'string' && id.length > 0
  && id.length <= 160 && !id.includes('/') && id !== '.' && id !== '..';
const reportIdOf = (status) => status?.labReportId || status?.reportId || status?.id;

const rebuildLatestLabStatus = (latest, summaries, deletedId) => {
  const { byType: existingTypes, ...top } = latest || {};
  const byType = { ...existingTypes };
  const typeOf = (status) => status.reportType === 'plankton' ? 'plankton' : 'water_quality';
  if (reportIdOf(top) && !byType[typeOf(top)]) byType[typeOf(top)] = top;
  for (const [type, status] of Object.entries(byType)) {
    if (reportIdOf(status) !== deletedId) continue;
    const prior = summaries.find(summary => typeOf(summary) === type);
    if (!prior) {
      delete byType[type];
      continue;
    }
    const { id, companyId, pondId, pondCode, findings, cycleName, ...restored } = prior;
    byType[type] = { ...restored, labReportId: prior.labReportId || id };
  }
  const replacement = !reportIdOf(top) || reportIdOf(top) === deletedId
    ? Object.values(byType).filter(Boolean)
      .sort((a, b) => String(b.sampleDate || '').localeCompare(String(a.sampleDate || '')))[0]
    : top;
  return reportIdOf(replacement) ? { ...replacement, byType } : null;
};

async function removeConfirmedLabReport({ db, reportRef, authorize, companyId, fieldValue }) {
  return db.runTransaction(async (transaction) => {
    await authorize(transaction);
    const reportSnapshot = await transaction.get(reportRef);
    if (!reportSnapshot.exists) return { pdfUpload: false };
    const report = reportSnapshot.data();
    if (report.status !== 'confirmed') {
      throw new HttpsError('failed-precondition', 'Only confirmed reports can be deleted here.');
    }
    const rows = Array.isArray(report.pondResults) ? report.pondResults.slice(0, LAB_MAX_POND_RESULTS) : [];
    const pondIds = [...new Set(rows.map(row => row?.pondId).filter(isDocumentId))];
    const affected = await Promise.all(pondIds.map(async pondId => {
      const pondRef = reportRef.parent.parent.collection('ponds').doc(pondId);
      const summaries = pondRef.collection('labSummaries');
      const summaryRef = summaries.doc(reportRef.id);
      const [pondSnapshot, summarySnapshot] = await Promise.all([
        transaction.get(pondRef), transaction.get(summaryRef),
      ]);
      if (!pondSnapshot.exists) return { summaryRef, summaryExists: summarySnapshot.exists };
      const pond = pondSnapshot.data();
      const latest = pond.latestLabStatus;
      const latestAffected = [latest, ...Object.values(latest?.byType || {})]
        .some(status => reportIdOf(status) === reportRef.id);
      const overwatchAffected = summarySnapshot.exists || pond.latestPlanktonOverwatch?.sourceId === reportRef.id;
      if (!latestAffected && !overwatchAffected) return null;

      // Use the same history window as Overwatch, plus one row for the report being removed.
      const history = await transaction.get(summaries.orderBy('sampleDate', 'desc').limit(9));
      const remaining = history.docs.filter(doc => doc.id !== reportRef.id)
        .map(doc => ({ ...doc.data(), id: doc.id }))
        .filter(summary => belongsToCurrentCycle(summary, pond, pondId));
      const patch = {};
      if (latestAffected) {
        patch.latestLabStatus = rebuildLatestLabStatus(latest, remaining, reportRef.id) || fieldValue.delete();
      }
      if (overwatchAffected) {
        const result = evaluatePondPlanktonOverwatch({ pond, pondId, labSummaries: remaining.slice(0, 8) });
        const source = remaining.find(summary => summary.metrics?.plankton);
        const snapshot = buildStoredOverwatch({
          result, pond, pondId, sourceType: 'lab_report', sourceId: source?.id,
        });
        patch.latestPlanktonOverwatch = snapshot
          ? { ...snapshot, companyId, evaluatedAt: fieldValue.serverTimestamp() }
          : fieldValue.delete();
      }
      return { pondRef, patch, summaryRef, summaryExists: summarySnapshot.exists };
    }));
    for (const row of affected) {
      if (!row) continue;
      if (row.summaryExists) transaction.delete(row.summaryRef);
      if (row.patch) transaction.update(row.pondRef, { ...row.patch, updatedAt: fieldValue.serverTimestamp() });
    }
    transaction.delete(reportRef);
    return { pdfUpload: report.entryMode === 'pdf_upload' };
  });
}

module.exports = { isDocumentId, rebuildLatestLabStatus, removeConfirmedLabReport };
