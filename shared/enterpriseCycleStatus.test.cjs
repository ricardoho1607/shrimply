const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const ts = require('typescript');

const { getEnterprisePondStatus } = require('./enterpriseBlocks.ts');
const {
  buildActiveEnterprisePondStatusMap,
  getEnterprisePondDoc,
  resolveSelectedEnterprisePond,
  resolveSelectedEnterprisePondStatus,
} = require('./enterpriseCycleStatus.ts');
const { createActivePondStatusReader } = require('../app/components/enterprise/activePondStatus.ts');
const { groupEnterprisePonds } = require('./enterprisePondRows.ts');
const { getFarmDateKey } = require('./farmDate.ts');
const { getWebPondStatus } = require('../web/src/lib/webPondOverview.ts');

const ROOT = path.resolve(__dirname, '..');
const NOW = new Date('2026-12-25T05:00:00Z');
const TIME_ZONE = 'Asia/Jakarta';
const TODAY = getFarmDateKey(NOW, TIME_ZONE);

function makePond(id, overrides = {}) {
  return {
    id,
    pondName: `Pond ${id}`,
    blockId: 'block-a',
    cycleId: 'cycle-1',
    pondCycleId: id,
    pondArea: 2500,
    density: 40,
    initialPopulation: 100000,
    initialWeight: 0.01,
    docStart: '2026-10-01',
    cycleStatus: 'active',
    samplings: [
      {
        id: `${id}-s1`,
        date: TODAY,
        mbw: 12.5,
        doMorning: '5.5',
        phMorning: '7.9',
        salinity: 20,
        temperature: 29,
        feedData: { totalDailyFeed: '40', feedingResponse: 'normal', cycleId: 'cycle-1' },
      },
    ],
    mortalityRecords: [],
    ...overrides,
  };
}

function extractMemo(filePath, variableName) {
  const fullPath = path.join(ROOT, filePath);
  const sourceText = fs.readFileSync(fullPath, 'utf8');
  const sourceFile = ts.createSourceFile(fullPath, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let initializer = null;

  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(sourceFile) === variableName) {
      initializer = node.initializer;
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);

  assert.ok(initializer, `Expected ${variableName} in ${filePath}`);
  assert.ok(ts.isCallExpression(initializer), `Expected ${variableName} in ${filePath} to be a call expression`);
  const [factoryArg, depsArg] = initializer.arguments;
  const factoryText = factoryArg.getText(sourceFile);
  const depsText = depsArg ? depsArg.getText(sourceFile) : '';
  return { factoryText, depsText, sourceText };
}

function evalMemo(filePath, variableName, bindings) {
  const { factoryText } = extractMemo(filePath, variableName);
  const js = ts.transpileModule(`(${factoryText})`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return vm.runInNewContext(js, { Map, Set, Date, ...bindings })();
}

test('buildActiveEnterprisePondStatusMap skips ended ponds and preserves active pond statuses', () => {
  const active1 = makePond('a1');
  const legacyActive = makePond('a2', { cycleStatus: undefined, samplings: [{ date: TODAY, doMorning: '3.1', phMorning: '7.9' }] });
  const ended1 = makePond('e1', { cycleStatus: 'ended', finalHarvestDates: ['2026-12-10'] });
  const ended2 = makePond('e2', { cycleStatus: 'ended', finalHarvestDates: ['2026-12-12'] });

  const evaluatedIds = [];
  const statusByPond = buildActiveEnterprisePondStatusMap(
    [active1, legacyActive, ended1, ended2],
    (pond) => {
      evaluatedIds.push(pond.id);
      return getEnterprisePondStatus(pond, TIME_ZONE, NOW);
    },
  );

  assert.deepEqual(evaluatedIds, ['a1', 'a2']);
  assert.equal(statusByPond.size, 2);
  assert.equal(statusByPond.has('e1'), false);
  assert.equal(statusByPond.has('e2'), false);
  assert.deepEqual(statusByPond.get('a1'), getEnterprisePondStatus(active1, TIME_ZONE, NOW));
  assert.deepEqual(statusByPond.get('a2'), getEnterprisePondStatus(legacyActive, TIME_ZONE, NOW));
});

test('resolveSelectedEnterprisePondStatus reuses active cache, lazily evaluates opened ended pond, and tracks live snapshots', () => {
  const active1 = makePond('a1');
  const ended1 = makePond('e1', {
    cycleStatus: 'ended',
    finalHarvestDates: ['2026-12-10'],
    samplings: [{ date: TODAY, doMorning: '3.0', phMorning: '9.2' }],
  });
  const ended2 = makePond('e2', { cycleStatus: 'ended', finalHarvestDates: ['2026-12-12'] });
  const ponds = [active1, ended1, ended2];

  const evaluated = [];
  const computeStatus = (pond) => {
    evaluated.push(pond.id);
    return getEnterprisePondStatus(pond, TIME_ZONE, NOW);
  };
  const statusByPond = buildActiveEnterprisePondStatusMap(ponds, computeStatus);
  assert.deepEqual(evaluated, ['a1']);

  // Nothing selected: no extra calls.
  assert.equal(resolveSelectedEnterprisePondStatus(null, ponds, statusByPond, computeStatus), undefined);
  assert.deepEqual(evaluated, ['a1']);

  // Selected active pond: reuses statusByPond without recomputing.
  const activeSelected = resolveSelectedEnterprisePondStatus(active1, ponds, statusByPond, computeStatus);
  assert.strictEqual(activeSelected, statusByPond.get('a1'));
  assert.deepEqual(evaluated, ['a1']);

  // Selected ended pond: computes full live status for only that pond.
  const endedSelected = resolveSelectedEnterprisePondStatus(ended1, ponds, statusByPond, computeStatus);
  assert.deepEqual(evaluated, ['a1', 'e1']);
  assert.deepEqual(endedSelected, getEnterprisePondStatus(ended1, TIME_ZONE, NOW));
  assert.equal(endedSelected.risk, 'high-risk');

  // Live update to the opened ended pond uses the updated record in ponds rather than stale selection state.
  const updatedEnded1 = makePond('e1', {
    pondName: 'Pond e1 renamed',
    cycleStatus: 'ended',
    finalHarvestDates: ['2026-12-10'],
    samplings: [{ date: TODAY, doMorning: '5.5', phMorning: '7.9', temperature: 29, salinity: 20 }],
  });
  const updatedPonds = [active1, updatedEnded1, ended2];
  assert.equal(resolveSelectedEnterprisePond(ended1, updatedPonds).pondName, 'Pond e1 renamed');
  const refreshedSelected = resolveSelectedEnterprisePondStatus(ended1, updatedPonds, statusByPond, computeStatus);
  assert.deepEqual(refreshedSelected, getEnterprisePondStatus(updatedEnded1, TIME_ZONE, NOW));
  assert.equal(refreshedSelected.risk, 'stable');

  // Partial or reconnecting snapshot missing the selected pond returns null/undefined cleanly without computing.
  const partialPonds = [active1];
  const callsBeforePartial = evaluated.length;
  assert.equal(resolveSelectedEnterprisePond(ended1, partialPonds), null);
  assert.equal(resolveSelectedEnterprisePondStatus(ended1, partialPonds, statusByPond, computeStatus), undefined);
  assert.equal(evaluated.length, callsBeforePartial);

  // Reconnected snapshot restores live status seamlessly.
  const reconnectedSelected = resolveSelectedEnterprisePondStatus(ended1, updatedPonds, statusByPond, computeStatus);
  assert.deepEqual(reconnectedSelected, getEnterprisePondStatus(updatedEnded1, TIME_ZONE, NOW));

  // Pond transitioning from active to ended while modal is open still resolves full status.
  const transitionedActive = { ...active1, cycleStatus: 'ended', finalHarvestDates: ['2026-12-20'] };
  const afterTransitionPonds = [transitionedActive, ended1, ended2];
  const emptyActiveMap = buildActiveEnterprisePondStatusMap(afterTransitionPonds, computeStatus);
  assert.equal(emptyActiveMap.size, 0);
  const transitionedStatus = resolveSelectedEnterprisePondStatus(active1, afterTransitionPonds, emptyActiveMap, computeStatus);
  assert.deepEqual(transitionedStatus, getEnterprisePondStatus(transitionedActive, TIME_ZONE, NOW));
});

test('getEnterprisePondDoc matches getWebPondStatus and getEnterprisePondStatus across fresh, stale, and fallback snapshots', () => {
  const realToday = getFarmDateKey(new Date(), TIME_ZONE);

  const freshOverviewPond = makePond('web-fresh', {
    cycleStatus: 'ended',
    docStart: '2026-09-01',
    finalHarvestDates: ['2026-11-20'],
    webOverview: {
      date: realToday,
      operationalDate: realToday,
      enterpriseStatus: {
        risk: 'stable',
        doc: 80,
        warnings: [],
        missing: [],
        performance: [],
        readings: [],
        mortalityCount: 0,
        mortalityPercent: 0,
        mortalityBiomassKg: 0,
        currentPopulation: 0,
      },
    },
  });
  assert.equal(getEnterprisePondDoc(freshOverviewPond, TIME_ZONE), getWebPondStatus(freshOverviewPond, TIME_ZONE).doc);
  assert.equal(getEnterprisePondDoc(freshOverviewPond, TIME_ZONE), 80);

  const zeroDocOverviewPond = makePond('web-zero', {
    cycleStatus: 'ended',
    docStart: '2026-09-01',
    webOverview: {
      date: realToday,
      operationalDate: realToday,
      enterpriseStatus: {
        ...freshOverviewPond.webOverview.enterpriseStatus,
        doc: 0,
      },
    },
  });
  assert.equal(getEnterprisePondDoc(zeroDocOverviewPond, TIME_ZONE), getWebPondStatus(zeroDocOverviewPond, TIME_ZONE).doc);
  assert.equal(getEnterprisePondDoc(zeroDocOverviewPond, TIME_ZONE), 0);

  const staleOverviewPond = makePond('web-stale', {
    cycleStatus: 'ended',
    docStart: '2026-09-01',
    webOverview: {
      date: '2020-01-01',
      operationalDate: '2020-01-01',
      enterpriseStatus: {
        ...freshOverviewPond.webOverview.enterpriseStatus,
        doc: 64,
      },
    },
  });
  assert.equal(getEnterprisePondDoc(staleOverviewPond, TIME_ZONE), getWebPondStatus(staleOverviewPond, TIME_ZONE).doc);
  assert.equal(getEnterprisePondDoc(staleOverviewPond, TIME_ZONE), 64);

  const fallbackEndedPond = makePond('fallback-ended', {
    cycleStatus: 'ended',
    docStart: '2026-09-01',
    finalHarvestDates: ['2026-11-15'],
  });
  const midcycleEndedPond = makePond('fallback-midcycle', {
    cycleStatus: 'ended',
    docStart: '2026-09-01',
    baselineDate: '2026-10-01',
    baselineDoc: 30,
    finalHarvestDates: ['2026-11-15'],
  });
  const partialOverviewPond = makePond('partial-overview', {
    cycleStatus: 'ended',
    docStart: '2026-09-10',
    finalHarvestDates: ['2026-11-25'],
    webOverview: {},
  });

  for (const tz of ['Asia/Jakarta', 'UTC', 'America/Guayaquil']) {
    for (const pond of [fallbackEndedPond, midcycleEndedPond, partialOverviewPond]) {
      assert.equal(
        getEnterprisePondDoc(pond, tz, NOW),
        getEnterprisePondStatus(pond, tz, NOW).doc,
        `DOC mismatch for ${pond.id} in ${tz}`,
      );
      assert.equal(
        getEnterprisePondDoc(pond, tz),
        getWebPondStatus(pond, tz).doc,
        `Web DOC mismatch for ${pond.id} in ${tz}`,
      );
    }
  }
});

for (const config of [
  {
    name: 'mobile',
    file: 'app/components/enterprise/EnterpriseCycleDashboard.tsx',
    statusFnName: 'getEnterprisePondStatus',
    statusImpl: (pond, tz) => getEnterprisePondStatus(pond, tz, NOW),
  },
  {
    name: 'web',
    file: 'web/src/components/EnterpriseCycleDashboard.tsx',
    statusFnName: 'getWebPondStatus',
    statusImpl: (pond, tz) => getWebPondStatus(pond, tz),
  },
]) {
  test(`${config.name} dashboard skips hidden ended ponds at startup, evaluates opened ended pond on demand, and refreshes on day/timezone changes`, () => {
    const activePond = makePond('active-1', { pondName: 'A1' });
    const endedPond1 = makePond('ended-1', {
      pondName: 'E1',
      cycleStatus: 'ended',
      docStart: '2026-09-01',
      finalHarvestDates: ['2026-11-20'],
    });
    const endedPond2 = makePond('ended-2', {
      pondName: 'E2',
      cycleStatus: 'ended',
      docStart: '2026-09-05',
      finalHarvestDates: ['2026-11-25'],
    });
    const ponds = [activePond, endedPond1, endedPond2];
    const blocks = [{ id: 'block-a', companyId: 'c1', name: 'Block A' }];
    const cycles = [{ id: 'cycle-1', cycleName: 'Cycle 1', status: 'active', blockIds: ['block-a'] }];

    const calledFor = [];
    const trackedStatus = (pond, tz) => {
      calledFor.push(pond.id);
      return config.statusImpl(pond, tz);
    };

    const sharedBindings = {
      ponds,
      timeZone: TIME_ZONE,
      farmDay: TODAY,
      operationalDay: TODAY,
      sortedBlocks: blocks,
      cycles,
      query: '',
      riskFilter: null,
      groupEnterprisePonds,
      buildActiveEnterprisePondStatusMap,
      resolveSelectedEnterprisePond,
      resolveSelectedEnterprisePondStatus,
      [config.statusFnName]: trackedStatus,
    };

    const activePonds = evalMemo(config.file, 'activePonds', sharedBindings);
    assert.deepEqual(activePonds.map((p) => p.id), ['active-1']);

    // Startup: only active ponds are evaluated.
    const memoName = config.name === 'mobile' ? 'activeSnapshot' : 'statusByPond';
    const snapshot = evalMemo(config.file, memoName, {
      ...sharedBindings, activePonds, readStatuses: createActivePondStatusReader(trackedStatus),
    });
    const statusByPond = config.name === 'mobile' ? snapshot.statusByPond : snapshot;
    assert.deepEqual(calledFor, ['active-1']);
    assert.equal(statusByPond.size, 1);
    assert.equal(statusByPond.has('ended-1'), false);
    assert.equal(statusByPond.has('ended-2'), false);

    // Active and Ended filter tabs still produce identical rows without evaluating ended ponds.
    const activeRows = evalMemo(config.file, 'filteredCycleRows', {
      ...sharedBindings,
      pondFilter: 'active',
      statusByPond,
    });
    assert.deepEqual(activeRows.flatMap((r) => r.visiblePonds.map((p) => p.id)), ['active-1']);

    const endedRows = evalMemo(config.file, 'filteredCycleRows', {
      ...sharedBindings,
      pondFilter: 'ended',
      statusByPond,
    });
    assert.deepEqual(endedRows.flatMap((r) => r.visiblePonds.map((p) => p.id)), ['ended-1', 'ended-2']);
    assert.deepEqual(calledFor, ['active-1']);

    // Opening an ended pond modal computes its exact full status on demand without touching other ended ponds.
    const openedEndedStatus = evalMemo(config.file, 'selectedStatus', {
      ...sharedBindings,
      selectedPond: endedPond1,
      statusByPond,
    });
    assert.deepEqual(calledFor, ['active-1', 'ended-1']);
    assert.deepEqual(openedEndedStatus, config.statusImpl(endedPond1, TIME_ZONE));

    // Partial snapshot dropping the selected pond does not throw or compute status.
    const countBeforeDrop = calledFor.length;
    const droppedPond = evalMemo(config.file, 'currentSelectedPond', {
      ...sharedBindings,
      ponds: [activePond],
      selectedPond: endedPond1,
    });
    const droppedStatus = evalMemo(config.file, 'selectedStatus', {
      ...sharedBindings,
      ponds: [activePond],
      selectedPond: endedPond1,
      statusByPond,
    });
    assert.equal(droppedPond, null);
    assert.equal(droppedStatus, undefined);
    assert.equal(calledFor.length, countBeforeDrop);

    // Verify dependency arrays keep timeZone, farmDay, and operationalDay refreshes intact.
    const statusMemo = extractMemo(config.file, memoName);
    const selectedMemo = extractMemo(config.file, 'selectedStatus');
    for (const dep of ['activePonds', 'timeZone', 'farmDay', 'operationalDay']) {
      assert.ok(statusMemo.depsText.includes(dep), `${config.file} statusByPond missing dep ${dep}`);
    }
    for (const dep of ['selectedPond', 'ponds', 'statusByPond', 'timeZone', 'farmDay', 'operationalDay']) {
      assert.ok(selectedMemo.depsText.includes(dep), `${config.file} selectedStatus missing dep ${dep}`);
    }

    if (config.name === 'web') {
      assert.match(statusMemo.sourceText, /ended\s*\?\s*getEnterprisePondDoc\(pond,\s*timeZone\)\s*:\s*\(pondStatus\?\.doc\s*\?\?\s*0\)/);
    }
  });
}

test('an incremental edit refreshes only the changed active pond in the mobile dashboard', () => {
  const file = 'app/components/enterprise/EnterpriseCycleDashboard.tsx';
  const { mergeIncrementalCollectionWithDiff } = require('./incrementalSync.ts');
  const ponds = [makePond('a'), makePond('b')];
  const edited = makePond('b', { samplings: [{ date: TODAY, doMorning: 1 }] });
  const next = mergeIncrementalCollectionWithDiff(ponds, [edited]).items;
  assert.strictEqual(next[0], ponds[0]);
  const calls = [];
  const compute = (pond, zone) => {
    calls.push(pond.id);
    return getEnterprisePondStatus(pond, zone, NOW);
  };
  const readStatuses = evalMemo(file, 'readStatuses', {
    createActivePondStatusReader: () => createActivePondStatusReader(compute),
  });
  const deps = extractMemo(file, 'readStatuses').depsText;
  assert.match(deps, /company\?\.id/);
  assert.match(deps, /user\?\.uid/);
  const refresh = (activePonds) => evalMemo(file, 'activeSnapshot', {
    activePonds, readStatuses, timeZone: TIME_ZONE,
  }).statusByPond;
  refresh(ponds);
  const statuses = refresh(next);
  assert.deepEqual(calls, ['a', 'b', 'b']);
  assert.deepEqual(statuses.get('b'), getEnterprisePondStatus(edited, TIME_ZONE, NOW));
});

function parityReader() {
  const calls = [];
  const read = createActivePondStatusReader((pond, zone, now) => {
    calls.push(pond.id);
    return getEnterprisePondStatus(pond, zone, now);
  });
  return (ponds, when, expectedCalls, zone = TIME_ZONE) => {
    calls.length = 0;
    const now = new Date(when);
    const snapshot = read(ponds, zone, now);
    assert.deepEqual(snapshot.statusByPond, buildActiveEnterprisePondStatusMap(
      ponds, pond => getEnterprisePondStatus(pond, zone, now),
    ));
    assert.deepEqual(calls, expectedCalls);
    return snapshot;
  };
}

test('mobile status expires after exactly 24h, activates future fields and handles a backwards clock', () => {
  const read = parityReader();
  const measuredAt = '2026-12-24T05:00:00Z';
  const old = makePond('old', { samplings: [{ date: '2026-12-24', measuredAt, doMorning: 1.1 }] });
  const future = makePond('future', { samplings: [{
    date: TODAY, doMorning: 1.2, phMorning: 7.9,
    observedAtByField: { doMorning: new Date(+NOW + 2).toISOString(), phMorning: NOW.toISOString() },
  }] });
  const ponds = [old, future, makePond('untouched')];
  const initial = read(ponds, NOW, ['old', 'future', 'untouched']);
  assert.equal(initial.statusByPond.get('old').risk, 'high-risk');
  assert.equal(initial.nextRefreshAt, +NOW + 1);
  const expired = read(ponds, +NOW + 1, ['old']);
  assert.equal(expired.statusByPond.get('old').risk, 'unknown');
  assert.deepEqual(expired.statusByPond.get('future').missing, ['DO']);
  assert.equal(expired.nextRefreshAt, +NOW + 2);
  const active = read(ponds, +NOW + 2, ['future']);
  assert.equal(active.statusByPond.get('future').risk, 'high-risk');
  read(ponds, +NOW + 3, []);
  read(ponds, NOW, ['old', 'future']);
});

test('mobile status follows independent future feed, lab, mortality and sampling clocks', () => {
  const read = parityReader();
  const after = ms => new Date(+NOW + ms).toISOString();
  const ponds = [
    makePond('feed', { samplings: [{ date: TODAY, feedData: {
      totalDailyFeed: '30', feedingResponse: 'weak', measuredAt: after(1),
    } }] }),
    makePond('lab', {
      samplings: [{ date: TODAY, doMorning: 3.8 }],
      latestLabStatus: { byType: { water_quality: {
        reportType: 'water_quality', sampleDate: TODAY, status: 'warning',
        metrics: { schemaVersion: 2, waterQuality: { date: TODAY, measuredAt: after(2), tanMgL: 1.2 } },
      } } },
    }),
    makePond('mortality', { mortalityRecords: [{
      date: TODAY, count: 2000, observationType: 'estimated_total', observedAt: after(3),
    }] }),
    makePond('sample', { samplings: [{ date: TODAY, observedAt: { toDate: () => new Date(after(4)) }, doMorning: 1 }] }),
  ];
  const initial = read(ponds, NOW, ponds.map(p => p.id));
  assert.equal(initial.nextRefreshAt, +NOW + 1);
  const feed = read(ponds, after(1), ['feed']);
  assert.ok(feed.statusByPond.get('feed').warnings.some(w => w.code === 'weak_appetite'));
  const lab = read(ponds, after(2), ['lab']);
  assert.ok(lab.statusByPond.get('lab').warnings.some(w => w.code === 'low_do_high_tan'));
  read(ponds, after(3), ['mortality']);
  read(ponds, after(4), ['sample']);
});

test('mobile status refreshes at farm midnight, operational rollover, timezone and account changes', () => {
  const ponds = [makePond('a')];
  const read = parityReader();
  const start = read(ponds, '2026-12-25T16:59:59.999Z', ['a']);
  const midnight = read(ponds, '2026-12-25T17:00:00Z', ['a']);
  assert.notDeepEqual(midnight.statusByPond.get('a').missing, start.statusByPond.get('a').missing);
  read(ponds, '2026-12-25T19:59:59.999Z', []);
  const rollover = read(ponds, '2026-12-25T20:00:00Z', ['a']);
  assert.equal(rollover.statusByPond.get('a').doc, midnight.statusByPond.get('a').doc + 1);
  read(ponds, '2026-12-25T20:00:00Z', ['a'], 'Asia/Singapore');
  parityReader()(ponds, '2026-12-25T20:00:00Z', ['a'], 'Asia/Singapore');
});

test('mobile status tracks offline edits, partial snapshots, reconnect and ended cycles with the same IDs', () => {
  const { applyPendingPondChanges } = require('./offlineWorkspace.ts');
  const read = parityReader();
  const ponds = [makePond('a'), makePond('b', { cycleStatus: undefined })];
  read(ponds, NOW, ['a', 'b']);
  const offline = applyPendingPondChanges(ponds, [{
    type: 'sampling', action: 'update', pondId: 'a', samplingId: 'a-s1',
    data: { ...ponds[0].samplings[0], doMorning: 1.2 },
  }]);
  assert.equal(read(offline, NOW, ['a']).statusByPond.get('a').risk, 'high-risk');
  read([offline[1]], NOW, []);
  read([], NOW, []);
  const restored = structuredClone(ponds);
  assert.equal(read(restored, NOW, ['a', 'b']).statusByPond.get('a').risk, 'stable');
  read([{ ...restored[0], cycleStatus: 'ended' }, restored[1]], NOW, []);
});

test('mobile dashboard schedules the next evidence change, refreshes on resume and cleans up', () => {
  const file = 'app/components/enterprise/EnterpriseCycleDashboard.tsx';
  const { sourceText, depsText } = extractMemo(file, 'activeSnapshot');
  assert.match(depsText, /statusRevision/);
  const source = ts.createSourceFile(file, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let effect;
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(source) === 'useEffect'
        && node.arguments[1]?.getText(source).includes('activeSnapshot')) effect = node.arguments[0];
    ts.forEachChild(node, visit);
  }
  visit(source);
  const js = ts.transpileModule(`(${effect.getText(source)})`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  let revision = 0, listener, timer;
  const subscribe = vm.runInNewContext(js, {
    activeSnapshot: { nextRefreshAt: +NOW + 1 },
    Date: { now: () => +NOW },
    setStatusRevision: update => { revision = update(revision); },
    AppState: { addEventListener: (event, callback) => {
      assert.equal(event, 'change');
      listener = callback;
      return { remove: () => { listener = null; } };
    } },
    setTimeout: (callback, delay) => { timer = { callback, delay }; return timer; },
    clearTimeout: id => { assert.equal(id, timer); timer = null; },
  });
  const cleanup = subscribe();
  assert.equal(timer.delay, 1);
  timer.callback();
  listener('background');
  assert.equal(revision, 1);
  listener('active');
  assert.equal(revision, 2);
  cleanup();
  assert.equal(timer, null);
  assert.equal(listener, null);
});
