const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function getStoreModule() {
  try {
    return require('./pondStore.ts');
  } catch {
    const cache = new Map();
    function load(file) {
      if (cache.has(file)) return cache.get(file).exports;
      const module = { exports: {} };
      cache.set(file, module);
      const code = fs.readFileSync(file, 'utf8');
      const compiled = ts.transpileModule(code, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
      }).outputText;
      new Function('module', 'exports', 'require', compiled)(module, module.exports, name => {
        if (name.startsWith('.')) {
          const target = path.resolve(path.dirname(file), name.endsWith('.ts') ? name : `${name}.ts`);
          return load(target);
        }
        return require(name);
      });
      return module.exports;
    }
    return load(path.resolve(__dirname, './pondStore.ts'));
  }
}

const { usePondStore, normalizeCycleTechnicianId } = getStoreModule();

function setupStoreWithSync(syncOverride) {
  const syncBatches = [];
  const syncCycles = [];
  const syncPonds = [];

  const initialPhysical = {
    id: 'physical-pond-1',
    pondName: 'Pond 1',
    pondArea: 1000,
    status: 'idle',
  };

  usePondStore.getState().clearData();
  usePondStore.setState({
    currentCompanyId: 'farm-1',
    farmCacheUserId: 'owner-1',
    ponds: [],
    physicalPonds: [initialPhysical],
    cycles: [],
    harvestRecords: [],
    firebaseSync: {
      syncLifecycleChanges: async (changes) => {
        const captured = changes.map((change) => ({
          ...change,
          data: { ...change.data },
        }));
        syncBatches.push(captured);
        for (const change of captured) {
          if (change.type === 'cycle') {
            syncCycles.push({ action: change.action, cycle: change.data });
          } else if (change.type === 'pond') {
            syncPonds.push({ action: change.action, pond: change.data });
          }
        }
        return syncOverride ? syncOverride(captured) : { success: true, status: 'pending' };
      },
    },
  });

  return {
    syncBatches,
    syncCycles,
    syncPonds,
    initialPhysical,
  };
}

const samplePond = {
  id: 'pond-cycle-1',
  pondName: 'Pond 1',
  pondArea: 1000,
  density: 30,
  initialPopulation: 30000,
  docStart: '2026-10-10',
  supplier: 'Hatchery A',
  initialWeight: 0.5,
  samplings: [],
};

test('normalizeCycleTechnicianId handles assigned, blank, omitted, and cleared values', () => {
  assert.equal(normalizeCycleTechnicianId('tech-1'), 'tech-1');
  assert.equal(normalizeCycleTechnicianId('  tech-trimmed  '), 'tech-trimmed');
  assert.equal(normalizeCycleTechnicianId(''), null);
  assert.equal(normalizeCycleTechnicianId('   '), null);
  assert.equal(normalizeCycleTechnicianId(null), null);
  assert.equal(normalizeCycleTechnicianId(undefined), undefined);
  assert.equal(normalizeCycleTechnicianId(), undefined);
});

test('addPond: assigned technician creates implicit cycle with normalized assignment and captured sync payload', async () => {
  const { syncBatches, syncCycles, syncPonds } = setupStoreWithSync();

  const success = await usePondStore.getState().addPond(samplePond, { assignedTechnicianId: 'tech-alpha' });
  assert.equal(success, true);

  const cycles = usePondStore.getState().cycles;
  assert.equal(cycles.length, 1);
  assert.equal(cycles[0].assignedTechnicianId, 'tech-alpha');

  assert.equal(syncBatches.length, 1);
  assert.deepEqual(syncBatches[0].map((change) => change.type), ['cycle', 'physicalPond', 'pond']);
  assert.equal(syncCycles.length, 1);
  assert.equal(syncCycles[0].action, 'create');
  assert.equal(syncCycles[0].cycle.assignedTechnicianId, 'tech-alpha');

  const storedPond = usePondStore.getState().ponds[0];
  assert.equal('assignedTechnicianId' in storedPond, false);
  assert.equal(storedPond.assignedTechnicianId, undefined);
  assert.equal(syncPonds.length, 1);
  assert.equal('assignedTechnicianId' in syncPonds[0].pond, false);
});

test('addPond: assigned technician with whitespace trims cleanly', async () => {
  const { syncCycles } = setupStoreWithSync();

  const success = await usePondStore.getState().addPond(samplePond, { assignedTechnicianId: '  tech-spaced  ' });
  assert.equal(success, true);

  const cycle = usePondStore.getState().cycles[0];
  assert.equal(cycle.assignedTechnicianId, 'tech-spaced');
  assert.equal(syncCycles[0].cycle.assignedTechnicianId, 'tech-spaced');
});

test('addPond: blank technician normalizes to null on implicit cycle', async () => {
  const { syncCycles } = setupStoreWithSync();

  const success = await usePondStore.getState().addPond(samplePond, { assignedTechnicianId: '   ' });
  assert.equal(success, true);

  const cycle = usePondStore.getState().cycles[0];
  assert.equal(cycle.assignedTechnicianId, null);
  assert.equal(syncCycles.length, 1);
  assert.equal(syncCycles[0].cycle.assignedTechnicianId, null);

  const storedPond = usePondStore.getState().ponds[0];
  assert.equal('assignedTechnicianId' in storedPond, false);
});

test('addPond: omitted technician leaves assignedTechnicianId unassigned on implicit cycle', async () => {
  const { syncCycles } = setupStoreWithSync();

  const success = await usePondStore.getState().addPond(samplePond);
  assert.equal(success, true);

  const cycle = usePondStore.getState().cycles[0];
  assert.equal(cycle.assignedTechnicianId, undefined);
  assert.equal(syncCycles.length, 1);
  assert.equal(syncCycles[0].cycle.assignedTechnicianId, undefined);

  const storedPond = usePondStore.getState().ponds[0];
  assert.equal('assignedTechnicianId' in storedPond, false);
});

test('addPond: cleared technician (null) sets assignedTechnicianId to null on implicit cycle', async () => {
  const { syncCycles } = setupStoreWithSync();

  const success = await usePondStore.getState().addPond(samplePond, { assignedTechnicianId: null });
  assert.equal(success, true);

  const cycle = usePondStore.getState().cycles[0];
  assert.equal(cycle.assignedTechnicianId, null);
  assert.equal(syncCycles.length, 1);
  assert.equal(syncCycles[0].cycle.assignedTechnicianId, null);

  const storedPond = usePondStore.getState().ponds[0];
  assert.equal('assignedTechnicianId' in storedPond, false);
});

test('addPond: a supplied cycle can set, clear or inherit the technician without changing the input', async () => {
  for (const [assignment, expected] of [
    [{ assignedTechnicianId: ' tech-cycle ' }, 'tech-cycle'],
    [{ assignedTechnicianId: null }, null],
    [{}, 'tech-fallback'],
  ]) {
    const { syncCycles } = setupStoreWithSync();
    const cycle = Object.freeze({ id: 'cycle-1', cycleName: 'Cycle 1', status: 'stocking', ...assignment });
    const success = await usePondStore.getState().addPond(samplePond, { cycle, assignedTechnicianId: ' tech-fallback ' });
    assert.equal(success, true);
    assert.equal(usePondStore.getState().cycles[0].assignedTechnicianId, expected);
    assert.equal(syncCycles[0].cycle.assignedTechnicianId, expected);
    assert.equal(usePondStore.getState().ponds[0].cycleId, cycle.id);
  }
});

test('addPond: a rejected save leaves the technician, cycle and pond unassigned', async () => {
  const { initialPhysical, syncCycles } = setupStoreWithSync(() => ({ success: false, status: 'rejected', error: 'Queue full' }));
  await assert.rejects(usePondStore.getState().addPond(samplePond, { assignedTechnicianId: 'tech-1' }), /Queue full/);
  assert.equal(syncCycles[0].cycle.assignedTechnicianId, 'tech-1');
  assert.deepEqual(usePondStore.getState().cycles, []);
  assert.deepEqual(usePondStore.getState().ponds, []);
  assert.deepEqual(usePondStore.getState().physicalPonds, [initialPhysical]);
});

test('addPond: never modifies existing cycle assignment and never emits cycle sync', async () => {
  const { syncBatches, syncCycles, syncPonds } = setupStoreWithSync();

  const existingCycle = {
    id: 'cycle-existing-1',
    cycleName: 'Cycle 1',
    status: 'active',
    assignedTechnicianId: 'tech-original-permanent',
  };
  usePondStore.setState({ cycles: [existingCycle] });

  const success = await usePondStore.getState().addPond(samplePond, { assignedTechnicianId: 'tech-should-not-override' });
  assert.equal(success, true);

  const cycles = usePondStore.getState().cycles;
  assert.equal(cycles.length, 1);
  assert.equal(cycles[0].id, 'cycle-existing-1');
  assert.equal(cycles[0].assignedTechnicianId, 'tech-original-permanent');

  // No cycle change emitted in durable lifecycle batch when attaching to existing cycle
  assert.equal(syncBatches.length, 1);
  assert.deepEqual(syncBatches[0].map((change) => change.type), ['physicalPond', 'pond']);
  assert.equal(syncCycles.length, 0);

  // Added pond links to existing cycle but has no technician on itself
  const storedPond = usePondStore.getState().ponds[0];
  assert.equal(storedPond.cycleId, 'cycle-existing-1');
  assert.equal('assignedTechnicianId' in storedPond, false);
  assert.equal(syncPonds.length, 1);
  assert.equal('assignedTechnicianId' in syncPonds[0].pond, false);
});

test('addPond: preserves existing cycle assignment when existing cycle has null technician', async () => {
  const { syncBatches, syncCycles } = setupStoreWithSync();

  const existingCycle = {
    id: 'cycle-existing-unassigned',
    cycleName: 'Unassigned Cycle',
    status: 'stocking',
    assignedTechnicianId: null,
  };
  usePondStore.setState({ cycles: [existingCycle] });

  const success = await usePondStore.getState().addPond(samplePond, { assignedTechnicianId: 'tech-override-attempt' });
  assert.equal(success, true);

  const cycles = usePondStore.getState().cycles;
  assert.equal(cycles.length, 1);
  assert.equal(cycles[0].assignedTechnicianId, null);
  assert.equal(syncBatches.length, 1);
  assert.deepEqual(syncBatches[0].map((change) => change.type), ['physicalPond', 'pond']);
  assert.equal(syncCycles.length, 0);
});


test('addFarmCycle: assigned technician normalizes and captures sync payload', async () => {
  const { syncBatches, syncCycles } = setupStoreWithSync();

  const cycle = await usePondStore.getState().addFarmCycle({
    cycleName: 'Cycle Production A',
    assignedTechnicianId: 'tech-farm-lead',
  });

  assert.equal(cycle.assignedTechnicianId, 'tech-farm-lead');
  assert.equal(syncBatches.length, 1);
  assert.deepEqual(syncBatches[0].map((change) => change.type), ['cycle']);
  assert.equal(syncCycles.length, 1);
  assert.equal(syncCycles[0].action, 'create');
  assert.equal(syncCycles[0].cycle.assignedTechnicianId, 'tech-farm-lead');
});

test('addFarmCycle: assigned technician with whitespace normalizes cleanly', async () => {
  const { syncCycles } = setupStoreWithSync();

  const cycle = await usePondStore.getState().addFarmCycle({
    cycleName: 'Cycle Production B',
    assignedTechnicianId: '   tech-farm-lead-spaced   ',
  });

  assert.equal(cycle.assignedTechnicianId, 'tech-farm-lead-spaced');
  assert.equal(syncCycles[0].cycle.assignedTechnicianId, 'tech-farm-lead-spaced');
});

test('addFarmCycle: blank technician normalizes to null and captures sync payload', async () => {
  const { syncCycles } = setupStoreWithSync();

  const cycle = await usePondStore.getState().addFarmCycle({
    cycleName: 'Cycle Production C',
    assignedTechnicianId: '   ',
  });

  assert.equal(cycle.assignedTechnicianId, null);
  assert.equal(syncCycles.length, 1);
  assert.equal(syncCycles[0].cycle.assignedTechnicianId, null);
});

test('addFarmCycle: omitted technician leaves assignedTechnicianId undefined', async () => {
  const { syncCycles } = setupStoreWithSync();

  const cycle = await usePondStore.getState().addFarmCycle({
    cycleName: 'Cycle Production D',
  });

  assert.equal(cycle.assignedTechnicianId, undefined);
  assert.equal(syncCycles.length, 1);
  assert.equal(syncCycles[0].cycle.assignedTechnicianId, undefined);
});

test('addFarmCycle: cleared technician (null) captures null sync payload', async () => {
  const { syncCycles } = setupStoreWithSync();

  const cycle = await usePondStore.getState().addFarmCycle({
    cycleName: 'Cycle Production E',
    assignedTechnicianId: null,
  });

  assert.equal(cycle.assignedTechnicianId, null);
  assert.equal(syncCycles.length, 1);
  assert.equal(syncCycles[0].cycle.assignedTechnicianId, null);
});
