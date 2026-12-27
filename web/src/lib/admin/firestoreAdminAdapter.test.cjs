const assert = require('node:assert/strict');
const test = require('node:test');
const { loadModule } = require('../../../../scripts/test-module.cjs');
const companyCounts = require('./companyCounts.ts');

const feeds = 'companies/a/feeds';
const additives = 'companies/a/additives';
const inventory = [feeds, additives, 'companies/b/feeds', 'companies/b/additives'];
const sizes = new Map([
  [feeds, 3],
  [additives, 1],
  [inventory[2], 0],
  [inventory[3], 0],
]);
const rejected = code => async () => {
  throw Error(code);
};
const stalled = () => new Promise(() => {});

async function read(method, { offline, pending, failCount, denyDocs, unsupported, fixtures } = {}) {
  const reads = [],
    counts = [],
    deadlines = [];
  let writeChecks = 0;
  const firestore = {
    collection: (_, ...parts) => parts.join('/'),
    collectionGroup: (_, name) => name,
    waitForPendingWrites: async () => {
      writeChecks++;
      if (pending) return pending();
    },
    getCountFromServer: unsupported
      ? undefined
      : async path => {
          counts.push(path);
          if (failCount && path === feeds) return failCount();
          return { data: () => ({ count: sizes.get(path) }) };
        },
    getDocs: async path => {
      if (sizes.has(path)) {
        reads.push(path);
        if (denyDocs && path === feeds) throw Error('permission-denied');
        // A local addition and deletion differ from the server totals.
        return { size: path === feeds ? 4 : path === additives ? 0 : sizes.get(path) };
      }
      if (fixtures?.[path]) {
        const docs = Object.entries(fixtures[path]).map(([id, data]) => ({ id, data: () => data }));
        return { docs, size: docs.length, forEach: fn => docs.forEach(fn) };
      }
      const ids = path === 'companies' ? ['b', 'a'] : path.endsWith('/physicalPonds') ? ['pond'] : [];
      const docs = ids.map(id => ({ id, data: () => ({ companyName: id, pondName: id }) }));
      return { docs, size: docs.length, forEach: fn => docs.forEach(fn), metadata: { fromCache: !!offline } };
    },
  };
  const adapter = loadModule(
    'web/src/lib/admin/firestoreAdminAdapter.ts',
    {
      '@/lib/admin/companyCounts': companyCounts,
      '@/lib/firebase': {},
      'firebase/firestore': firestore,
    },
    {
      // Advance deadlines only after resolved Firestore promises have settled.
      setTimeout: (fn, ms) => {
        deadlines.push(ms);
        return setImmediate(fn);
      },
      clearTimeout: clearImmediate,
    },
  );
  const result = await adapter[method]();
  if (fixtures) return result.companies ?? result;
  const rows = Array.from(result.companies ?? result, farm => [farm.id, farm.feedItemCount, farm.additiveItemCount]);
  if (result.triage)
    assert.deepEqual(
      Array.from(result.triage, issue => issue.id),
      ['company-setup-b'],
    );
  return { rows, reads: reads.sort(), counts: counts.sort(), writeChecks, deadlines };
}

for (const method of ['getFirestoreDetailedFarms', 'getFirestoreOverviewMetrics']) {
  test(method + ' respects explicit owners, first linked owners and unique team order', async () => {
    const fixtures = {
      companies: {
        a: { ownerId: 'explicit', teamMembers: ['listed', 'explicit', '', null, 42, 'listed', 'missing'] },
        b: { teamMembers: ['later', 'first'] },
      },
      users: {
        staff: { companyId: 'b' },
        other: { companyId: 'a', role: 'owner' },
        first: { companyId: 'b', role: ' co-owner ', email: 'first@example.com' },
        later: { companyId: 'b', role: 'owner' },
        listed: { companyId: 'a' },
        explicit: { email: 'explicit@example.com' },
        unrelated: { companyId: 'c', role: 'owner' },
      },
    };
    const farms = await read(method, { fixtures });
    const a = farms.find(farm => farm.id === 'a');
    const b = farms.find(farm => farm.id === 'b');
    assert.deepEqual([a.ownerId, a.ownerEmail, a.teamMembersCount], ['explicit', 'explicit@example.com', 4]);
    assert.deepEqual([b.ownerId, b.ownerEmail, b.teamMembersCount], ['first', 'first@example.com', 3]);
    if (method === 'getFirestoreDetailedFarms') {
      assert.deepEqual(Array.from(a.team, member => member.id), ['explicit', 'listed', 'missing', 'other']);
      assert.deepEqual(Array.from(b.team, member => member.id), ['first', 'later', 'staff']);
    }
  });

  test(method + ' keeps missing owners and deduplicates listed users separately for each farm', async () => {
    const fixtures = {
      companies: {
        a: { ownerId: 'deleted', ownerEmail: 'saved@example.com', teamMembers: ['shared', 'deleted', 'shared'] },
        b: { ownerId: '', teamMembers: ['shared'] },
      },
      users: {
        linked: { companyId: 'a', role: 'owner', email: 'linked@example.com' },
        shared: { id: 'stale', companyId: 'b', role: 'staff' },
      },
    };
    const farms = await read(method, { fixtures });
    const a = farms.find(farm => farm.id === 'a');
    const b = farms.find(farm => farm.id === 'b');
    assert.deepEqual([a.ownerId, a.ownerEmail, a.teamMembersCount], ['deleted', 'saved@example.com', 3]);
    assert.deepEqual([b.ownerId, b.ownerEmail, b.teamMembersCount], [undefined, '', 1]);
    if (method === 'getFirestoreDetailedFarms') {
      assert.deepEqual(Array.from(a.team, member => member.id), ['deleted', 'shared', 'linked']);
      assert.equal(a.team[0].role, 'owner');
      assert.deepEqual(Array.from(b.team, member => member.id), ['shared']);
    }
  });

  test(method + ' uses server totals including zero without loading inventory', async () => {
    const result = await read(method);
    assert.deepEqual(result.rows, [
      ['a', 3, 1],
      ['b', 0, 0],
    ]);
    assert.deepEqual(result.counts, [...inventory].sort());
    assert.deepEqual(result.reads, []);
    assert.equal(result.writeChecks, 1);
  });

  test(method + ' uses the original reads offline, with unsettled writes or without counts', async () => {
    for (const options of [
      { offline: true },
      { pending: stalled },
      { pending: rejected('cancelled') },
      { unsupported: true },
    ]) {
      const result = await read(method, options);
      assert.deepEqual(result.rows, [
        ['a', 4, 0],
        ['b', 0, 0],
      ]);
      assert.deepEqual(result.reads, [...inventory].sort());
      assert.deepEqual(result.counts, []);
      if (options.offline) assert.equal(result.writeChecks, 0);
      if (options.pending === stalled) assert.ok(result.deadlines.length === 1 && result.deadlines[0] <= 500);
    }
  });

  test(method + ' retries only the denied, dropped or stalled count and retains zero on a failed read', async () => {
    for (const failCount of [rejected('permission-denied'), rejected('unavailable'), stalled]) {
      const result = await read(method, { failCount });
      assert.deepEqual(result.rows, [
        ['a', 4, 1],
        ['b', 0, 0],
      ]);
      assert.deepEqual(result.counts, [...inventory].sort());
      assert.deepEqual(result.reads, [feeds]);
      assert.ok(result.deadlines.every(ms => ms > 0 && ms <= 5000));
    }
    const denied = await read(method, { failCount: rejected('permission-denied'), denyDocs: true });
    assert.deepEqual(denied.rows, [
      ['a', 0, 1],
      ['b', 0, 0],
    ]);
    assert.deepEqual(denied.reads, [feeds]);
  });
}
