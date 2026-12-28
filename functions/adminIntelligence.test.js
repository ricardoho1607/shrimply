const assert = require("node:assert/strict");
const Module = require("node:module");
const test = require("node:test");

function loadHandlers() {
  const load = Module._load;
  Module._load = function (name, ...args) {
    if (name === "firebase-functions/v2/https") {
      return { HttpsError: class extends Error {
        constructor(code, message) { super(message); this.code = code; }
      } };
    }
    if (name === "./shared/guardedCallable") return { onCall: (_, handler) => handler };
    if (name === "./abuseProtection") {
      return { enforceFixedWindowLimits: async () => {}, logCallableAppCheckStatus: () => {} };
    }
    return load.call(this, name, ...args);
  };
  try {
    return require("./adminIntelligence");
  } finally {
    Module._load = load;
  }
}

const handlers = loadHandlers();
const owner = { uid: "owner", token: { platformOwner: true } };
const large = { feeds: 100, additives: 100, expenses: 100000, revenues: 10000 };

function fixture({ sizes = large, delayed = false, dropped = [], company = true } = {}) {
  const reads = { documents: 0, scalars: 0, attempts: [] };
  const audits = [];
  function collection(name) {
    async function read(aggregate) {
      reads.attempts.push(name);
      if (delayed) await new Promise((resolve) => setTimeout(resolve, 5));
      if (dropped.includes(name)) throw new Error("query dropped");
      const size = sizes[name] ?? 0;
      if (aggregate) {
        reads.scalars++;
        return { data: () => ({ count: size }) };
      }
      reads.documents += size;
      return { size, docs: Array.from({ length: size }, (_, id) => ({ id })) };
    }
    return {
      doc: (id) => ({
        get: async () => ({
          id,
          exists: name === "users" || (name === "companies" && company),
          data: () => name === "users" ? { companyId: "farm", email: "user@example.org" } : {},
          ref: { collection },
        }),
      }),
      where() { return this; },
      limit() { return this; },
      get: () => Object.hasOwn(large, name) ? read(false) : Promise.resolve({ size: 0, docs: [] }),
      count: () => ({ get: () => read(true) }),
      add: async (event) => audits.push(event),
    };
  }
  const firestore = () => ({ collection });
  firestore.FieldValue = { serverTimestamp: () => "timestamp" };
  const handler = handlers({ admin: { firestore } }).getAdminAccountIntelligence;
  return { run: (auth = owner) => handler({ auth, data: { userId: "target" } }), reads, audits };
}

for (const [name, options, inventory, finance] of [
  ["large", {}, 200, 110000],
  ["delayed", { delayed: true }, 200, 110000],
  ["empty", { sizes: {} }, 0, 0],
  ["partial", { dropped: ["feeds", "expenses"] }, 100, 10000],
  ["small partial", { sizes: { feeds: 3, expenses: 8 }, dropped: ["additives", "revenues"] }, 3, 8],
  ["dropped", { dropped: Object.keys(large) }, null, null],
  ["missing company", { company: false }, null, null],
]) {
  test(`account totals: ${name}`, async () => {
    const { run, reads, audits } = fixture(options);
    const result = await run();
    for (const [key, expected] of [["inventory", inventory], ["finance", finance]]) {
      const item = result.adoption.find((entry) => entry.key === key);
      assert.equal(item.eventCount, expected);
      assert.equal(item.availability, expected === null ? "unavailable" : "live");
      const target = key === "inventory" ? 15 : 16;
      assert.equal(item.percentage, Math.min(100, Math.round((expected ?? 0) * 100 / target)));
    }
    assert.equal(result.email, "user@example.org");
    assert.equal(audits.length, 1);
    assert.equal(audits[0].action, "account.contact.reveal");
    assert.equal(audits[0].actorId, owner.uid);
    assert.equal(audits[0].targetId, result.id);
    const expectedQueries = options.company === false ? [] : Object.keys(large);
    assert.deepEqual(reads.attempts.sort(), expectedQueries.sort());
    assert.equal(reads.documents, 0);
    assert.equal(reads.scalars, expectedQueries.length - (options.dropped?.length ?? 0));
  });
}

test("account totals require a signed-in platform owner", async () => {
  const { run, reads, audits } = fixture();
  await assert.rejects(run(null), { code: "unauthenticated" });
  await assert.rejects(run({ uid: "member" }), { code: "permission-denied" });
  assert.deepEqual(reads.attempts, []);
  assert.deepEqual(audits, []);
});
