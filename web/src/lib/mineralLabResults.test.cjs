const ts = require('typescript');
const { readFeatureSource } = require('../../../scripts/read-feature-source.cjs');
const path = require('node:path');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(readFeatureSource(filename), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText, filename);
const test = require('node:test');
const assert = require('node:assert/strict');
const { selectMineralLabReports } = require('./mineralLabResults.ts');
const { dailyOperationsTranslations } = require('../../../shared/dailyOperationsI18n.ts');
const report = { id: 'report-1', status: 'confirmed', entryMode: 'manual', reportType: 'combined', sampleDate: '2026-09-08', pondResults: [{ pondId: 'a1', pondCode: 'A1', waterQuality: { phosphate: 0, hardnessCa: 200 } }, { pondId: 'a2', pondCode: 'A2' }, { pondId: 'private', pondCode: 'Private' }] };
const ponds = [{ id: 'a1', blockName: 'A' }, { id: 'a2', blockName: 'B' }];
test('mineral results retain selected date, block and accessible pond scope for export', () => {
  const selected = selectMineralLabReports([report], ponds, '2026-09-08', 'A');
  assert.equal(selected.length, 1);
  assert.equal(selected[0].reportType, 'water_quality');
  assert.deepEqual(selected[0].pondResults, [report.pondResults[0]]);
  assert.equal(selected[0].pondResults[0].waterQuality.phosphate, 0);
  assert.equal(report.pondResults.length, 3);
  assert.equal(selectMineralLabReports([report], ponds, '2026-09-07', 'all').length, 0);
  assert.equal(selectMineralLabReports([report], [], '2026-09-08', 'all').length, 0);
});
test('only confirmed manual mineral reports are offered, including legacy manual records', () => {
  const reports = [report, { ...report, id: 'draft', status: 'draft' }, { ...report, id: 'upload', entryMode: 'pdf_upload' }, { ...report, id: 'plankton', reportType: 'plankton' }, { ...report, id: 'legacy', entryMode: undefined, reportType: undefined }];
  assert.deepEqual(selectMineralLabReports(reports, ponds, '2026-09-08', 'all').map(report => report.id), ['report-1', 'legacy']);
});
test('Daily Operations offers the mineral tab with report permissions and retains the existing report tabs', () => {
  const page = readFeatureSource(path.join(__dirname, '../app/dashboard/reports/daily-operations/page.tsx'));
  assert.match(page, /key: 'mineral'.*copy.mineralLabResults/);
  assert.match(page, /ponds=\{accessiblePonds\}/);
  assert.match(page, /canExport=\{canExportReports\}/);
  assert.match(page, /key: 'sipon'/);
  assert.match(page, /key: 'water'/);
  const component = readFeatureSource(path.join(__dirname, '../components/MineralLabResults.tsx'));
  assert.match(component, /if \(!canExport \|\| exporting \|\| !selected\) return/);
  assert.match(component, /generateManualLabReportHTML\(selected, assets\)/);
  const water = readFeatureSource(path.join(__dirname, '../app/dashboard/water/page.tsx'));
  assert.match(water, /'manual' && report.reportType === 'plankton'/);
});
test('mortality title is consistent in the UI and PDF in every supported language', () => {
  assert.equal(dailyOperationsTranslations.en.dailySipon, 'Mortality Report');
  assert.equal(dailyOperationsTranslations.en.dailySiponReport, 'Mortality Report');
  for (const copy of Object.values(dailyOperationsTranslations)) {
    assert.equal(copy.dailySipon, copy.dailySiponReport);
    assert.ok(copy.mineralLabResults && copy.downloadMineralPdf && copy.noMineralReports);
  }
});

// Run the component and its real scoped subscription with controllable Firestore delivery.
function mineralScreen() {
  const slots = [], listeners = [], downloads = [], ref = {};
  let cursor, tree, selection;
  const browser = { onLine: true };
  const props = { companyId: 'farm', ponds, reportDate: report.sampleDate, selectedBlock: 'all',
    canExport: true, onSelectedReportChange: value => { selection = value; } };
  const hooks = {
    forwardRef: fn => fn,
    useSyncExternalStore: (_, read) => read(),
    useImperativeHandle: (target, create) => { target.current = create(); },
    useRef(value) { return slots[cursor++] ||= { current: value }; },
    useState(value) {
      const slot = hooks.useRef(value);
      return [slot.current, next => { slot.current = next; }];
    },
    useMemo(fn, deps) {
      const i = cursor++, old = slots[i];
      if (!old || deps.some((v, j) => v !== old.deps[j])) slots[i] = { deps, value: fn() };
      return slots[i].value;
    },
    useCallback(fn, deps) { return hooks.useMemo(() => fn, deps); },
    useEffect(fn, deps) {
      const i = cursor++, old = slots[i];
      if (!old || deps.some((v, j) => v !== old.deps[j])) {
        old?.cleanup?.();
        slots[i] = { deps, cleanup: fn() };
      }
    },
  };
  hooks.useLayoutEffect = hooks.useEffect;
  const sdk = {
    collection: (_, ...parts) => parts.join('/'),
    query: (name, ...constraints) => ({ name, constraints }),
    where: (...args) => args, orderBy: (...args) => args,
    onSnapshot(query, options, next, fail) {
      const listener = { query, options, next, fail };
      listeners.push(listener);
      return () => { listener.stopped = true; };
    },
  };
  const modules = {
    react: hooks, 'react/jsx-runtime': require('react/jsx-runtime'), 'firebase/firestore': sdk,
    '@/lib/firebase': {}, 'lucide-react': { Loader2: 'loader' }, '@/lib/appDialogs': {},
    '@/lib/mineralLabResults': { selectMineralLabReports },
    '@/contexts/LanguageContext': { useLanguage: () => ({ currentLanguage: 'en' }) },
    '@/lib/manualLabColumns': { getManualLabColumns: () => [] },
    '../../../shared/dailyOperationsI18n': { dailyOperationsTranslations },
    '@/lib/manualLabReport': { generateManualLabReportHTML: value => value },
    '@/lib/mobilePdfExport': { loadMobilePdfBrandAssets: async () => ({}), downloadMobilePdf: value => downloads.push(value) },
  };
  function load(fileName) {
    const js = ts.transpileModule(readFeatureSource(path.join(__dirname, fileName)), { fileName,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    const exports = {};
    new Function('require', 'exports', 'navigator', js)(name => modules[name], exports, browser);
    return exports;
  }
  modules['@/hooks/useScopedSnapshot'] = load('../hooks/useScopedSnapshot.ts');
  const screen = load('../components/MineralLabResults.tsx').default;
  function render(changes) {
    cursor = 0;
    tree = screen(Object.assign(props, changes), ref);
    assert.equal(selection, ref.current.selectedReport);
    return selection;
  }
  function emit(records, metadata = {}, listener = listeners.at(-1)) {
    listener.next({ docs: records.map(data => ({ id: data.id, data: () => data })), metadata });
    return render();
  }
  render();
  return { browser, listeners, downloads, render, emit, get tree() { return tree; }, exportPdf: () => ref.current.exportPdf(),
    unmount: () => slots.forEach(slot => slot.cleanup?.()) };
}

test('daily query returns six of 2190 documents, retaining legacy suffixes and descending ties', () => {
  const ui = mineralScreen();
  const { query, options } = ui.listeners[0];
  assert.equal(query.name, 'companies/farm/labReports');
  assert.equal(options.includeMetadataChanges, true);
  const [lower, upper, order] = query.constraints;
  assert.deepEqual(order, ['sampleDate', 'desc']);
  assert.deepEqual(lower, ['sampleDate', '>=', report.sampleDate]);
  assert.deepEqual(upper.slice(0, 2), ['sampleDate', '<']);
  const history = Array.from({ length: 365 }, (_, day) => {
    const date = new Date(Date.UTC(2026, 0, day + 1)).toISOString().slice(0, 10);
    return ['', '', 'T01:00Z', ' 08:00', 'T12:00+08:00', 'T12:00+08:00'].map((suffix, i) =>
      ({ ...report, id: date + i, sampleDate: date + suffix, entryMode: undefined }));
  }).flat();
  history.sort((a, b) => a.sampleDate === b.sampleDate ? b.id.localeCompare(a.id) : a.sampleDate < b.sampleDate ? 1 : -1);
  const matches = history.filter(row => row.sampleDate >= lower[2] && row.sampleDate < upper[2]);
  assert.equal(history.length, 2190);
  assert.equal(matches.length, 6);
  assert.deepEqual(ui.emit(matches), selectMineralLabReports(history, ponds, report.sampleDate, 'all')[0]);
  const select = ui.tree.props.children[0].props.children.props.children.find(child => child.type === 'select');
  select.props.onChange({ target: { value: matches[1].id } });
  assert.equal(ui.render({ selectedBlock: 'B' }).id, matches[1].id);
  assert.equal(ui.render().pondResults.length, 1);
  assert.equal(ui.listeners.length, 1);
  assert.equal(ui.emit(Array.from({ length: 10000 }, (_, i) => ({ ...report, id: String(i) }))).id, '0');
});

test('cache, pending writes, empty snapshots and failures cannot produce premature exports', async () => {
  const ui = mineralScreen();
  assert.equal(ui.render(), null);
  await ui.exportPdf();
  assert.equal(ui.emit([], { fromCache: true }), null);
  assert.equal(ui.emit([report], { fromCache: true }), null);
  assert.match(JSON.stringify(ui.tree), /A1/);
  await ui.exportPdf();
  assert.equal(ui.emit([report], { hasPendingWrites: true }), null);
  assert.equal(ui.emit([report]).id, report.id);
  assert.equal(ui.render({ canExport: false }), null);
  await ui.exportPdf();
  ui.render({ canExport: true });
  assert.equal(ui.emit([]).status, 'draft');
  await ui.exportPdf();
  assert.equal(ui.downloads[0].html.status, 'draft');
  assert.equal(ui.render({ ponds: [] }), null);
  ui.listeners[0].fail(new Error('permission denied'));
  assert.equal(ui.render({ ponds }), null);
  await ui.exportPdf();
  assert.equal(ui.downloads.length, 1);
});

test('late, dropped and superseded reads never restore a previous PDF or selection', async () => {
  const ui = mineralScreen();
  ui.emit([report]);
  const pending = ui.exportPdf();
  assert.equal(ui.render({ reportDate: '2026-09-09' }), null);
  await pending;
  assert.equal(ui.render({ reportDate: report.sampleDate }), null);
  assert.equal(ui.emit([report], {}, ui.listeners[0]), null);
  assert.equal(ui.render({ companyId: 'other' }), null);
  assert.equal(ui.emit([report], {}, ui.listeners[2]), null);
  assert.equal(ui.listeners[3].query.name, 'companies/other/labReports');
  await ui.exportPdf();
  assert.equal(ui.downloads.length, 0);
  ui.emit([{ ...report, id: 'other' }]);
  await ui.exportPdf();
  assert.equal(ui.downloads[0].html.id, 'other');
  ui.unmount();
  assert.ok(ui.listeners.every(listener => listener.stopped));
});

test('offline exports use the current cached report or empty worksheet and wait again on reconnect', async () => {
  const ui = mineralScreen();
  ui.browser.onLine = false;
  assert.equal(ui.render(), null);
  await ui.exportPdf();
  assert.equal(ui.emit([report], { fromCache: true }).id, report.id);
  const firstBlock = ui.exportPdf();
  ui.render({ selectedBlock: 'B' });
  await firstBlock;
  ui.render();
  assert.equal(ui.downloads.length, 0);
  await ui.exportPdf();
  assert.deepEqual(ui.downloads[0].html.pondResults, [report.pondResults[1]]);
  assert.equal(ui.emit([report], { fromCache: true, hasPendingWrites: true }), null);
  await ui.exportPdf();
  assert.equal(ui.render({ reportDate: '2026-09-09' }), null);
  await ui.exportPdf();
  assert.equal(ui.emit([], { fromCache: true }).status, 'draft');
  await ui.exportPdf();
  assert.equal(ui.downloads.length, 2);
  assert.equal(ui.downloads[1].html.sampleDate, '2026-09-09');
  assert.deepEqual(ui.downloads[1].html.pondResults.map(row => row.pondId), ['a2']);
  const pending = ui.exportPdf();
  ui.browser.onLine = true;
  assert.equal(ui.render(), null);
  await pending;
  assert.equal(ui.downloads.length, 2);
  assert.equal(ui.emit([{ ...report, sampleDate: '2026-09-09' }]).id, report.id);
});

test('changes to accessible ponds, export permission and unmount cancel a cached PDF in preparation', async () => {
  const ui = mineralScreen();
  ui.browser.onLine = false;
  ui.emit([report], { fromCache: true });
  const oldAccess = ui.exportPdf();
  ui.render({ ponds: [ponds[0]] });
  await oldAccess;
  const beforeRevocation = ui.exportPdf();
  ui.render({ canExport: false });
  await beforeRevocation;
  ui.render({ canExport: true });
  const beforeSwitch = ui.exportPdf();
  ui.unmount();
  await beforeSwitch;
  assert.equal(ui.downloads.length, 0);
});
