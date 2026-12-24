const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const admin = require('./firebaseAdmin');
const { publicDiseaseAlert } = require('./shared/publicDiseaseAlert');
exports.publishPublicDiseaseAlert = onDocumentWritten('diseaseReports/{reportId}', async event => {
  const db = admin.firestore();
  const source = db.collection('diseaseReports').doc(event.params.reportId);
  const target = db.collection('publicDiseaseAlerts').doc(event.params.reportId);
  // Read current data to make out-of-order trigger deliveries harmless.
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(source);
    const projection = snapshot.exists ? publicDiseaseAlert(snapshot.data()) : null;
    if (projection) transaction.set(target, projection);
    else transaction.delete(target);
  });
});
