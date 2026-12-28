const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const test = require('node:test');
const { loadCallback } = require('../scripts/test-module.cjs');
const { createPondNameComparator } = require('./pondNameSort.ts');
const domain = require('./enterpriseCycles.ts');
const availabilityPath = require('node:path').join(__dirname, 'enterpriseCycleAvailability.ts');
const availability = fs.existsSync(availabilityPath) ? require('./enterpriseCycleAvailability.ts') : {};
const setup = require('./enterpriseCycleSetup.ts');
const dates = require('./farmDate.ts');

const oldCycle = { id: 'old', cycleName: 'Siklus 15', status: 'active', blockIds: ['C'] };
const block = { id: 'C', name: 'Block C' };
const physicalPonds = Array.from({ length: 8 }, (_, i) => ({
  id: `c${i + 1}`, pondName: `C${i + 1}`, pondArea: 1000, blockId: 'C',
  status: i < 4 ? 'active' : 'idle', activePondId: i < 4 ? `run-c${i + 1}` : null,
}));
const ponds = physicalPonds.map((pond, i) => ({
  id: `run-${pond.id}`, pondName: pond.pondName, physicalPondId: pond.id,
  cycleId: 'old', blockId: 'C', cycleStatus: i < 4 ? 'active' : 'ended',
}));

// Execute the real event handlers with local data; no browser or live writes.
function callback(file, name, bindings) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let fn;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === name) {
      fn = ts.isCallExpression(node.initializer) ? node.initializer.arguments[0] : node.initializer;
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(fn, name);
  const js = ts.transpileModule(`(${fn.getText(source)})`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  return vm.runInNewContext(js, { console: { ...console, error() {} }, Date, Map, Set, createPondNameComparator, ...bindings });
}

for (const file of ['app/components/enterprise/EnterpriseCycleDashboard.tsx', 'web/src/components/EnterpriseCycleDashboard.tsx']) {
  test(`${file}: inactive C5-C8 opens a new cycle instead of continuing Siklus 15`, () => {
    const values = {};
    const bindings = { ...domain, ...availability, ...setup, ...dates, physicalPonds, ponds, sortedBlocks: [block], openCycles: [oldCycle], cycles: [oldCycle], timeZone: 'UTC', canStartCycles: true,
      activePhysicalPondIds: new Set(physicalPonds.slice(0, 4).map((pond) => pond.id)), activePondNames: new Set(['c1', 'c2', 'c3', 'c4']),
      copy: { defaultCycleName: 'Cycle {{number}}' }, openCycleForm() { assert.fail('Expected a block'); },
    };
    for (const name of ['EditingCycle', 'StockingCycle', 'CycleFormOpen', 'CycleName', 'PlannedStartDate', 'CycleStartMode', 'SelectedBlockIds', 'PondSetupValues', 'ExpandedSetupPondId', 'CycleFormStep']) {
      bindings[`set${name}`] = (value) => { values[name] = value; };
    }
    bindings.cycleAvailability = callback(file, 'cycleAvailability', bindings)();
    bindings.openCycleByBlockId = callback(file, 'openCycleByBlockId', bindings);
    assert.equal(bindings.openCycleByBlockId.has('C'), false);
    callback(file, 'openCycleFormForBlock', bindings)('C');
    assert.equal(values.StockingCycle, null);
    assert.equal(values.CycleFormStep, 'details');
    assert.deepEqual(Object.keys(values.PondSetupValues), ['c5', 'c6', 'c7', 'c8']);
    assert.notEqual(values.CycleName, oldCycle.cycleName);

    const continuing = { ...oldCycle, id: 'planned', status: 'stocking', plannedPondIds: ['c5', 'c6', 'c7', 'c8'] };
    bindings.openCycles = [oldCycle, continuing];
    bindings.cycleAvailability = callback(file, 'cycleAvailability', bindings)();
    bindings.openCycleByBlockId = callback(file, 'openCycleByBlockId', bindings);
    callback(file, 'openCycleFormForBlock', bindings)('C');
    assert.equal(values.StockingCycle.id, continuing.id);
    assert.equal(values.CycleFormStep, 'ponds');
    assert.deepEqual(Object.keys(values.PondSetupValues), continuing.plannedPondIds);

    bindings.editingCycle = continuing;
    assert.equal(callback(file, 'cycleBlockOptions', bindings)()[0].id, 'C', 'Current block remains editable while another cycle is active');
    assert.equal(callback(file, 'lockedEditingBlockIds', bindings)().has('C'), true, 'Subgroup membership cannot move to another block');
  });
}

test('mobile persists a four-pond plan and leaves the old cycle untouched', async () => {
  const writes = [];
  const state = { cycles: [oldCycle], physicalPonds, ponds };
  const save = loadCallback('features/pond-management/usePondManagementEnterpriseActions.ts', 'handleSaveEnterpriseProductionCycle', {
    ...domain, ...availability, ...setup, ...dates, company: { id: 'farm', timeZone: 'UTC' }, usePondStore: { getState: () => state },
    addFarmCycle: async (data) => { writes.push({ type: 'cycle', data }); return { id: 'new', ...data }; },
    updateFarmCycle: async () => assert.fail('Must not update old cycle'),
    addPond: async (data) => { writes.push({ type: 'pond', data }); return true; },
  });
  const input = { cycleName: 'Siklus 16', block, plannedStartDate: '2026-10-01', cycleStartMode: 'new',
    ponds: physicalPonds.slice(4).map((pond) => ({ pond, stockingDate: '2026-10-01', density: 100, supplier: 'Supplier' })),
  };
  await save(input);
  assert.deepEqual(Array.from(writes[0].data.plannedPondIds), ['c5', 'c6', 'c7', 'c8']);
  assert.equal(writes.filter((write) => write.type === 'pond' && write.data.cycleId === 'new').length, 4);
  assert.equal(oldCycle.cycleName, 'Siklus 15');
  writes.length = 0;
  await assert.rejects(save({ ...input, ponds: [{ ...input.ponds[0], pond: physicalPonds[0] }] }), /no longer available/);
  assert.equal(writes.length, 0);
});

test('stocking keeps duplicate physical rows in order and respects legacy run links', () => {
  const cycle = { ...oldCycle, plannedPondIds: ['prev', 'dup', 'dup', 'name', 'pointer', 'active'] };
  const rows = [
    { id: 'dup', blockId: 'C', pondName: 'First' },
    { id: 'name', blockId: 'C', pondName: 'Second' },
    { id: 'prev', blockId: 'C' },
    { id: 'pointer', blockId: 'C', activePondId: 'missing' },
    { id: 'active', blockId: 'C', status: 'active' },
    { id: 'dup', blockId: 'C', pondName: 'Third' },
  ];
  const runs = [
    { id: '1', blockId: 'D', pondName: 'First' },
    { id: '2', blockId: 'C', pondName: ' SECOND ' },
    { id: '3', cycleId: cycle.id, cycleStatus: 'ended', previousCyclePondId: 'prev' },
    { id: '4', cycleId: 'other', cycleStatus: 'ended', physicalPondId: 'dup' },
  ];
  assert.deepEqual(availability.getUnstartedPondsForStocking(cycle, rows, runs), [rows[0], rows[5]]);
});

test('mobile rechecks newly synced runs after a dropped cycle update', async () => {
  const plan = { ...oldCycle, id: 'plan', plannedPondIds: ['c5'] };
  const state = { cycles: [plan], physicalPonds, ponds };
  let attempts = 0;
  const save = loadCallback('features/pond-management/usePondManagementEnterpriseActions.ts', 'handleSaveEnterpriseProductionCycle', {
    ...domain, ...availability, ...setup, usePondStore: { getState: () => state },
    updateFarmCycle: async () => { attempts += 1; throw new Error('offline'); },
    addPond: async () => assert.fail('No pond write after a failed update'),
  });
  const input = { cycle: plan, block, ponds: [{ pond: physicalPonds[4], stockingDate: '2026-10-01' }] };
  await assert.rejects(save(input), /offline/);
  state.ponds = [...ponds, { id: 'synced', cycleId: 'other', previousCyclePondId: 'c5', cycleStatus: 'active' }];
  await assert.rejects(save(input), /no longer available/);
  assert.equal(attempts, 1);
});

test('mobile rechecks reservations on every save and only continues an open plan', async () => {
  const plan = { ...oldCycle, id: 'plan', status: 'planning', plannedPondIds: ['c5'] };
  const state = { cycles: [], physicalPonds, ponds };
  const writes = [];
  const save = loadCallback('features/pond-management/usePondManagementEnterpriseActions.ts', 'handleSaveEnterpriseProductionCycle', {
    ...domain, ...availability, ...setup, ...dates, company: { timeZone: 'UTC' }, usePondStore: { getState: () => state },
    addFarmCycle: async () => assert.fail('Unexpected new cycle'),
    updateFarmCycle: async (id) => writes.push(id),
    addPond: async (data) => { writes.push(data.physicalPondId); return true; },
  });
  const input = { block, cycleStartMode: 'new', ponds: [{ pond: physicalPonds[4], stockingDate: '2026-10-01', density: 100 }] };
  state.cycles = [plan];
  await assert.rejects(save(input), /no longer available/);
  await save({ ...input, cycle: plan });
  assert.deepEqual(writes, ['plan', 'c5']);
  writes.length = 0;
  state.cycles = [{ ...plan, plannedPondIds: ['c6'] }];
  await assert.rejects(save({ ...input, cycle: plan }), /no longer available/);
  state.cycles = [plan];
  state.ponds = [...ponds, { id: 'finished', physicalPondId: 'c5', cycleId: plan.id, cycleStatus: 'ended' }];
  await assert.rejects(save({ ...input, cycle: plan }), /no longer available/);
  for (const status of ['closing', 'closed']) {
    state.cycles = [{ ...plan, status }];
    await assert.rejects(save({ ...input, cycle: plan }), /no longer open/);
  }
  state.cycles = [];
  await assert.rejects(save({ ...input, cycle: plan }), /no longer open/);
  state.ponds = [...ponds, { id: 'other', physicalPondId: 'c5', cycleStatus: 'active' }];
  const batch = { ...input, ponds: [{ ...input.ponds[0], pond: physicalPonds[5] }, ...input.ponds] };
  await assert.rejects(save(batch), /no longer available/);
  state.ponds = ponds;
  state.physicalPonds = physicalPonds.map((pond) => pond.id === 'c5' ? { ...pond, blockId: 'D' } : pond);
  await assert.rejects(save(batch), /no longer available/);
  await assert.rejects(save({ ...input, ponds: [] }), /no longer available/);
  assert.deepEqual(writes, []);
});

test('new cycle reservations follow duplicate pond IDs across blocks just like the original lookup', () => {
  const duplicate = { ...physicalPonds[4], blockId: 'D' };
  const inventory = [...physicalPonds, duplicate];
  const cycles = [{ ...oldCycle, id: 'other-plan', blockIds: ['D'], plannedPondIds: ['c5', 'c5'] }];
  const expected = domain.getEnterpriseCycleAvailablePonds(block.id, inventory, cycles, ponds);
  assert.deepEqual(expected.map((pond) => pond.id), ['c6', 'c7', 'c8']);
  const index = availability.buildEnterpriseCycleAvailability([block], cycles, inventory, ponds);
  assert.deepEqual(index.getAvailablePondsForBlock(block.id), expected);
});

test('mobile new cycle validation reads run history linearly before saving', async () => {
  const idle = Array.from({ length: 100 }, (_, i) => ({ id: 'p' + i, blockId: 'b' + Math.floor(i / 25), status: 'idle' }));
  const history = Array.from({ length: 5 }, (_, i) => idle.map((pond) => ({
    id: i + pond.id, physicalPondId: pond.id, cycleId: 'old' + i, cycleStatus: 'ended',
  }))).flat();
  const reads = { count: 0 };
  const state = { physicalPonds: idle, ponds: countArrayReads(history, reads), cycles: [
    { id: 'plan', status: 'planning', blockIds: ['b1', 'b3'] },
  ] };
  const save = loadCallback('features/pond-management/usePondManagementEnterpriseActions.ts', 'handleSaveEnterpriseProductionCycle', {
    ...domain, ...availability, ...setup, ...dates, company: { timeZone: 'UTC' }, usePondStore: { getState: () => state },
    addFarmCycle: async (data) => ({ ...data, id: 'new' }),
    addPond: async () => true,
  });
  const input = { block: { id: 'b0' }, cycleStartMode: 'new', ponds: [{ pond: idle[0], stockingDate: '2026-10-01', density: 100 }] };
  await save(input);
  assert.ok(reads.count <= 2 * history.length, 'Avoid scanning all runs for each pond');
  state.cycles.push({ id: 'competing', status: 'planning', plannedPondIds: ['p0'] });
  await assert.rejects(save(input), /no longer available/);
});

test('web creates a separate four-pond cycle atomically and rejects a competing start', async () => {
  const documents = new Map(physicalPonds.map((pond) => [`companies/farm/physicalPonds/${pond.id}`, { ...pond }]));
  documents.set('companies/farm/cycles/old', { ...oldCycle });
  const writes = [], alerts = [];
  let counter = 0;
  const collection = (_db, ...parts) => ({ path: parts.join('/') });
  const doc = (parent, ...parts) => {
    const path = parts.length ? parts.join('/') : `${parent.path}/new-${++counter}`;
    return { path, id: path.split('/').at(-1) };
  };
  const save = callback('web/src/components/EnterpriseCycleDashboard.tsx', 'createCycle', {
    ...domain, ...setup, ...dates, db: {}, doc, collection, serverTimestamp: () => 'server-time',
    canManageCycles: true, canStartCycles: true, company: { id: 'farm' }, user: { uid: 'owner' },
    cycleName: 'Siklus 16', cycleStartMode: 'new', editingCycle: null, stockingCycle: null,
    selectedBlockIds: ['C'], sortedBlocks: [block], selectedSetupBlock: block, setupPonds: physicalPonds.slice(4),
    completedSetupCount: 4, plannedStartDate: '2026-10-01', todayDate: '2026-10-29',
    pondSetupValues: Object.fromEntries(physicalPonds.slice(4).map((pond) => [pond.id, { stockingDate: '2026-10-01', density: '100', supplier: 'Supplier' }])),
    copy: { cycleSaveFailed: 'failed' }, showAppAlert: (message) => alerts.push(message),
    setSaving() {}, setPondFilter() {}, resetCycleForm() {},
    runTransaction: async (_db, work) => {
      const pending = [];
      await work({
        get: async (ref) => { const data = documents.get(ref.path); return { exists: () => Boolean(data), data: () => data }; },
        set: (ref, data) => pending.push({ ref, data }),
        update: (ref, data) => pending.push({ ref, data: { ...documents.get(ref.path), ...data } }),
      });
      for (const write of pending) { documents.set(write.ref.path, write.data); writes.push(write); }
    },
  });
  await save({ preventDefault() {} });
  assert.equal(alerts.length, 0);
  const newCycles = writes.filter((write) => write.ref.path.includes('/cycles/'));
  assert.equal(newCycles.length, 1);
  assert.notEqual(newCycles[0].ref.id, 'old');
  assert.deepEqual(Array.from(newCycles[0].data.plannedPondIds), ['c5', 'c6', 'c7', 'c8']);
  assert.equal(writes.filter((write) => write.ref.path.includes('/ponds/')).length, 4);
  assert.equal(documents.get('companies/farm/physicalPonds/c1').activePondId, 'run-c1');
  assert.deepEqual(documents.get('companies/farm/cycles/old'), oldCycle);
  const count = writes.length;
  await save({ preventDefault() {} });
  assert.equal(writes.length, count, 'Server pointers reject a second start from stale form data');
  assert.equal(alerts.length, 1);
});

function countArrayReads(array, counter) {
  return new Proxy(array, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && /^\d+$/.test(prop)) counter.count += 1;
      return Reflect.get(target, prop, receiver);
    },
  });
}

function evaluateDashboardAvailabilityMemos(file, bindings) {
  const source = fs.readFileSync(file, 'utf8');
  const startMarker = source.includes('  const cycleAvailability = useMemo(')
    ? '  const cycleAvailability = useMemo('
    : '  const cycleBlockOptions = useMemo(';
  const endMarker = '  const inactiveBlockRows = useMemo(';
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker);
  assert.ok(start >= 0 && end > start, `Could not locate availability memos in ${file}`);
  const js = ts.transpileModule(
    `${source.slice(start, end)}\n({ cycleBlockOptions, openCycleByBlockId });`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022 } },
  ).outputText;
  return vm.runInNewContext(js, {
    console: { ...console, error() {} },
    Date,
    Map,
    Set,
    useMemo: (fn) => fn(),
    ...domain,
    ...availability,
    ...bindings,
  });
}

for (const file of ['app/components/enterprise/EnterpriseCycleDashboard.tsx', 'web/src/components/EnterpriseCycleDashboard.tsx']) {
  test(`${file}: availability memos scale linearly without quadratic per-block rescanning`, () => {
    const blockCount = 24;
    const pondsPerBlock = 10;
    const sortedBlocks = [];
    const rawPhysicalPonds = [];
    const rawOpenCycles = [];
    const rawPonds = [];
    for (let b = 0; b < blockCount; b += 1) {
      const blockId = `b${b}`;
      const cycleId = `c${b}`;
      const plannedPondIds = [];
      sortedBlocks.push({ id: blockId, name: `Block ${b}` });
      for (let p = 0; p < pondsPerBlock; p += 1) {
        const pondId = `p${b}-${p}`;
        const pondName = `Pond ${b}-${p}`;
        const activePondId = p < 5 ? `r-${pondId}` : null;
        plannedPondIds.push(pondId);
        rawPhysicalPonds.push({ id: pondId, pondName, blockId, status: activePondId ? 'active' : 'idle', activePondId });
        if (activePondId) {
          rawPonds.push({ id: activePondId, physicalPondId: pondId, pondName, blockId, cycleId, cycleStatus: 'active' });
        }
        rawPonds.push({ id: `old-${pondId}`, physicalPondId: pondId, pondName, blockId, cycleId: `old-${cycleId}`, cycleStatus: 'ended' });
      }
      rawOpenCycles.push({ id: cycleId, cycleName: cycleId, status: 'stocking', blockIds: [blockId], plannedPondIds });
    }

    const cycleReads = { count: 0 };
    const physicalReads = { count: 0 };
    const pondReads = { count: 0 };
    const result = evaluateDashboardAvailabilityMemos(file, {
      sortedBlocks,
      physicalPonds: countArrayReads(rawPhysicalPonds, physicalReads),
      openCycles: countArrayReads(rawOpenCycles, cycleReads),
      ponds: countArrayReads(rawPonds, pondReads),
      editingCycle: null,
    });

    assert.equal(result.cycleBlockOptions.length, 0);
    assert.equal(result.openCycleByBlockId.size, blockCount);
    assert.ok(
      cycleReads.count <= rawOpenCycles.length * 2,
      `Expected linear openCycles reads <= ${rawOpenCycles.length * 2}, got ${cycleReads.count}`,
    );
    assert.ok(
      physicalReads.count <= rawPhysicalPonds.length * 2,
      `Expected linear physicalPonds reads <= ${rawPhysicalPonds.length * 2}, got ${physicalReads.count}`,
    );
    assert.ok(
      pondReads.count <= rawPonds.length * 2,
      `Expected linear ponds reads <= ${rawPonds.length * 2}, got ${pondReads.count}`,
    );

    // Reusing cycleAvailability for setupPonds and openCycleFormForBlock should not rescan source arrays.
    const beforeSetup = {
      cycles: cycleReads.count,
      physical: physicalReads.count,
      ponds: pondReads.count,
    };
    const activePhysicalPondIds = new Set(rawPonds.filter((r) => r.cycleStatus !== 'ended').map((r) => r.physicalPondId));
    const activePondNames = new Set(rawPonds.filter((r) => r.cycleStatus !== 'ended').map((r) => r.pondName.trim().toLowerCase()));
    const setupBindings = {
      ...domain,
      ...availability,
      ...setup,
      ...dates,
      sortedBlocks,
      physicalPonds: countArrayReads(rawPhysicalPonds, physicalReads),
      openCycles: countArrayReads(rawOpenCycles, cycleReads),
      ponds: countArrayReads(rawPonds, pondReads),
      cycles: rawOpenCycles,
      timeZone: 'UTC',
      canStartCycles: true,
      activePhysicalPondIds,
      activePondNames,
      copy: { defaultCycleName: 'Cycle {{number}}' },
      openCycleForm() {},
      cycleAvailability: availability.buildEnterpriseCycleAvailability(
        sortedBlocks,
        rawOpenCycles,
        rawPhysicalPonds,
        rawPonds,
      ),
      selectedSetupBlock: sortedBlocks[0],
      stockingCycle: rawOpenCycles[0],
    };
    setupBindings.openCycleByBlockId = setupBindings.cycleAvailability.openCycleByBlockId;
    for (const name of ['EditingCycle', 'StockingCycle', 'CycleFormOpen', 'CycleName', 'PlannedStartDate', 'CycleStartMode', 'SelectedBlockIds', 'PondSetupValues', 'ExpandedSetupPondId', 'CycleFormStep']) {
      setupBindings[`set${name}`] = () => {};
    }
    const setupResult = callback(file, 'setupPonds', setupBindings)();
    assert.equal(setupResult.length, 5);
    callback(file, 'openCycleFormForBlock', setupBindings)(sortedBlocks[0].id);
    assert.equal(cycleReads.count, beforeSetup.cycles, 'setupPonds/openCycleFormForBlock must not rescan openCycles');
    assert.equal(physicalReads.count, beforeSetup.physical, 'setupPonds/openCycleFormForBlock must not rescan physicalPonds');
    assert.equal(pondReads.count, beforeSetup.ponds, 'setupPonds/openCycleFormForBlock must not rescan ponds');
  });
}

function referenceAvailability(sortedBlocks, openCycles, physicalPonds, ponds, editingCycle = null) {
  const available = domain.getEnterpriseCycleAvailableBlocks(sortedBlocks, openCycles, ponds, physicalPonds);
  const currentBlockIds = editingCycle ? domain.getEnterpriseCycleBlockIds(editingCycle, ponds) : [];
  const cycleBlockOptions = sortedBlocks.filter((b) => currentBlockIds.includes(b.id) || available.some((item) => item.id === b.id));
  const openCycleByBlockId = new Map();
  sortedBlocks.forEach((b) => {
    if (domain.getEnterpriseCycleAvailablePonds(b.id, physicalPonds, openCycles, ponds).length > 0) return;
    const cycle = domain.getEnterpriseBlockStockingCycle(b.id, openCycles, physicalPonds, ponds);
    if (cycle) openCycleByBlockId.set(b.id, cycle);
  });
  return { available, cycleBlockOptions, openCycleByBlockId };
}

test('buildEnterpriseCycleAvailability matches enterpriseCycles reference 100% across edge cases', () => {
  const sortedBlocks = [
    { id: 'B1', name: 'Block 1' },
    { id: 'B2', name: 'Block 2' },
    { id: 'B3', name: 'Block 3' },
    { id: 'B4', name: 'Block 4' },
    { id: 'B5', name: 'Block 5' },
    { id: 'B6', name: 'Block 6' },
    { id: 'B7', name: 'Block 7' },
    { id: 'B8', name: 'Block 8' },
  ];

  // Deliberately unsorted / partial / overlapping / legacy / reconnecting data.
  const testPhysicalPonds = [
    // B1: explicit subgroup plannedPondIds listed in reverse order + duplicate + missing pond id
    { id: 'p1-a', pondName: 'P1-1', blockId: 'B1', status: 'idle', activePondId: null },
    { id: 'p1-b', pondName: 'P1-2', blockId: 'B1', status: 'idle', activePondId: null },
    { id: 'p1-c', pondName: 'P1-3', blockId: 'B1', status: 'active', activePondId: 'run-p1-c' },
    // B2: overlapping open cycles (ambiguous stocking cycle, ponds still reserved)
    { id: 'p2-a', pondName: 'P2-1', blockId: 'B2', status: 'idle', activePondId: null },
    { id: 'p2-b', pondName: 'P2-2', blockId: 'B2', status: 'idle', activePondId: null },
    // B3: legacy single blockId cycle with one ended run (reusable!) and one unstarted pond (reserved)
    { id: 'p3-a', pondName: 'P3-1', blockId: 'B3', status: 'idle', activePondId: null },
    { id: 'p3-b', pondName: 'P3-2', blockId: 'B3', status: 'idle', activePondId: null },
    // B4: legacy cycle with neither blockIds nor blockId (inferred only from ponds run)
    { id: 'p4-a', pondName: 'P4-1', blockId: 'B4', status: 'active', activePondId: 'run-p4-a' },
    { id: 'p4-b', pondName: 'P4-2', blockId: 'B4', status: 'idle', activePondId: null },
    // B5: active run linked only via whitespace/case-insensitive pondName + blockId, plus idle unreserved pond
    { id: 'p5-a', pondName: 'Pond 5A', blockId: 'B5', status: 'idle', activePondId: null },
    { id: 'p5-b', pondName: 'Pond 5B', blockId: 'B5', status: 'idle', activePondId: null },
    // B6: cycle with explicit empty plannedPondIds: [] and a closed cycle mixed into openCycles
    { id: 'p6-a', pondName: 'P6-1', blockId: 'B6', status: 'idle', activePondId: null },
    // B7: multi-block legacy cycle whose blockIds are reversed relative to physicalPonds order
    { id: 'p7-a', pondName: 'P7-1', blockId: 'B7', status: 'idle', activePondId: null },
    { id: 'p8-a', pondName: 'P8-1', blockId: 'B8', status: 'idle', activePondId: null },
    // Unassigned / missing blockId pond referenced by a plan without blockIds
    { id: 'p-orphan', pondName: 'Orphan', blockId: null, status: 'idle', activePondId: null },
  ];

  const testPonds = [
    { id: 'run-p1-c', physicalPondId: 'p1-c', pondName: 'P1-3', blockId: 'B1', cycleId: 'c1', cycleStatus: 'active' },
    // Ended run in c3 makes p3-a reusable even though c3 is open for B3
    { id: 'run-p3-a-ended', previousCyclePondId: 'p3-a', pondName: 'P3-1', blockId: 'B3', cycleId: 'c3', cycleStatus: 'ended' },
    // Active run infers block B4 for c4
    { id: 'run-p4-a', physicalPondId: 'p4-a', pondName: 'P4-1', blockId: 'B4', cycleId: 'c4', cycleStatus: 'active' },
    // Name+block match only (missing physicalPondId/previousCyclePondId)
    { id: 'run-p5-a', pondName: '  pond 5a ', blockId: 'B5', cycleId: 'c5-external', cycleStatus: 'active' },
    // Ended run for a closed editing cycle on B2
    { id: 'run-edit-closed', physicalPondId: 'p2-a', pondName: 'P2-1', blockId: 'B2', cycleId: 'c-closed-edit', cycleStatus: 'ended' },
  ];

  const testOpenCycles = [
    { id: 'c1', cycleName: 'C1', status: 'stocking', blockIds: ['B1'], plannedPondIds: ['p1-b', 'p1-a', 'p1-b', 'p1-missing'] },
    { id: 'c2-a', cycleName: 'C2A', status: 'stocking', blockIds: ['B2'], plannedPondIds: ['p2-a', 'p2-b'] },
    { id: 'c2-b', cycleName: 'C2B', status: 'planning', blockIds: ['B2'], plannedPondIds: ['p2-b'] },
    { id: 'c3', cycleName: 'C3', status: 'active', blockId: 'B3' },
    { id: 'c4', cycleName: 'C4', status: 'planning' },
    { id: 'c6-empty', cycleName: 'C6Empty', status: 'stocking', blockIds: ['B6'], plannedPondIds: [] },
    { id: 'c6-closed', cycleName: 'C6Closed', status: 'closed', blockIds: ['B6'], plannedPondIds: ['p6-a'] },
    { id: 'c7-multi', cycleName: 'C7Multi', status: 'stocking', blockIds: ['B8', 'B7'] },
    { id: 'c-orphan', cycleName: 'Orphan', status: 'planning', plannedPondIds: ['p-orphan'] },
  ];

  const closedEditingCycle = { id: 'c-closed-edit', cycleName: 'Closed Edit', status: 'closed' };
  const multiEditingCycle = { id: 'c-multi-edit', cycleName: 'Multi Edit', status: 'active', blockIds: ['B2', 'B4'] };
  const legacyEditingCycle = { id: 'c-legacy-edit', cycleName: 'Legacy Edit', status: 'active', blockId: 'B7' };
  const emptyBlockIdsEditingCycle = { id: 'c-empty-ids', cycleName: 'Empty Ids', status: 'active', blockIds: [''] };

  const computed = availability.buildEnterpriseCycleAvailability(sortedBlocks, testOpenCycles, testPhysicalPonds, testPonds);

  for (const editingCycle of [null, testOpenCycles[0], closedEditingCycle, multiEditingCycle, legacyEditingCycle, emptyBlockIdsEditingCycle]) {
    const ref = referenceAvailability(sortedBlocks, testOpenCycles, testPhysicalPonds, testPonds, editingCycle);
    assert.deepEqual(
      computed.getBlockOptions(editingCycle).map((b) => b.id),
      ref.cycleBlockOptions.map((b) => b.id),
      `getBlockOptions mismatch for editingCycle=${editingCycle?.id ?? 'null'}`,
    );
    assert.deepEqual(
      [...computed.openCycleByBlockId.entries()].map(([k, v]) => [k, v.id]),
      [...ref.openCycleByBlockId.entries()].map(([k, v]) => [k, v.id]),
      'openCycleByBlockId mismatch',
    );
  }

  // Verify specific edge-case semantics explicitly
  assert.equal(computed.openCycleByBlockId.get('B1')?.id, 'c1');
  assert.equal(computed.openCycleByBlockId.has('B2'), false, 'Overlapping open cycles must not pick an arbitrary cycle');
  assert.equal(computed.openCycleByBlockId.has('B3'), false, 'Block with reusable ended pond starts a new cycle instead of continuing');
  assert.equal(computed.openCycleByBlockId.get('B4')?.id, 'c4', 'Legacy cycle inferred from ponds continues cleanly');
  assert.equal(computed.openCycleByBlockId.has('B5'), false);
  assert.equal(computed.openCycleByBlockId.has('B6'), false);
  assert.equal(computed.openCycleByBlockId.get('B7')?.id, 'c7-multi');
  assert.equal(computed.openCycleByBlockId.get('B8')?.id, 'c7-multi');

  // Verify per-block available ponds match reference 100% including order
  for (const b of [...sortedBlocks, { id: '' }, { id: 'nonexistent' }]) {
    const refPonds = domain.getEnterpriseCycleAvailablePonds(b.id, testPhysicalPonds, testOpenCycles, testPonds);
    assert.deepEqual(
      computed.getAvailablePondsForBlock(b.id).map((p) => p.id),
      refPonds.map((p) => p.id),
      `getAvailablePondsForBlock mismatch for block=${b.id}`,
    );
  }

  // Verify per-cycle unstarted ponds match reference 100% including order and closed/non-open cycle fallback
  for (const cycle of [...testOpenCycles, closedEditingCycle, { id: 'c-not-in-open', cycleName: 'Late', status: 'closed', blockIds: ['B6'], plannedPondIds: ['p6-a'] }]) {
    const refUnstarted = domain.getEnterpriseCycleUnstartedPonds(cycle, testPhysicalPonds, testPonds);
    assert.deepEqual(availability.getUnstartedPondsForStocking(cycle, testPhysicalPonds, testPonds), refUnstarted);
    assert.deepEqual(
      computed.getUnstartedPondsForCycle(cycle).map((p) => p.id),
      refUnstarted.map((p) => p.id),
      `getUnstartedPondsForCycle mismatch for cycle=${cycle.id}`,
    );
  }

  // Verify both mobile and web dashboard memos match reference 100%
  for (const file of ['app/components/enterprise/EnterpriseCycleDashboard.tsx', 'web/src/components/EnterpriseCycleDashboard.tsx']) {
    for (const editingCycle of [null, closedEditingCycle, multiEditingCycle]) {
      const ref = referenceAvailability(sortedBlocks, testOpenCycles, testPhysicalPonds, testPonds, editingCycle);
      const result = evaluateDashboardAvailabilityMemos(file, {
        sortedBlocks,
        physicalPonds: testPhysicalPonds,
        openCycles: testOpenCycles,
        ponds: testPonds,
        editingCycle,
      });
      assert.deepEqual(
        result.cycleBlockOptions.map((b) => b.id),
        ref.cycleBlockOptions.map((b) => b.id),
        `${file} cycleBlockOptions mismatch`,
      );
      assert.deepEqual(
        [...result.openCycleByBlockId.entries()].map(([k, v]) => [k, v.id]),
        [...ref.openCycleByBlockId.entries()].map(([k, v]) => [k, v.id]),
        `${file} openCycleByBlockId mismatch`,
      );
    }
  }
});

const { groupInactivePonds } = require('./enterprisePondRows.ts');
const { sortFarmBlocks } = require('./enterpriseBlocks.ts');

for (const file of ['app/components/enterprise/EnterpriseCycleDashboard.tsx', 'web/src/components/EnterpriseCycleDashboard.tsx']) {
  test(`${file}: inactive rows preserve filters, duplicate blocks, ties and fresh inputs`, () => {
    const sortedBlocks = [block, { id: 'empty' }, { ...block, name: 'Duplicate' }, { id: 'B' }];
    const records = ['Pond 10', 'Pond 02', 'Pond 2', 'Á', 'a', ' ACTIVE ', 'excluded'].map(
      (pondName, i) => ({ id: String(i), pondName, blockId: 'C' }),
    );
    records.push(
      { id: 'busy', pondName: 'Busy', blockId: 'C', status: 'active' },
      { id: 'linked', pondName: 'Linked', blockId: 'C', activePondId: 'run' },
      { id: 'missing', pondName: 'Missing' },
      { id: 'deleted', pondName: 'Deleted', blockId: 'deleted' },
      { id: 'b', pondName: 'B', blockId: 'B' },
    );
    const inputs = { sortedBlocks, physicalPonds: records, activePhysicalPondIds: new Set(['6']),
      activePondNames: new Set(['active']), groupInactivePonds };
    const check = () => {
      const rows = loadCallback(file, 'inactiveBlockRows', inputs)();
      const expected = inputs.sortedBlocks.map(block => ({
        block,
        inactivePonds: inputs.physicalPonds.filter(p => p.blockId === block.id && p.status !== 'active'
          && !p.activePondId && !inputs.activePhysicalPondIds.has(p.id)
          && !inputs.activePondNames.has(p.pondName.trim().toLowerCase()))
          .sort((a, b) => a.pondName.localeCompare(b.pondName, undefined, { numeric: true })),
      })).filter(row => !file.startsWith('web/') || row.inactivePonds.length);
      assert.deepEqual(rows, expected);
      const duplicates = rows.filter(row => row.block.id === 'C');
      assert.notEqual(duplicates[0].inactivePonds, duplicates[1].inactivePonds);
    };
    check();
    inputs.activePhysicalPondIds = new Set(['0']);
    inputs.activePondNames = new Set(['pond 2']);
    inputs.physicalPonds = records.map(p => p.id === '3' ? { ...p, blockId: 'B' } : p);
    inputs.sortedBlocks = sortedBlocks.toReversed();
    check();
  });
}

test('inactive rows scan once and share one collator, while blocks keep base sensitivity and fallback', t => {
  const blocks = Object.freeze(['Á 10', 'a 02', 'A 2', '池 3'].map((name, i) => ({ name, id: String(i) })));
  let reads = 0;
  const records = blocks.flatMap(block => ['p 10', 'p 2', 'P 02'].map(pondName => ({
    id: pondName, pondName, get blockId() { reads++; return block.id; },
  })));
  const expected = [...blocks].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  const Original = Intl.Collator;
  const collator = t.mock.method(Intl, 'Collator', function (...args) { return new Original(...args); });
  const group = () => groupInactivePonds(blocks, records, new Set(), new Set());
  const rows = group();
  assert.ok(reads <= records.length * 2);
  assert.equal(collator.mock.callCount(), 1);
  assert.deepEqual(sortFarmBlocks(blocks), expected);
  assert.equal(collator.mock.callCount(), 2);
  collator.mock.restore();
  t.mock.property(Intl, 'Collator', undefined);
  assert.deepEqual(sortFarmBlocks(blocks), expected);
  assert.deepEqual(group(), rows);
});
