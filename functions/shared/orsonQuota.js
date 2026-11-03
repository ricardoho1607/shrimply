"use strict";
const admin = require("../firebaseAdmin");
const { HttpsError } = require("firebase-functions/v2/https");
const { farmDateKey } = require("../farmDate");
const { evaluateOrsonQuota } = require("../orsonRequestPolicy");
const { resolveEntitlements } = require("./companyEntitlements");
const { META_MODEL_API_MODEL } = require("./metaModelApi");
const positiveNumberOr = (value, fallback) =>
  Number.isFinite(Number(value)) && Number(value) >= 0
    ? Number(value)
    : fallback;
const META_INPUT_USD_PER_MILLION = positiveNumberOr(
  process.env.META_INPUT_USD_PER_MILLION,
  0.1,
);
const META_OUTPUT_USD_PER_MILLION = positiveNumberOr(
  process.env.META_OUTPUT_USD_PER_MILLION,
  0.2,
);
const orsonWeekKey = (dateKey) => {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() - day + 1);
  return date.toISOString().slice(0, 10);
};

const reserveServerOrsonRequest = async (
  db,
  companyId,
  aiFunction,
  timeZone,
) => {
  const dateKey = farmDateKey(timeZone);
  const monthKey = dateKey.slice(0, 7);
  const weekKey = orsonWeekKey(dateKey);
  const companyRef = db.collection("companies").doc(companyId);
  const usageRef = companyRef.collection("orsonUsage").doc(dateKey);
  const monthlyRef = companyRef.collection("orsonUsageMonthly").doc(monthKey);
  const weeklyRef = companyRef.collection("orsonUsageWeekly").doc(weekKey);
  const entitlementsRef = companyRef.collection("entitlements").doc("current");

  return db.runTransaction(async (transaction) => {
    const [
      usageSnap,
      monthlySnap,
      weeklySnap,
      entitlementsSnap,
      companySnap,
      grantSnap,
      overrideSnap,
    ] = await Promise.all([
      transaction.get(usageRef),
      transaction.get(monthlyRef),
      transaction.get(weeklyRef),
      transaction.get(entitlementsRef),
      transaction.get(companyRef),
      transaction.get(
        companyRef.collection("subscriptionGrants").doc("current"),
      ),
      transaction.get(companyRef.collection("accessOverrides").doc("current")),
    ]);
    const usage = usageSnap.exists ? usageSnap.data() || {} : {};
    const functions =
      usage.functions && typeof usage.functions === "object"
        ? usage.functions
        : {};
    const entitlements = resolveEntitlements(
      entitlementsSnap.exists ? entitlementsSnap.data() : null,
      companySnap.exists ? companySnap.data() : {},
      Date.now(),
      grantSnap.data(),
      overrideSnap.data(),
      companySnap.createTime,
    );
    const dailyLimits = {
      chat: entitlements.orson.dailyChat,
      projection: entitlements.orson.dailyProjection,
      total:
        entitlements.orson.dailyChat === null ||
        entitlements.orson.dailyProjection === null
          ? null
          : entitlements.orson.dailyChat + entitlements.orson.dailyProjection,
    };
    const quota = evaluateOrsonQuota(functions, aiFunction, dailyLimits);
    const monthlyTotal =
      monthlySnap.exists && Number.isInteger(monthlySnap.data()?.total)
        ? monthlySnap.data().total
        : 0;
    const monthlyLimit = entitlements.orson.monthlyTotal;
    if (Number.isInteger(monthlyLimit) && monthlyTotal >= monthlyLimit) {
      throw new HttpsError(
        "resource-exhausted",
        `Orson monthly company limit reached (${monthlyTotal}/${monthlyLimit}).`,
        {
          aiFunction,
          quota: "monthly",
          limit: monthlyLimit,
          used: monthlyTotal,
          planId: entitlements.planId,
          dateKey,
        },
      );
    }
    const weeklyProjection =
      weeklySnap.exists && Number.isInteger(weeklySnap.data()?.projection)
        ? weeklySnap.data().projection
        : 0;
    const weeklyProjectionLimit = entitlements.orson.weeklyProjection;
    if (
      aiFunction === "projection" &&
      Number.isInteger(weeklyProjectionLimit) &&
      weeklyProjection >= weeklyProjectionLimit
    ) {
      throw new HttpsError(
        "resource-exhausted",
        `Orson weekly projection limit reached (${weeklyProjection}/${weeklyProjectionLimit}).`,
        {
          aiFunction,
          quota: "weekly-projection",
          limit: weeklyProjectionLimit,
          used: weeklyProjection,
          planId: entitlements.planId,
          dateKey,
        },
      );
    }

    if (!quota.allowed) {
      throw new HttpsError(
        "resource-exhausted",
        `Orson ${quota.quota} daily limit reached (${quota.used}/${quota.limit}).`,
        {
          aiFunction,
          quota: quota.quota,
          limit: quota.limit,
          used: quota.used,
          planId: entitlements.planId,
          dateKey,
        },
      );
    }

    transaction.set(
      usageRef,
      {
        dateKey,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        functions: quota.next,
      },
      { merge: true },
    );
    transaction.set(
      monthlyRef,
      {
        monthKey,
        total: monthlyTotal + 1,
        chat: admin.firestore.FieldValue.increment(
          aiFunction === "chat" ? 1 : 0,
        ),
        projection: admin.firestore.FieldValue.increment(
          aiFunction === "projection" ? 1 : 0,
        ),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    if (aiFunction === "projection") {
      transaction.set(
        weeklyRef,
        {
          weekKey,
          projection: weeklyProjection + 1,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    }

    return {
      dateKey,
      aiFunction,
      planId: entitlements.planId,
      limit: dailyLimits[aiFunction],
      used: quota.next[aiFunction],
      remaining:
        dailyLimits[aiFunction] === null
          ? null
          : Math.max(dailyLimits[aiFunction] - quota.next[aiFunction], 0),
      monthlyLimit,
      monthlyUsed: monthlyTotal + 1,
    };
  });
};

const recordOrsonModelCost = async (
  db,
  companyId,
  timeZone,
  generated,
  useWebLookup,
) => {
  const inputTokens = [generated.inputTokens, generated.reviewInputTokens]
    .filter(Number.isFinite)
    .reduce((sum, value) => sum + value, 0);
  const outputTokens = [generated.outputTokens, generated.reviewOutputTokens]
    .filter(Number.isFinite)
    .reduce((sum, value) => sum + value, 0);
  const modelCalls =
    Number.isFinite(generated.reviewInputTokens) ||
    Number.isFinite(generated.reviewOutputTokens)
      ? 2
      : 1;
  const estimatedCostUsd =
    (inputTokens * META_INPUT_USD_PER_MILLION +
      outputTokens * META_OUTPUT_USD_PER_MILLION) /
    1_000_000;
  const monthKey = farmDateKey(timeZone).slice(0, 7);
  await db
    .collection("companies")
    .doc(companyId)
    .collection("orsonCost")
    .doc(monthKey)
    .set(
      {
        monthKey,
        model: META_MODEL_API_MODEL,
        inputTokens: admin.firestore.FieldValue.increment(inputTokens),
        outputTokens: admin.firestore.FieldValue.increment(outputTokens),
        modelCalls: admin.firestore.FieldValue.increment(modelCalls),
        userRequests: admin.firestore.FieldValue.increment(1),
        webLookupRequests: admin.firestore.FieldValue.increment(
          useWebLookup ? 1 : 0,
        ),
        estimatedCostUsdMicros: admin.firestore.FieldValue.increment(
          Math.round(estimatedCostUsd * 1_000_000),
        ),
        pricing: {
          inputUsdPerMillion: META_INPUT_USD_PER_MILLION,
          outputUsdPerMillion: META_OUTPUT_USD_PER_MILLION,
        },
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
};

module.exports = { reserveServerOrsonRequest, recordOrsonModelCost };
