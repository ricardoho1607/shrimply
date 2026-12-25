const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const { getEnterprisePondStatus } = require('../shared/enterpriseBlocks.ts');
const { getFarmDateKey } = require('../shared/farmDate.ts');
const {
  createEnterprisePondToneCache,
  groupEnterprisePondsByBlock,
} = require('./components/enterprise/enterprisePondToneCache.ts');

const REACT_MEMO_TYPE = Symbol.for('react.memo');

function makePond({
  id,
  pondName = id,
  blockId = 'block-1',
  docStart = '2026-07-01',
  samplings = [],
  mortalityRecords = [],
}) {
  return {
    id,
    pondName,
    pondArea: 3000,
    density: 120,
    initialPopulation: 360000,
    initialWeight: 0.01,
    docStart,
    blockId,
    cycleId: 'cycle-1',
    pondCycleId: id,
    cycleStatus: 'active',
    samplings,
    mortalityRecords,
  };
}

function makeSampling(date, overrides = {}) {
  return {
    id: `s-${date}`,
    date,
    mbw: 10,
    mortality: 0,
    feed: 0,
    phMorning: '7.9',
    phEvening: '8.1',
    doMorning: '5.6',
    doEvening: '6.2',
    temperatureMorning: '28.5',
    temperatureEvening: '29.8',
    salinity: '20',
    transparency: '35',
    alkalinity: '125',
    feedEntryStatus: 'recorded',
    feedData: { totalDailyFeed: '40', feedingResponse: 'normal' },
    ...overrides,
  };
}

function loadEnterprisePondGridHarness() {
  const states = [];
  const memos = [];
  let hookCursor = 0;
  let innerRenderCount = 0;
  let lastMemoProps = null;
  let lastMemoOutput = null;

  const react = {
    memo(Component) {
      const wrapped = {
        $$typeof: REACT_MEMO_TYPE,
        type: Component,
        compare: null,
      };
      return wrapped;
    },
    useState(initial) {
      const idx = hookCursor++;
      if (!(idx in states)) {
        states[idx] = typeof initial === 'function' ? initial() : initial;
      }
      const setState = (next) => {
        states[idx] = typeof next === 'function' ? next(states[idx]) : next;
      };
      return [states[idx], setState];
    },
    useMemo(factory, deps) {
      const idx = hookCursor++;
      const prev = memos[idx];
      if (prev && prev.deps.length === deps.length && deps.every((d, i) => Object.is(d, prev.deps[i]))) {
        return prev.value;
      }
      const value = factory();
      memos[idx] = { deps, value };
      return value;
    },
  };

  const jsx = (type, props) => ({ type, props: props || {} });
  const gridFile = path.join(root, 'app/components/enterprise/EnterprisePondGrid.tsx');
  const transpiled = ts.transpileModule(fs.readFileSync(gridFile, 'utf8'), {
    fileName: 'EnterprisePondGrid.tsx',
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  function requireMock(name) {
    if (name === 'react') return react;
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
    if (name === '@expo/vector-icons/Ionicons') return { __esModule: true, default: 'Ionicons' };
    if (name === 'react-native') {
      return {
        ScrollView: 'ScrollView',
        StyleSheet: { create: (s) => s },
        Text: 'Text',
        TouchableOpacity: 'TouchableOpacity',
        View: 'View',
        useWindowDimensions: () => ({ width: 400, height: 800 }),
      };
    }
    if (name === '../../../constants/Colors') {
      return { farmSurfaceColors: { selected: '#eef', border: '#ccc', text: '#111', card: '#fff', inset: '#f5f5f5' } };
    }
    if (name === '../../../context/LanguageContext') {
      return {
        useLanguage: () => ({
          t: {
            enterprise: {
              unassignedPonds: 'Unassigned Ponds',
              unassigned: 'Unassigned',
              pondCount: '{{count}} ponds',
              noPondsInBlock: 'No ponds in block',
            },
          },
        }),
      };
    }
    if (name === '../FarmEdgeGradient') {
      return { FARM_HEADER_OVERLAP: 16, farmEdgeStyles: { underHeaderScroll: {} } };
    }
    if (name === '../../../shared/enterpriseBlocks') {
      return require('../shared/enterpriseBlocks.ts');
    }
    if (name === './enterprisePondToneCache') {
      return require('./components/enterprise/enterprisePondToneCache.ts');
    }
    return require(name);
  }

  new Function('module', 'exports', 'require', transpiled)(mod, mod.exports, requireMock);
  const Grid = mod.exports.default;

  function shallowEqual(a, b) {
    if (Object.is(a, b)) return true;
    if (!a || !b) return false;
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) => Object.prototype.hasOwnProperty.call(b, key) && Object.is(a[key], b[key]));
  }

  function render(props, { forceInternalStateUpdate = false } = {}) {
    const isMemo = Grid && Grid.$$typeof === REACT_MEMO_TYPE;
    const Component = isMemo ? Grid.type : Grid;
    if (isMemo && !forceInternalStateUpdate && lastMemoProps && shallowEqual(lastMemoProps, props)) {
      return lastMemoOutput;
    }
    hookCursor = 0;
    innerRenderCount += 1;
    lastMemoProps = props;
    lastMemoOutput = Component(props);
    return lastMemoOutput;
  }

  return {
    Grid,
    render,
    getInnerRenderCount: () => innerRenderCount,
  };
}

function collectNodes(tree, predicate, out = []) {
  if (!tree || typeof tree !== 'object') return out;
  if (Array.isArray(tree)) {
    for (const item of tree) collectNodes(item, predicate, out);
    return out;
  }
  if (predicate(tree)) out.push(tree);
  const children = tree.props?.children;
  if (children != null) collectNodes(children, predicate, out);
  return out;
}

function extractText(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (typeof node === 'object') return extractText(node.props?.children);
  return '';
}

test('createEnterprisePondToneCache preserves 100% tone parity across all risk levels and calls status engine at most once per unique (pond, timeZone, farmDay)', () => {
  const timeZone = 'Asia/Jakarta';
  const asOf = new Date('2026-07-10T05:00:00Z'); // 2026-07-10 12:00 WIB
  const farmDay = getFarmDateKey(asOf, timeZone);
  assert.equal(farmDay, '2026-07-10');

  const ponds = [
    makePond({ id: 'p-unknown', samplings: [] }),
    makePond({ id: 'p-stable', samplings: [makeSampling(farmDay)] }),
    makePond({ id: 'p-warning', samplings: [makeSampling(farmDay, { doMorning: '4.2' })] }),
    makePond({ id: 'p-high-risk', samplings: [makeSampling(farmDay, { doMorning: '2.8' })] }),
  ];

  // Confirm fixture actually spans all four EnterprisePondRisk levels.
  const expectedRisks = ponds.map((pond) => getEnterprisePondStatus(pond, timeZone, asOf).risk);
  assert.deepEqual(expectedRisks, ['unknown', 'stable', 'warning', 'high-risk']);

  let preFixCalls = 0;
  let fixedCalls = 0;
  const cache = createEnterprisePondToneCache((pond, tz, date) => {
    fixedCalls += 1;
    return getEnterprisePondStatus(pond, tz, date);
  });

  // Simulate 10 modal keystrokes (10 render passes over all 4 ponds).
  for (let keystroke = 0; keystroke < 10; keystroke += 1) {
    for (let i = 0; i < ponds.length; i += 1) {
      preFixCalls += 1;
      const preFixRisk = getEnterprisePondStatus(ponds[i], timeZone, asOf).risk;
      const fixedRisk = cache.getTone(ponds[i], timeZone, farmDay, asOf);
      assert.equal(fixedRisk, preFixRisk);
      assert.equal(fixedRisk, expectedRisks[i]);
    }
  }

  assert.equal(preFixCalls, 40, 'pre-fix path calls getEnterprisePondStatus on every render/keystroke');
  assert.equal(fixedCalls, 4, 'fixed cache calls getEnterprisePondStatus once per unique (pond, timeZone, farmDay)');
});

test('createEnterprisePondToneCache invalidates cleanly on pond object mutation/new ref, timezone change, midnight rollover, and partial/reconnecting snapshots', () => {
  let calls = 0;
  const cache = createEnterprisePondToneCache((pond, tz, date) => {
    calls += 1;
    return getEnterprisePondStatus(pond, tz, date);
  });

  const day1AsOf = new Date('2026-07-10T10:00:00Z'); // 2026-07-10 17:00 WIB
  const day1 = getFarmDateKey(day1AsOf, 'Asia/Jakarta');

  // 1. Partial / reconnecting pond snapshot: missing samplings -> empty samplings -> full stable -> high-risk update
  const partialPond = { id: 'p1', pondName: 'P1', docStart: '2026-07-01', blockId: 'b1' };
  const untouchedPond = makePond({ id: 'p2', pondName: 'P2', samplings: [makeSampling(day1)] });

  assert.equal(cache.getTone(partialPond, 'Asia/Jakarta', day1, day1AsOf), 'unknown');
  assert.equal(cache.getTone(untouchedPond, 'Asia/Jakarta', day1, day1AsOf), 'stable');
  assert.equal(calls, 2);

  // Reconnect produces a new ref with empty arrays.
  const emptyReconnectPond = makePond({ id: 'p1', pondName: 'P1', samplings: [] });
  assert.equal(cache.getTone(emptyReconnectPond, 'Asia/Jakarta', day1, day1AsOf), 'unknown');
  assert.equal(cache.getTone(untouchedPond, 'Asia/Jakarta', day1, day1AsOf), 'stable');
  assert.equal(calls, 3, 'only replaced pond ref recomputes; untouched pond hits cache');

  // Water quality arrives for p1 -> new ref with healthy readings.
  const stablePond = makePond({ id: 'p1', pondName: 'P1', samplings: [makeSampling(day1)] });
  assert.equal(cache.getTone(stablePond, 'Asia/Jakarta', day1, day1AsOf), 'stable');
  assert.equal(cache.getTone(untouchedPond, 'Asia/Jakarta', day1, day1AsOf), 'stable');
  assert.equal(calls, 4);

  // Critical reading recorded for p1 -> new ref transitions stable -> high-risk.
  const criticalPond = makePond({ id: 'p1', pondName: 'P1', samplings: [makeSampling(day1, { doMorning: '2.5' })] });
  assert.equal(cache.getTone(criticalPond, 'Asia/Jakarta', day1, day1AsOf), 'high-risk');
  assert.equal(calls, 5);

  // 2. Timezone change invalidation: 2026-07-10T18:00:00Z is 2026-07-10 in UTC, 2026-07-11 in Asia/Jakarta.
  const tzBoundaryAsOf = new Date('2026-07-10T18:00:00Z');
  const utcDay = getFarmDateKey(tzBoundaryAsOf, 'UTC');
  const jakartaDay = getFarmDateKey(tzBoundaryAsOf, 'Asia/Jakarta');
  assert.equal(utcDay, '2026-07-10');
  assert.equal(jakartaDay, '2026-07-11');

  const utcTone = cache.getTone(stablePond, 'UTC', utcDay, tzBoundaryAsOf);
  assert.equal(utcTone, getEnterprisePondStatus(stablePond, 'UTC', tzBoundaryAsOf).risk);
  assert.equal(utcTone, 'stable');
  assert.equal(calls, 6);

  // Switching timezone back to Asia/Jakarta (even if farmDay alone were unchanged) invalidates cache.
  const jakartaTone = cache.getTone(stablePond, 'Asia/Jakarta', jakartaDay, tzBoundaryAsOf);
  assert.equal(jakartaTone, getEnterprisePondStatus(stablePond, 'Asia/Jakarta', tzBoundaryAsOf).risk);
  assert.equal(jakartaTone, 'unknown');
  assert.equal(calls, 7);

  // Switching timezone from undefined to Asia/Jakarta invalidates cache.
  const noTzTone = cache.getTone(untouchedPond, undefined, day1, day1AsOf);
  assert.equal(noTzTone, getEnterprisePondStatus(untouchedPond, undefined, day1AsOf).risk);
  assert.equal(calls, 8);

  // 3. Midnight day rollover on the SAME pond object ref and SAME timeZone invalidates cache.
  const beforeMidnight = new Date('2026-07-10T16:59:00Z'); // 23:59 WIB on 2026-07-10
  const afterMidnight = new Date('2026-07-10T17:01:00Z');  // 00:01 WIB on 2026-07-11
  const beforeDay = getFarmDateKey(beforeMidnight, 'Asia/Jakarta');
  const afterDay = getFarmDateKey(afterMidnight, 'Asia/Jakarta');
  assert.equal(beforeDay, '2026-07-10');
  assert.equal(afterDay, '2026-07-11');

  const rolloverPond = makePond({ id: 'p-roll', pondName: 'Roll', samplings: [makeSampling('2026-07-10')] });
  assert.equal(cache.getTone(rolloverPond, 'Asia/Jakarta', beforeDay, beforeMidnight), 'stable');
  assert.equal(cache.getTone(rolloverPond, 'Asia/Jakarta', beforeDay, beforeMidnight), 'stable');
  assert.equal(calls, 9);

  const afterRolloverTone = cache.getTone(rolloverPond, 'Asia/Jakarta', afterDay, afterMidnight);
  assert.equal(afterRolloverTone, getEnterprisePondStatus(rolloverPond, 'Asia/Jakarta', afterMidnight).risk);
  assert.equal(afterRolloverTone, 'unknown');
  assert.equal(calls, 10);
});

test('groupEnterprisePondsByBlock preserves exact order, unassigned grouping, and empty block handling', () => {
  const p1 = makePond({ id: 'p1', blockId: 'b1' });
  const p2 = makePond({ id: 'p2', blockId: 'b2' });
  const p3 = makePond({ id: 'p3', blockId: 'b1' });
  const p4 = makePond({ id: 'p4', blockId: null });
  const p5 = { ...makePond({ id: 'p5' }), blockId: undefined };
  const p6 = makePond({ id: 'p6', blockId: '' });

  const grouped = groupEnterprisePondsByBlock([p1, p2, p3, p4, p5, p6]);
  assert.deepEqual(grouped.byBlockId.get('b1'), [p1, p3]);
  assert.deepEqual(grouped.byBlockId.get('b2'), [p2]);
  assert.equal(grouped.byBlockId.get('b3'), undefined);
  assert.deepEqual(grouped.unassigned, [p4, p5, p6]);
});

test('EnterprisePondGrid is memoized, skips re-renders on modal keystrokes, lazily evaluates expanded blocks once, and refreshes on day/timezone updates', () => {
  const harness = loadEnterprisePondGridHarness();
  assert.equal(harness.Grid.$$typeof, REACT_MEMO_TYPE, 'EnterprisePondGrid must be wrapped in React.memo');

  const timeZone = 'Asia/Jakarta';
  let asOf = new Date('2026-07-10T05:00:00Z');
  let farmDay = getFarmDateKey(asOf, timeZone);

  const blocks = [
    { id: 'b1', companyId: 'c1', name: 'Block 1', assignedTechnicianId: 'u1' },
    { id: 'b2', companyId: 'c1', name: 'Block 2', assignedTechnicianId: null, assignedTechnicianName: 'Fallback Tech' },
  ];
  const technicians = [{ id: 't1', uid: 'u1', name: 'Ayu', email: 'ayu@farm.test' }];
  const ponds = [
    makePond({ id: 'p1', pondName: 'B1-P1', blockId: 'b1', samplings: [makeSampling('2026-07-10')] }),
    makePond({ id: 'p2', pondName: 'B1-P2', blockId: 'b1', samplings: [makeSampling('2026-07-10', { doMorning: '2.9' })] }),
    makePond({ id: 'p3', pondName: 'B2-P1', blockId: 'b2', samplings: [makeSampling('2026-07-10', { doMorning: '4.3' })] }),
    makePond({ id: 'p4', pondName: 'Unassigned-P1', blockId: null, samplings: [] }),
  ];

  let statusCalls = 0;
  const cache = createEnterprisePondToneCache((pond, tz, date) => {
    statusCalls += 1;
    return getEnterprisePondStatus(pond, tz, date);
  });

  const pressed = [];
  const header = { type: 'View', props: { children: 'controls' } };
  const onPress = (pond) => pressed.push(pond.id);
  const makeGetTone = (tz, day, now) => (pond) => cache.getTone(pond, tz, day, now);

  const props = {
    blocks,
    technicians,
    ponds,
    header,
    emptyMessage: 'No ponds',
    contentBottomPadding: 100,
    getTone: makeGetTone(timeZone, farmDay, asOf),
    onPress,
  };

  // Initial render: all blocks collapsed -> 0 status calls!
  let tree = harness.render(props);
  assert.equal(harness.getInnerRenderCount(), 1);
  assert.equal(statusCalls, 0, 'collapsed blocks must not run getEnterprisePondStatus');

  // Verify technician badge resolution and unassigned block presence.
  const allText = extractText(tree);
  assert.match(allText, /Ayu/);
  assert.match(allText, /Fallback Tech/);
  assert.match(allText, /Unassigned Ponds/);

  // Expand Block 1 -> computes only Block 1's 2 ponds.
  const blockButtons = collectNodes(tree, (n) => n.type === 'TouchableOpacity' && extractText(n).includes('Block '));
  assert.equal(blockButtons.length, 2);
  blockButtons[0].props.onPress();
  tree = harness.render(props, { forceInternalStateUpdate: true });
  assert.equal(harness.getInnerRenderCount(), 2);
  assert.equal(statusCalls, 2, 'expanding Block 1 computes only Block 1 ponds');

  // Expand Block 2 -> computes only Block 2's 1 pond (Block 1 hits cache!).
  const blockButtonsAfter1 = collectNodes(tree, (n) => n.type === 'TouchableOpacity' && extractText(n).includes('Block '));
  blockButtonsAfter1[1].props.onPress();
  tree = harness.render(props, { forceInternalStateUpdate: true });
  assert.equal(harness.getInnerRenderCount(), 3);
  assert.equal(statusCalls, 3, 'expanding Block 2 must not recompute already-expanded Block 1 ponds');

  // Tap a tile and verify onPress works.
  const p1Tile = collectNodes(tree, (n) => n.type === 'TouchableOpacity' && extractText(n) === 'B1-P1')[0];
  assert.ok(p1Tile, 'expanded pond tile should render');
  p1Tile.props.onPress();
  assert.deepEqual(pressed, ['p1']);

  // Simulate 10 modal keystrokes in WaterQualityScreen (parent re-renders with identical memoized props).
  for (let k = 0; k < 10; k += 1) {
    harness.render({ ...props });
  }
  assert.equal(harness.getInnerRenderCount(), 3, 'React.memo must skip re-rendering EnterprisePondGrid on modal keystrokes');
  assert.equal(statusCalls, 3, 'modal keystrokes must trigger 0 getEnterprisePondStatus calls');

  // Collapse and re-expand Block 1 -> hits cache, 0 new status calls.
  const blockButtonsAfter2 = collectNodes(tree, (n) => n.type === 'TouchableOpacity' && extractText(n).includes('Block '));
  blockButtonsAfter2[0].props.onPress();
  tree = harness.render(props, { forceInternalStateUpdate: true });
  const blockButtonsCollapsed = collectNodes(tree, (n) => n.type === 'TouchableOpacity' && extractText(n).includes('Block '));
  blockButtonsCollapsed[0].props.onPress();
  tree = harness.render(props, { forceInternalStateUpdate: true });
  assert.equal(statusCalls, 3, 're-expanding Block 1 should reuse cached risk tones');

  // Verify pre-fix behavior on the unmemoized inner component with an inline getTone:
  // 10 parent re-renders re-run getEnterprisePondStatus on every expanded pond every time.
  let unmemoizedCalls = 0;
  for (let k = 0; k < 10; k += 1) {
    harness.render({
      ...props,
      getTone: (pond) => {
        unmemoizedCalls += 1;
        return getEnterprisePondStatus(pond, timeZone, asOf).risk;
      },
    });
  }
  assert.equal(unmemoizedCalls, 30, 'inline unmemoized getTone defeats React.memo and runs 10x per expanded pond');

  // Simulate midnight rollover -> new getTone function reference causes React.memo re-render & fresh calculation for expanded ponds (3 ponds).
  asOf = new Date('2026-07-10T17:01:00Z');
  farmDay = getFarmDateKey(asOf, timeZone);
  assert.equal(farmDay, '2026-07-11');
  const nextDayProps = { ...props, getTone: makeGetTone(timeZone, farmDay, asOf) };
  tree = harness.render(nextDayProps);
  assert.equal(statusCalls, 6, 'midnight rollover refreshes all 3 expanded ponds exactly once');
});

test('water-quality and feed screens wire memoized props and lazy tone cache into EnterprisePondGrid', () => {
  const waterQualitySource = fs.readFileSync(path.join(root, 'app/(tabs)/water-quality.tsx'), 'utf8');
  const feedSource = fs.readFileSync(path.join(root, 'app/(tabs)/feed.tsx'), 'utf8');

  assert.match(waterQualitySource, /createEnterprisePondToneCache/);
  assert.match(waterQualitySource, /const getEnterprisePondTone = useCallback\(/);
  assert.match(waterQualitySource, /const handleEnterprisePondPress = useCallback\(/);
  assert.match(waterQualitySource, /const waterQualityControls = useMemo\(/);
  assert.match(waterQualitySource, /getTone=\{getEnterprisePondTone\}/);
  assert.match(waterQualitySource, /onPress=\{handleEnterprisePondPress\}/);
  assert.doesNotMatch(waterQualitySource, /getTone=\{\(pond\)\s*=>\s*getEnterprisePondStatus/);

  assert.match(feedSource, /const feedSummary = useMemo\(/);
  assert.match(feedSource, /const getEnterprisePondTone = useCallback\(/);
  assert.match(feedSource, /const getEnterprisePondSubtitle = useCallback\(/);
  assert.match(feedSource, /const handleEnterprisePondPress = useCallback\(/);
  assert.match(feedSource, /getTone=\{getEnterprisePondTone\}/);
  assert.match(feedSource, /getSubtitle=\{getEnterprisePondSubtitle\}/);
  assert.match(feedSource, /onPress=\{handleEnterprisePondPress\}/);
});
