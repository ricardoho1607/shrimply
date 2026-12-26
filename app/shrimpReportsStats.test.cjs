const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

require('../scripts/register-typescript.cjs');

const pondCalculations = require('../shared/pondCalculations.ts');
const harvestCalculations = require('../shared/harvestCalculations.ts');
const pondAssignments = require('../shared/pondAssignments.ts');
const permissions = require('../shared/permissions.ts');
const farmDate = require('../shared/farmDate.ts');
const reportSnapshots = require('../shared/reportSnapshots.ts');

const screenPath = path.join(__dirname, 'shrimp-reports.tsx');
const compiledScreen = ts.transpileModule(fs.readFileSync(screenPath, 'utf8'), {
  fileName: 'shrimp-reports.tsx',
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
  },
}).outputText;

function makeFixture({ pondCount = 6, harvestCount = 24 } = {}) {
  const baseMs = Date.UTC(2026, 4, 1);
  const dateAt = (offset) => new Date(baseMs + offset * 86400_000).toISOString().slice(0, 10);

  const ponds = Array.from({ length: pondCount }, (_, idx) => {
    const id = `pond-${idx + 1}`;
    const pondCycleId = `cycle-pond-${idx + 1}`;
    return {
      id,
      pondName: `P-${idx + 1}`,
      pondArea: 3000,
      density: 120,
      initialPopulation: 360000,
      docStart: dateAt(0),
      initialWeight: 0.01,
      supplier: 'CP Prima',
      cycleId: 'cycle-1',
      pondCycleId,
      cycleStatus: 'active',
      totalHarvestedBiomass: idx % 2 === 0 ? 500 : 0,
      totalHarvestedPopulation: idx % 2 === 0 ? 30000 : 0,
      samplings: Array.from({ length: 10 }, (_, d) => ({
        id: `s-${idx}-${d}`,
        date: dateAt(d * 7),
        mbw: d === 0 ? 0 : Number((0.5 + d * 1.4).toFixed(2)),
        mortality: 0,
        feed: 0,
        cycleId: 'cycle-1',
        pondCycleId,
        feedEntryStatus: 'recorded',
        feedData: { totalDailyFeed: String(25 + d * 2), feedingResponse: 'normal' },
      })),
      mortalityRecords: [
        {
          id: `m-${idx}-1`,
          date: dateAt(14),
          observationType: 'observed_recovered',
          count: 100,
          mbwAtRecord: 3.3,
          pondCycleId,
        },
      ],
    };
  });

  const harvestRecords = Array.from({ length: harvestCount }, (_, h) => {
    const pond = ponds[h % pondCount];
    return {
      id: `harv-${h + 1}`,
      date: dateAt(40 + (h % 35)),
      cycleId: 'cycle-1',
      ponds: [
        {
          pondId: pond.id,
          pondName: pond.pondName,
          cycleId: 'cycle-1',
          pondCycleId: pond.pondCycleId,
          harvestType: h % 4 === 0 ? 'final' : 'partial',
          biomass: '500',
          size: '60',
          price: '65000',
        },
      ],
    };
  });

  return {
    ponds,
    harvestRecords,
    farmToday: dateAt(80),
    timeZone: 'Asia/Jakarta',
  };
}

function collectNodes(node, predicate, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const child of node) collectNodes(child, predicate, out);
    return out;
  }
  if (predicate(node)) out.push(node);
  if (node.props && node.props.children !== undefined) {
    collectNodes(node.props.children, predicate, out);
  }
  return out;
}

function extractText(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (typeof node === 'object' && node.props && node.props.children !== undefined) {
    return extractText(node.props.children);
  }
  return '';
}

function mountShrimpReports(initialState, snapshots = reportSnapshots) {
  const reports = [];
  const state = {
    ponds: initialState.ponds,
    harvestRecords: initialState.harvestRecords,
    cycles: initialState.cycles || [],
    currentTimeZone: initialState.currentTimeZone ?? initialState.timeZone,
    company: {
      id: 'company-1',
      ownerId: 'owner-1',
      companyName: 'Test Farm',
      businessSize: 'small',
      timeZone: initialState.timeZone,
    },
    user: {
      uid: 'owner-1',
      name: 'Owner',
      role: 'owner',
    },
    farmToday: initialState.farmToday,
  };

  const counters = {
    metricsCalls: 0,
    docCalls: 0,
    withFinalHarvestDatesCalls: 0,
    harvestRecordsScanned: 0,
  };

  const resetCounters = () => {
    counters.metricsCalls = 0;
    counters.docCalls = 0;
    counters.withFinalHarvestDatesCalls = 0;
    counters.harvestRecordsScanned = 0;
  };

  const wrappedPondCalculations = {
    ...pondCalculations,
    getPondCurrentDoc(pond, timeZone, now) {
      counters.docCalls += 1;
      return pondCalculations.getPondCurrentDoc(pond, timeZone, now);
    },
    calculatePondMetricsWithHarvest(pond, timeZone, options) {
      counters.metricsCalls += 1;
      return pondCalculations.calculatePondMetricsWithHarvest(pond, timeZone, options);
    },
  };

  const wrappedHarvestCalculations = {
    ...harvestCalculations,
    withFinalHarvestDates(pond, records) {
      counters.withFinalHarvestDatesCalls += 1;
      counters.harvestRecordsScanned += Array.isArray(records) ? records.length : 0;
      return harvestCalculations.withFinalHarvestDates(pond, records);
    },
  };

  const slots = [];
  let cursor = 0;
  let dirty = false;
  const sameDeps = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

  const reactMock = {
    useState(initial) {
      const idx = cursor++;
      if (!slots[idx]) {
        slots[idx] = {
          value: typeof initial === 'function' ? initial() : initial,
          set(next) {
            const resolved = typeof next === 'function' ? next(slots[idx].value) : next;
            if (!Object.is(resolved, slots[idx].value)) {
              slots[idx].value = resolved;
              dirty = true;
            }
          },
        };
      }
      return [slots[idx].value, slots[idx].set];
    },
    useMemo(factory, deps) {
      const idx = cursor++;
      if (!slots[idx] || !sameDeps(slots[idx].deps, deps)) {
        slots[idx] = { deps, value: factory() };
      }
      return slots[idx].value;
    },
  };

  const jsx = (type, props) => ({ type, props: props || {} });
  const nativeMock = {
    Platform: { OS: 'ios' },
    StyleSheet: { create: (styles) => styles },
    ActivityIndicator: 'ActivityIndicator',
    ScrollView: 'ScrollView',
    StatusBar: 'StatusBar',
    Text: 'Text',
    TouchableOpacity: 'TouchableOpacity',
    View: 'View',
  };

  const storeMock = {
    usePondStore(selector) {
      const storeState = {
        ponds: state.ponds,
        harvestRecords: state.harvestRecords,
        cycles: state.cycles,
        currentTimeZone: state.currentTimeZone,
        calculatePondMetricsWithHarvest(pond) {
          counters.metricsCalls += 1;
          const pondWithDates = wrappedHarvestCalculations.withFinalHarvestDates(pond, state.harvestRecords);
          return pondCalculations.calculatePondMetricsWithHarvest(pondWithDates, state.currentTimeZone);
        },
      };
      return typeof selector === 'function' ? selector(storeState) : storeState;
    },
    getPondCurrentDoc(pond, timeZone, now) {
      counters.docCalls += 1;
      const pondWithDates = wrappedHarvestCalculations.withFinalHarvestDates(pond, state.harvestRecords);
      return pondCalculations.getPondCurrentDoc(pondWithDates, timeZone, now);
    },
    getPondPlSupplier: (pond) => pond.supplier || '',
    isBaselineSampling: pondCalculations.isBaselineSampling,
    isPondCycleActive: (pond) => pond.cycleStatus !== 'ended',
  };

  const stableBlocks = initialState.blocks || [];
  const mod = { exports: {} };
  function requireMock(specifier) {
    if (specifier === 'react') return reactMock;
    if (specifier === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
    if (specifier === 'react-native') return nativeMock;
    if (specifier === 'react-native-safe-area-context') {
      return { SafeAreaView: 'SafeAreaView', useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
    }
    if (specifier === 'expo-router') return { useRouter: () => ({ back() {} }) };
    if (specifier === '@expo/vector-icons/Ionicons') return { default: 'Ionicons' };
    if (specifier === 'zustand/react/shallow') return { useShallow: (fn) => fn };
    if (specifier === './components/FarmEdgeGradient') {
      return { FARM_HEADER_OVERLAP: 0, farmEdgeStyles: { underHeaderScroll: {} } };
    }
    if (specifier === '../constants/Colors') {
      return {
        farmSurfaceColors: {
          background: '#fff',
          card: '#fff',
          border: '#ddd',
          selected: '#eef',
          text: '#000',
          mutedText: '#666',
          primary: '#0d2137',
          onPrimary: '#fff',
        },
      };
    }
    if (specifier === './components/FarmPageHeader') return { default: 'FarmPageHeader' };
    if (specifier === '../shared/userError') return { getUserErrorMessage: (_e, fallback) => fallback };
    if (specifier === '../components/alerts/appAlert') return { AppAlert: { alert() {} } };
    if (specifier === '../shared/pondAssignments') return pondAssignments;
    if (specifier === '../shared/reportSnapshots') return snapshots;
    if (specifier === '../shared/pondCalculations') return wrappedPondCalculations;
    if (specifier === '../shared/harvestCalculations') return wrappedHarvestCalculations;
    if (specifier === './hooks/useEnterpriseBlocks') return { useEnterpriseBlocks: () => ({ blocks: stableBlocks }) };
    if (specifier === '../context/AuthContext') return { useAuth: () => ({ user: state.user, company: state.company }) };
    if (specifier === '../context/LanguageContext') return { useLanguage: () => ({ t: { actions: { back: 'Back' } }, currentLanguage: 'en' }) };
    if (specifier === './store/pondStore') return storeMock;
    if (specifier === './services/samplingReportExportService') {
      return {
        prepareSamplingReportData: (...args) => args.at(-1),
        exportSamplingReportPDF: async (ponds) => { reports.push(ponds); },
      };
    }
    if (specifier === '../shared/permissions') return permissions;
    if (specifier === './hooks/useFarmDateKey') return { useFarmDateKey: () => state.farmToday };
    if (specifier === '../shared/farmDate') return farmDate;
    throw new Error(`Unexpected module import in shrimp-reports.tsx: ${specifier}`);
  }

  new Function('require', 'module', 'exports', compiledScreen)(requireMock, mod, mod.exports);
  const ShrimpReportsScreen = mod.exports.default;

  function render() {
    let tree;
    let guard = 0;
    do {
      dirty = false;
      cursor = 0;
      tree = ShrimpReportsScreen();
      guard += 1;
      assert.ok(guard <= 5, 'Render loop exceeded guard');
    } while (dirty);
    return tree;
  }

  return { state, counters, resetCounters, render, reports };
}

const exportButton = (app) => collectNodes(app.render(), n => n.props?.accessibilityRole === 'button')[0].props;

test('growth history shares one harvest index per export and matches full scans after a farm refresh', async () => {
  const fixture = makeFixture({ pondCount: 2, harvestCount: 2 });
  const [first] = fixture.harvestRecords;
  first.date = '2026-06-12T18:00:00Z'; // June 12 sample in UTC, June 13 in Jakarta
  fixture.harvestRecords.push(
    { ...first, voided: true, date: 'invalid' },
    { ...first, cycleId: 'previous', ponds: [{ ...first.ponds[0], cycleId: 'previous' }] },
  );
  const indexes = [];
  const used = [];
  const app = mountShrimpReports(fixture, {
    ...reportSnapshots,
    createReportSnapshotHarvestIndex(...args) {
      const index = reportSnapshots.createReportSnapshotHarvestIndex(...args);
      indexes.push(index);
      return index;
    },
    buildPondReportSnapshot(...args) {
      used.push(args[4]);
      return reportSnapshots.buildPondReportSnapshot(...args);
    },
  });
  const fullScan = mountShrimpReports(fixture, {
    ...reportSnapshots,
    buildPondReportSnapshot: (pond, date, records, zone) =>
      reportSnapshots.buildPondReportSnapshot(pond, date, records, zone),
  });

  const corrected = [
    { ...first, ponds: [{ ...first.ponds[0], biomass: '600' }] },
    ...fixture.harvestRecords.slice(1),
  ];
  for (const [zone, records] of [['Asia/Jakarta', fixture.harvestRecords], ['UTC', fixture.harvestRecords], ['UTC', corrected]]) {
    for (const screen of [app, fullScan]) {
      screen.state.company = { ...screen.state.company, timeZone: zone };
      screen.state.harvestRecords = records;
      await exportButton(screen).onPress();
    }
    assert.equal(indexes.length, app.reports.length);
    assert.equal(indexes.at(-1)?.timeZone, zone);
    assert.equal(used.length, 18);
    assert.ok(used.every(index => index === indexes.at(-1)));
    assert.deepEqual(app.reports.at(-1), fullScan.reports.at(-1));
    used.length = 0;
  }
  assert.equal(app.reports.length, 3);
  assert.notDeepEqual(app.reports[0], app.reports[1]);
  assert.notDeepEqual(app.reports[1], app.reports[2]);
});

test('empty, short and deselected histories do not build a harvest index', async () => {
  const fixture = makeFixture({ pondCount: 1, harvestCount: 1 });
  const [pond] = fixture.ponds;
  let builds = 0;
  const app = mountShrimpReports(fixture, {
    ...reportSnapshots,
    createReportSnapshotHarvestIndex(...args) {
      builds++;
      return reportSnapshots.createReportSnapshotHarvestIndex(...args);
    },
  });
  app.state.ponds = [{ ...pond, samplings: undefined }];
  await exportButton(app).onPress();
  assert.deepEqual(app.reports[0][0].samplingHistory, []);
  app.state.ponds = [{ ...pond, samplings: pond.samplings.slice(0, 3) }];
  await exportButton(app).onPress();
  assert.equal(app.reports[1][0].samplingHistory.length, 2);
  collectNodes(app.render(), n => n.props?.accessibilityRole === 'checkbox')[0].props.onPress();
  const button = exportButton(app);
  assert.equal(button.disabled, true);
  await button.onPress();
  assert.equal(app.reports.length, 2);
  assert.equal(builds, 0);
});

test('shrimp-reports checkbox taps perform 0 metric/DOC/harvest recomputations and keep exact card parity', () => {
  const fixture = makeFixture({ pondCount: 50, harvestCount: 200 });
  const app = mountShrimpReports(fixture);

  // Initial mount computes stats once per active pond using pre-indexed final harvests.
  let tree = app.render();
  const checkboxes = collectNodes(tree, (n) => n.props && n.props.accessibilityRole === 'checkbox');
  assert.equal(checkboxes.length, 50);

  // Bounded harvest scan: 50 ponds x 200 harvests would be 10,000+ scans without indexing.
  assert.ok(
    app.counters.harvestRecordsScanned <= 400,
    `Expected bounded indexed harvest scans (<= 400), got ${app.counters.harvestRecordsScanned}`,
  );

  // Verify exact parity of every rendered card's stats against unindexed baseline calculations.
  for (let i = 0; i < fixture.ponds.length; i++) {
    const pond = fixture.ponds[i];
    const baselinePond = harvestCalculations.withFinalHarvestDates(pond, fixture.harvestRecords);
    const expectedDoc = pondCalculations.getPondCurrentDoc(baselinePond, fixture.timeZone, fixture.farmToday);
    const expectedMetrics = pondCalculations.calculatePondMetricsWithHarvest(baselinePond, fixture.timeZone);
    const expectedSamplings = pond.samplings.filter((s) => pondCalculations.getSamplingMbw(s) > 0).length;

    const cardText = extractText(checkboxes[i]);
    assert.ok(cardText.includes(`${pond.pondName}`), `Missing pond name for ${pond.id}`);
    assert.ok(cardText.includes(`DOC ${expectedDoc}`), `DOC mismatch for ${pond.id}: ${cardText}`);
    assert.ok(
      cardText.includes(`Population: ${expectedMetrics.currentPopulation.toLocaleString()} pcs | SR: ${expectedMetrics.adjustedSR.toFixed(1)}%`),
      `Population/SR mismatch for ${pond.id}: ${cardText}`,
    );
    assert.ok(
      cardText.includes(`Biomass: ${expectedMetrics.currentBiomass.toFixed(1)} kg | MBW: ${expectedMetrics.latestMbw.toFixed(2)} g`),
      `Biomass/MBW mismatch for ${pond.id}: ${cardText}`,
    );
    assert.ok(
      cardText.includes(`Samplings: ${expectedSamplings}`),
      `Sampling count mismatch for ${pond.id}: ${cardText}`,
    );
  }

  // Toggle 10 pond checkboxes and verify 0 recomputations happen on every tap.
  app.resetCounters();
  for (let tap = 0; tap < 10; tap++) {
    const cards = collectNodes(tree, (n) => n.props && n.props.accessibilityRole === 'checkbox');
    assert.equal(cards[tap].props.accessibilityState.checked, true);
    cards[tap].props.onPress();
    tree = app.render();
    const updatedCards = collectNodes(tree, (n) => n.props && n.props.accessibilityRole === 'checkbox');
    assert.equal(updatedCards[tap].props.accessibilityState.checked, false);
  }

  assert.equal(app.counters.metricsCalls, 0, `Expected 0 calculatePondMetricsWithHarvest calls on tap, got ${app.counters.metricsCalls}`);
  assert.equal(app.counters.docCalls, 0, `Expected 0 getPondCurrentDoc calls on tap, got ${app.counters.docCalls}`);
  assert.equal(app.counters.withFinalHarvestDatesCalls, 0, `Expected 0 withFinalHarvestDates calls on tap, got ${app.counters.withFinalHarvestDatesCalls}`);
});

test('shrimp-reports handles pondCycleId matches, duplicate lines, voided/mismatched harvests, partial data, and refreshes on dependency changes', () => {
  const ponds = [
    {
      id: 'pond-a',
      pondName: 'Pond A',
      pondArea: 2000,
      density: 100,
      initialPopulation: 200000,
      docStart: '2026-05-01',
      initialWeight: 0.01,
      cycleId: 'cycle-a',
      pondCycleId: 'pc-a',
      cycleStatus: 'active',
      samplings: [{ id: 's-1', date: '2026-05-15', mbw: 4.5, mortality: 0, feed: 0, cycleId: 'cycle-a', pondCycleId: 'pc-a' }],
      mortalityRecords: [],
    },
    {
      // Partial / reconnecting pond with missing samplings array
      id: 'pond-partial',
      pondName: 'Pond Partial',
      pondArea: 1500,
      density: 80,
      initialPopulation: 120000,
      docStart: '2026-05-10',
      initialWeight: 0.01,
      cycleId: 'cycle-b',
      pondCycleId: 'pc-b',
      cycleStatus: 'active',
      samplings: undefined,
      mortalityRecords: undefined,
    },
  ];

  const harvestRecords = [
    // Matches pond-a ONLY by pondCycleId (different pondId) + duplicate line in same record
    {
      id: 'h-cycle-match',
      date: '2026-05-20',
      cycleId: 'cycle-a',
      ponds: [
        { pondId: 'legacy-id', pondCycleId: 'pc-a', harvestType: 'final', biomass: '400', size: '50' },
        { pondId: 'pond-a', pondCycleId: 'pc-a', harvestType: 'final', biomass: '200', size: '50' },
      ],
    },
    // Voided final harvest (must be ignored)
    {
      id: 'h-voided',
      date: '2026-05-12',
      cycleId: 'cycle-a',
      voided: true,
      ponds: [{ pondId: 'pond-a', pondCycleId: 'pc-a', harvestType: 'final', biomass: '100', size: '50' }],
    },
    // Mismatched cycleId (must be ignored)
    {
      id: 'h-wrong-cycle',
      date: '2026-05-11',
      cycleId: 'other-cycle',
      ponds: [{ pondId: 'pond-a', pondCycleId: 'pc-a', harvestType: 'final', biomass: '100', size: '50' }],
    },
    // Partial harvest (must not cap DOC)
    {
      id: 'h-partial',
      date: '2026-05-15',
      cycleId: 'cycle-b',
      ponds: [{ pondId: 'pond-partial', pondCycleId: 'pc-b', harvestType: 'partial', biomass: '50', size: '80' }],
    },
  ];

  const app = mountShrimpReports({
    ponds,
    harvestRecords,
    farmToday: '2026-05-30',
    timeZone: 'Asia/Jakarta',
  });

  let tree = app.render();
  let cards = collectNodes(tree, (n) => n.props && n.props.accessibilityRole === 'checkbox');
  assert.equal(cards.length, 2);

  // Pond A DOC should cap at 2026-05-20 (DOC 19) due to final harvest matched by pondCycleId.
  assert.ok(extractText(cards[0]).includes('DOC 19'), `Expected Pond A DOC 19, got: ${extractText(cards[0])}`);
  // Pond Partial DOC should be 20 (2026-05-10 -> 2026-05-30) with 0 samplings.
  assert.ok(extractText(cards[1]).includes('DOC 20'), `Expected Pond Partial DOC 20, got: ${extractText(cards[1])}`);
  assert.ok(extractText(cards[1]).includes('Samplings: 0'), `Expected 0 samplings for partial pond: ${extractText(cards[1])}`);

  // Refresh when farmToday rolls over (3am farm boundary).
  app.resetCounters();
  app.state.farmToday = '2026-05-31';
  tree = app.render();
  cards = collectNodes(tree, (n) => n.props && n.props.accessibilityRole === 'checkbox');
  assert.ok(extractText(cards[1]).includes('DOC 21'), `Expected Pond Partial DOC 21 after rollover, got: ${extractText(cards[1])}`);
  assert.ok(app.counters.metricsCalls > 0, 'Expected metrics to refresh when farmToday changes');

  // Refresh when harvestRecords change (adding a final harvest for Pond Partial).
  app.resetCounters();
  app.state.harvestRecords = [
    ...harvestRecords,
    {
      id: 'h-new-final',
      date: '2026-05-25',
      cycleId: 'cycle-b',
      ponds: [{ pondId: 'pond-partial', pondCycleId: 'pc-b', harvestType: 'final', biomass: '300', size: '60' }],
    },
  ];
  tree = app.render();
  cards = collectNodes(tree, (n) => n.props && n.props.accessibilityRole === 'checkbox');
  assert.ok(extractText(cards[1]).includes('DOC 15'), `Expected Pond Partial DOC 15 after final harvest, got: ${extractText(cards[1])}`);
  assert.ok(app.counters.metricsCalls > 0, 'Expected metrics to refresh when harvestRecords change');

  // Refresh when company.timeZone changes.
  app.resetCounters();
  app.state.company = { ...app.state.company, timeZone: 'Asia/Bangkok' };
  app.state.currentTimeZone = 'Asia/Bangkok';
  app.render();
  assert.ok(app.counters.metricsCalls > 0, 'Expected metrics to refresh when timeZone changes');
});
