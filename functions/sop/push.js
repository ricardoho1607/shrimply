"use strict";
const admin = require("../firebaseAdmin");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { hash } = require("./evidence");

const PUSH_CONCURRENCY = 8;
const EXPO_PUSH_BATCH_SIZE = 100;

async function runWithConcurrency(items, concurrency, worker) {
  let cursor = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (cursor < items.length) {
        const index = cursor++;
        await worker(items[index], index);
      }
    }),
  );
}

function localTimeHHMM(ms, zone) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(ms));
}

function isQuiet(now, zone, start, end) {
  if (start === end) return false;
  const time = localTimeHHMM(now, zone);
  return start < end
    ? time >= start && time < end
    : time >= start || time < end;
}

function nextQuietEndMs(now, zone, start, end) {
  if (!start || !end || start === end) return now + 300000;
  try {
    const startMinute = Math.floor(now / 60000) * 60000 + 60000;
    const maxSearch = startMinute + 24 * 60 * 60000;
    // Step in 15-minute increments first, then refine to the exact minute.
    const step = 15 * 60000;
    let firstOutside = null;
    for (let t = startMinute; t <= maxSearch; t += step) {
      if (!isQuiet(t, zone, start, end)) {
        firstOutside = t;
        break;
      }
    }
    if (firstOutside === null) return now + 300000;
    const refineStart = Math.max(startMinute, firstOutside - step + 60000);
    for (let t = refineStart; t <= firstOutside; t += 60000) {
      if (!isQuiet(t, zone, start, end)) return t;
    }
    return firstOutside;
  } catch {
    return now + 300000;
  }
}

async function deliverSopPush(
  db,
  fetcher = fetch,
  now = Date.now(),
  singleRef = null,
) {
  const pending = singleRef
    ? { docs: [await singleRef.get()], size: 1 }
    : await db
        .collectionGroup("sopNotifications")
        .where("pushStatus", "==", "pending")
        .where("nextAttemptAt", "<=", now)
        .limit(100)
        .get();

  const companyCache = new Map();
  const userCache = new Map();
  const getCompany = (companyRef) => {
    const id = companyRef.id;
    if (!companyCache.has(id)) {
      companyCache.set(id, companyRef.get().then((snap) => snap.data()));
    }
    return companyCache.get(id);
  };
  const getUser = (uid) => {
    if (!userCache.has(uid)) {
      userCache.set(uid, db.doc(`users/${uid}`).get().then((snap) => snap.data()));
    }
    return userCache.get(uid);
  };

  const notificationStates = [];
  const outbound = [];

  await runWithConcurrency(pending.docs, PUSH_CONCURRENCY, async (notification) => {
    if (!notification.exists || notification.data().pushStatus !== "pending")
      return;
    const n = notification.data();
    const companyRef = notification.ref.parent.parent;
    const companyId = companyRef.id;
    const [company, user] = await Promise.all([
      getCompany(companyRef),
      getUser(n.recipientId),
    ]);
    if (
      !company ||
      user?.founderAccessSuspended ||
      (company.ownerId !== n.recipientId &&
        (!(company.teamMembers || []).includes(n.recipientId) ||
          user?.companyId !== companyId))
    ) {
      await notification.ref.update({ pushStatus: "cancelled" });
      return;
    }
    const devices = await db
      .collection("sopDevices")
      .where("uid", "==", n.recipientId)
      .where("companyId", "==", companyId)
      .where("enabled", "==", true)
      .get();
    if (!devices.size) {
      await notification.ref.update({ pushStatus: "no_device" });
      return;
    }

    const state = {
      notification,
      waiting: false,
      nextAttemptAt: null,
    };
    notificationStates.push(state);
    const zone = company.timeZone || "UTC";

    for (const device of devices.docs) {
      const d = device.data();
      if (!user) {
        await device.ref.update({ enabled: false });
        continue;
      }
      if (
        Number.isFinite(user.founderSessionValidAfter) &&
        (!Number.isFinite(d.authTime) ||
          d.authTime <= user.founderSessionValidAfter)
      ) {
        await device.ref.update({ enabled: false });
        continue;
      }
      const deliveryRef = db
        .collection("sopPushDeliveries")
        .doc(hash([notification.ref.path, device.id]));
      if (
        n.severity !== "critical" &&
        isQuiet(now, zone, d.quietStart, d.quietEnd)
      ) {
        state.waiting = true;
        const quietEndAt = nextQuietEndMs(now, zone, d.quietStart, d.quietEnd);
        state.nextAttemptAt =
          state.nextAttemptAt === null
            ? quietEndAt
            : Math.min(state.nextAttemptAt, quietEndAt);
        continue;
      }
      const lease = await db.runTransaction(async (tx) => {
        const s = await tx.get(deliveryRef);
        if (
          s.data()?.status === "sent" ||
          s.data()?.status === "disabled" ||
          s.data()?.leaseUntil > now
        )
          return false;
        tx.set(deliveryRef, {
          notificationPath: notification.ref.path,
          deviceId: device.id,
          status: "sending",
          leaseUntil: now + 120000,
          attempts: (s.data()?.attempts || 0) + 1,
        });
        return true;
      });
      if (!lease) continue;
      outbound.push({
        state,
        device,
        deliveryRef,
        message: {
          to: d.token,
          title: n.title,
          body: "Open Shrimply To-do to review your farm work.",
          data: {
            url: `/todo?taskId=${encodeURIComponent(n.taskId || "")}`,
            companyId,
            severity: n.severity,
          },
          channelId:
            n.severity === "critical" ? "sop-critical" : "sop-routine",
          sound: n.severity === "critical" ? "default" : undefined,
        },
      });
    }
  });

  for (let offset = 0; offset < outbound.length; offset += EXPO_PUSH_BATCH_SIZE) {
    const batch = outbound.slice(offset, offset + EXPO_PUSH_BATCH_SIZE);
    const payload =
      batch.length === 1
        ? batch[0].message
        : batch.map((entry) => entry.message);
    try {
      const response = await fetcher("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(`Expo push ${response.status}`);
      const body = await response.json();
      const tickets = Array.isArray(body?.data)
        ? body.data
        : batch.length === 1
          ? [body?.data]
          : [];
      await runWithConcurrency(batch, PUSH_CONCURRENCY, async (entry, idx) => {
        const ticket = tickets[idx];
        if (ticket?.status === "ok") {
          await entry.deliveryRef.update({
            status: "sent",
            ticketId: ticket.id,
            sentAt: now,
            nextReceiptAt: now + 900000,
          });
        } else if (ticket?.details?.error === "DeviceNotRegistered") {
          await Promise.all([
            entry.device.ref.update({ enabled: false }),
            entry.deliveryRef.update({ status: "disabled" }),
          ]);
        } else {
          entry.state.waiting = true;
          const retryAt = now + 300000;
          entry.state.nextAttemptAt =
            entry.state.nextAttemptAt === null
              ? retryAt
              : Math.min(entry.state.nextAttemptAt, retryAt);
          await entry.deliveryRef.update({
            status: "retry",
            leaseUntil: 0,
            error: String(ticket?.message || "Push delivery failed").slice(
              0,
              500,
            ),
          });
        }
      });
    } catch (error) {
      await runWithConcurrency(batch, PUSH_CONCURRENCY, async (entry) => {
        entry.state.waiting = true;
        const retryAt = now + 300000;
        entry.state.nextAttemptAt =
          entry.state.nextAttemptAt === null
            ? retryAt
            : Math.min(entry.state.nextAttemptAt, retryAt);
        await entry.deliveryRef.update({
          status: "retry",
          leaseUntil: 0,
          error: String(error).slice(0, 500),
        });
      });
    }
  }

  await runWithConcurrency(notificationStates, PUSH_CONCURRENCY, async (state) => {
    await state.notification.ref.update(
      state.waiting
        ? { nextAttemptAt: state.nextAttemptAt ?? now + 300000 }
        : { pushStatus: "sent" },
    );
  });

  const receipts = await db
    .collection("sopPushDeliveries")
    .where("status", "==", "sent")
    .where("nextReceiptAt", "<=", now)
    .limit(100)
    .get();
  if (receipts.size) {
    const response = await fetcher(
      "https://exp.host/--/api/v2/push/getReceipts",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: receipts.docs.map((d) => d.data().ticketId),
        }),
      },
    );
    if (response.ok) {
      const { data } = await response.json();
      await runWithConcurrency(receipts.docs, PUSH_CONCURRENCY, async (r) => {
        const receipt = data?.[r.data().ticketId];
        if (!receipt) {
          await r.ref.update({ nextReceiptAt: now + 900000 });
          return;
        }
        if (receipt.details?.error === "DeviceNotRegistered")
          await db
            .collection("sopDevices")
            .doc(r.data().deviceId)
            .update({ enabled: false });
        await r.ref.update({
          status: receipt.status === "ok" ? "delivered" : "receipt_error",
          receipt,
          checkedAt: now,
        });
      });
    }
  }
  return { processed: pending.size };
}
exports.deliverSopNotifications = onSchedule(
  { schedule: "every 5 minutes", region: "asia-southeast1", timeoutSeconds: 120, maxInstances: 1 },
  () => deliverSopPush(admin.firestore()),
);
exports.deliverSopPush = deliverSopPush;
exports.isQuiet = isQuiet;
exports.nextQuietEndMs = nextQuietEndMs;

exports.deliverCriticalSopPush = onDocumentCreated(
  {
    document: "companies/{companyId}/sopNotifications/{notificationId}",
    timeoutSeconds: 120,
  },
  (event) =>
    event.data?.data()?.severity === "critical"
      ? deliverSopPush(admin.firestore(), fetch, Date.now(), event.data.ref)
      : null,
);
