import * as firestore from 'firebase/firestore';
import { bindFeedSupplementInventory } from './feedSupplementOperations';

export { latestActiveFeedMixBatch } from './feedSupplementOperations';

export const reverseFeedMixBatch = (db: firestore.Firestore, companyId: string, mixId: string, batchId: string, timeZone?: string) =>
  bindFeedSupplementInventory(db, firestore).reverseFeedMixBatch(companyId, mixId, batchId, timeZone);

export const applyFeedSupplementMix = (
  db: firestore.Firestore, companyId: string, mixId: string, pondId: string, quantityKg: number,
  timeZone?: string, notes?: string, operationId?: string,
) => bindFeedSupplementInventory(db, firestore).applyFeedSupplementMix(companyId, mixId, pondId, quantityKg, timeZone, notes, operationId);

export const archiveFeedMix = (db: firestore.Firestore, companyId: string, mixId: string) =>
  bindFeedSupplementInventory(db, firestore).archiveFeedMix(companyId, mixId);
