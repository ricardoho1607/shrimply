"use strict";

const ARCHIVE_TRIGGER_MIN_LENGTH = 250;
const ARCHIVE_KEEP_RECENT_COUNT = 100;
const ARCHIVE_RETENTION_DAYS = 180;
const DAY_MS = 24 * 60 * 60 * 1000;

const parseEntryDateKey = (entry) => {
  if (!entry || typeof entry !== "object") return null;
  if (typeof entry.date === "string" && /^\d{4}-\d{2}-\d{2}/.test(entry.date.trim())) {
    return entry.date.trim().slice(0, 10);
  }
  const created = entry.createdAt;
  if (created && typeof created.toDate === "function") {
    return created.toDate().toISOString().slice(0, 10);
  }
  if (created && typeof created.seconds === "number") {
    return new Date(created.seconds * 1000).toISOString().slice(0, 10);
  }
  if (typeof created === "string" && /^\d{4}-\d{2}-\d{2}/.test(created.trim())) {
    return created.trim().slice(0, 10);
  }
  return null;
};

const cutoffDateKey = (now = new Date(), retentionDays = ARCHIVE_RETENTION_DAYS) =>
  new Date(now.getTime() - retentionDays * DAY_MS).toISOString().slice(0, 10);

const finiteNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const entryDedupKey = (entry, fallbackIndex) => {
  if (entry && typeof entry.id === "string" && entry.id.trim()) return entry.id.trim();
  const date = parseEntryDateKey(entry) || "unknown";
  return `${date}:${entry?.pondId || ""}:${finiteNumber(entry?.quantity)}:${fallbackIndex}`;
};

/**
 * Splits `usageHistory` into entries that must remain inline on the parent inventory
 * document (last 180 days, plus at least the latest 100 entries) and older entries
 * grouped by `YYYY-MM` for archival into `usageArchive/{YYYY-MM}`.
 */
const partitionUsageHistoryForArchive = (
  usageHistory,
  now = new Date(),
  {
    triggerMinLength = ARCHIVE_TRIGGER_MIN_LENGTH,
    keepRecentCount = ARCHIVE_KEEP_RECENT_COUNT,
    retentionDays = ARCHIVE_RETENTION_DAYS,
  } = {},
) => {
  if (!Array.isArray(usageHistory) || usageHistory.length <= triggerMinLength) {
    return { shouldArchive: false, retained: usageHistory || [], buckets: new Map(), archivedCount: 0 };
  }

  const cutoff = cutoffDateKey(now, retentionDays);
  const indexed = usageHistory.map((entry, idx) => ({
    entry,
    idx,
    dateKey: parseEntryDateKey(entry),
  }));

  // Keep the most recent `keepRecentCount` entries by date (or array order if undated)
  // regardless of age, plus every entry on or after `cutoff` (or undated entries).
  const sortedNewestFirst = [...indexed].sort((a, b) => {
    const da = a.dateKey || "9999-99-99";
    const db = b.dateKey || "9999-99-99";
    if (da !== db) return db.localeCompare(da);
    return b.idx - a.idx;
  });

  const protectedIndices = new Set(
    sortedNewestFirst.slice(0, keepRecentCount).map((row) => row.idx),
  );

  const retained = [];
  const buckets = new Map();
  let archivedCount = 0;

  for (const row of indexed) {
    const isOld = row.dateKey !== null && row.dateKey < cutoff;
    if (!isOld || protectedIndices.has(row.idx)) {
      retained.push(row.entry);
      continue;
    }
    const monthKey = row.dateKey.slice(0, 7);
    const list = buckets.get(monthKey) || [];
    list.push(row.entry);
    buckets.set(monthKey, list);
    archivedCount += 1;
  }

  return {
    shouldArchive: archivedCount > 0,
    retained,
    buckets,
    archivedCount,
  };
};

const shouldConsiderUsageArchive = (itemData, now = new Date()) => {
  if (!itemData || !Array.isArray(itemData.usageHistory)) return false;
  if (itemData.usageHistory.length <= ARCHIVE_TRIGGER_MIN_LENGTH) return false;
  const cutoff = cutoffDateKey(now);
  return itemData.usageHistory.some((entry) => {
    const key = parseEntryDateKey(entry);
    return key !== null && key < cutoff;
  });
};

const mergeArchiveBucket = (existingEntries = [], incomingEntries = []) => {
  const byKey = new Map();
  existingEntries.forEach((entry, index) => {
    byKey.set(entryDedupKey(entry, index), entry);
  });
  let addedCount = 0;
  let addedQty = 0;
  let addedCost = 0;
  incomingEntries.forEach((entry, index) => {
    const key = entryDedupKey(entry, existingEntries.length + index);
    if (!byKey.has(key)) {
      byKey.set(key, entry);
      addedCount += 1;
      addedQty += finiteNumber(entry?.quantity);
      const entryCost = entry?.totalCost != null
        ? finiteNumber(entry.totalCost)
        : finiteNumber(entry?.quantity) * finiteNumber(entry?.unitPrice);
      addedCost += entryCost;
    }
  });
  return {
    entries: Array.from(byKey.values()),
    addedCount,
    addedQty,
    addedCost,
  };
};

const archiveOldInventoryUsage = async (db, companyId, collectionName, itemId, now = new Date()) => {
  if (!companyId || !itemId || !["feeds", "additives"].includes(collectionName)) {
    return { archived: false, archivedCount: 0 };
  }
  const itemRef = db.collection("companies").doc(companyId).collection(collectionName).doc(itemId);
  return db.runTransaction(async (transaction) => {
    const itemSnap = await transaction.get(itemRef);
    if (!itemSnap.exists) return { archived: false, archivedCount: 0 };
    const item = itemSnap.data() || {};
    const plan = partitionUsageHistoryForArchive(item.usageHistory, now);
    if (!plan.shouldArchive) return { archived: false, archivedCount: 0 };

    const monthKeys = Array.from(plan.buckets.keys()).sort();
    const bucketRefs = monthKeys.map((month) => itemRef.collection("usageArchive").doc(month));
    const bucketSnaps = await Promise.all(bucketRefs.map((ref) => transaction.get(ref)));

    let totalAddedCount = 0;
    let totalAddedQty = 0;
    let totalAddedCost = 0;
    let maxArchivedDate = typeof item.archivedUsageThroughDate === "string" ? item.archivedUsageThroughDate : "";

    monthKeys.forEach((month, idx) => {
      const existing = bucketSnaps[idx].exists ? (bucketSnaps[idx].data()?.entries || []) : [];
      const incoming = plan.buckets.get(month) || [];
      const merged = mergeArchiveBucket(existing, incoming);
      totalAddedCount += merged.addedCount;
      totalAddedQty += merged.addedQty;
      totalAddedCost += merged.addedCost;
      for (const entry of incoming) {
        const key = parseEntryDateKey(entry);
        if (key && key > maxArchivedDate) maxArchivedDate = key;
      }
      transaction.set(bucketRefs[idx], {
        month,
        companyId,
        itemId,
        collectionName,
        entries: merged.entries,
        count: merged.entries.length,
        updatedAt: now.toISOString(),
      }, { merge: true });
    });

    const existingMonths = Array.isArray(item.archivedUsageMonths) ? item.archivedUsageMonths : [];
    const mergedMonths = Array.from(new Set([...existingMonths, ...monthKeys])).sort();

    transaction.update(itemRef, {
      usageHistory: plan.retained,
      archivedUsageCount: finiteNumber(item.archivedUsageCount) + totalAddedCount,
      archivedUsageTotalQty: finiteNumber(item.archivedUsageTotalQty) + totalAddedQty,
      archivedUsageTotalCost: finiteNumber(item.archivedUsageTotalCost) + totalAddedCost,
      archivedUsageThroughDate: maxArchivedDate || null,
      archivedUsageMonths: mergedMonths,
    });

    return {
      archived: true,
      archivedCount: plan.archivedCount,
      addedCount: totalAddedCount,
      months: monthKeys,
    };
  });
};

module.exports = {
  ARCHIVE_TRIGGER_MIN_LENGTH,
  ARCHIVE_KEEP_RECENT_COUNT,
  ARCHIVE_RETENTION_DAYS,
  parseEntryDateKey,
  cutoffDateKey,
  partitionUsageHistoryForArchive,
  shouldConsiderUsageArchive,
  mergeArchiveBucket,
  archiveOldInventoryUsage,
};
