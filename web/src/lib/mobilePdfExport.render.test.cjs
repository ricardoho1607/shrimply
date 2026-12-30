const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function fixture(failImage = false, blockBlob = false) {
  const parsed = [], created = [], revoked = [];
  const URL = {
    createObjectURL(blob) {
      created.push(blob);
      return `blob:test-${created.length}`;
    },
    revokeObjectURL(url) { revoked.push(url); },
  };
  class Image {
    set src(url) { blockBlob ? this.onerror() : this.onload(); }
  }
  const fetch = async url => ({ ok: true, blob: async () => url });
  class FileReader {
    readAsDataURL(url) {
      this.result = 'data:image/png;base64,' + (url.includes('logo') ? 'YQ==' : 'Yg==');
      this.onload();
    }
  }
  const canvases = [], images = [], sizes = [], saves = [], html2canvasOptions = [];
  let removed = 0;
  const pages = [{ index: 0, classList: { contains: name => name === 'pdf-page' } }, { index: 1, classList: { contains: name => name === 'pdf-page' } }, { index: 2, classList: { contains: name => name === 'pdf-page' } }];
  const element = { style: {}, appendChild() {}, insertAdjacentHTML() {}, querySelectorAll: () => pages, remove() { removed++; } };
  const body = { appendChild() {} };
  const document = { createElement: () => element, body };
  class DOMParser { parseFromString(html) { parsed.push(html); return { head: { querySelectorAll: () => [] }, body: { innerHTML: '<div class="pdf-page"></div>' } }; } }
  const html2canvas = async (page, options) => {
    html2canvasOptions.push({ page, options });
    const canvas = { width: options.width * options.scale, height: options.height * options.scale,
      toDataURL(type) { assert.equal(type, 'image/png'); assert.ok(this.width > 0 && this.height > 0); return `data:image/png;base64,page${page.index}`; } };
    canvases.push(canvas); return canvas;
  };
  class jsPDF {
    addPage(dimensions, orientation) { sizes.push({ dimensions, orientation }); }
    addImage(...args) {
      if (failImage) {
        assert.deepEqual(revoked, [], 'images must stay available until rendering finishes');
        throw Error('PDF image failed');
      }
      images.push(args);
    }
    save(name) { saves.push(name); }
  }
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, 'mobilePdfExport.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function('exports', 'require', 'document', 'DOMParser', 'URL', 'Image', 'fetch', 'FileReader', code)(mod.exports, name => {
    if (name === 'html2canvas') return { __esModule: true, default: html2canvas };
    if (name === 'jspdf') return { jsPDF };
    throw Error(`Unexpected PDF dependency ${name}`);
  }, document, DOMParser, URL, Image, fetch, FileReader);
  return { parsed, created, revoked, load: mod.exports.loadMobilePdfBrandAssets, exportPdf: mod.exports.downloadMobilePdf, canvases, images, sizes, saves, removed: () => removed, html2canvasOptions, element, body, pages };
}

test('multi-page PDF exports keep PNG content and page dimensions while releasing every raster canvas', async () => {
  const f = fixture();
  await f.exportPdf({ html: '<html></html>', filename: 'report.pdf', orientation: 'landscape', renderPagesSeparately: true });
  assert.equal(f.canvases.length, 3);
  assert.ok(f.canvases.every(canvas => canvas.width === 0 && canvas.height === 0));
  assert.deepEqual(f.images, [0, 1, 2].map(i => [`data:image/png;base64,page${i}`, 'PNG', 0, 0, 792, 612]));
  assert.deepEqual(f.sizes, [0, 1].map(() => ({ dimensions: [792, 612], orientation: 'landscape' })));
  assert.deepEqual(f.saves, ['report.pdf']); assert.equal(f.removed(), 1);
});

test('PDF failures also release the canvas and temporary document', async () => {
  const f = fixture(true);
  await assert.rejects(f.exportPdf({ html: '<html></html>', filename: 'report.pdf', orientation: 'portrait', renderPagesSeparately: true }), /PDF image failed/);
  assert.equal(f.canvases.length, 1); assert.equal(f.canvases[0].width, 0); assert.equal(f.canvases[0].height, 0);
  assert.equal(f.removed(), 1); assert.equal(f.saves.length, 0);
});

test('default exports render each page at print scale', async () => {
  const f = fixture();
  await f.exportPdf({ html: '<html></html>', filename: 'default.pdf', orientation: 'portrait' });
  assert.equal(f.canvases.length, 3);
  assert.deepEqual(f.images[0], ['data:image/png;base64,page0', 'PNG', 0, 0, 612, 792]);
  assert.deepEqual(f.saves, ['default.pdf']);
});

test('projection PDFs retain A4 paper dimensions', async () => {
  const f = fixture();
  await f.exportPdf({ html: '<html></html>', filename: 'projection.pdf', orientation: 'portrait', paperFormat: 'a4' });
  assert.deepEqual(f.sizes[0], { dimensions: [595.28, 841.89], orientation: 'portrait' });
  assert.deepEqual(f.images[0].slice(1), ['PNG', 0, 0, 595.28, 841.89]);
});

const png = value => `<img src="data:image/png;base64,${value}">`;
const report = {
  html: (png('Yg==') + png('YQ==') + png('Yw==')).repeat(3),
  filename: 'branded.pdf',
  orientation: 'portrait',
};

test('concurrent exports each own two brand URLs and leave unrelated PNGs embedded', async () => {
  const f = fixture();
  await f.load('portrait');
  await Promise.all([f.exportPdf(report), f.exportPdf(report)]);
  assert.equal(f.created.length, 4);
  const urls = f.parsed.flatMap(html => {
    const matches = html.match(/blob:test-\d+/g);
    assert.equal(matches.length, 6);
    assert.equal(html.split(png('Yw==')).length, 4);
    assert.equal(new Set(matches).size, 2);
    return [...new Set(matches)];
  });
  assert.equal(new Set(urls).size, 4);
  assert.deepEqual(f.revoked.sort(), urls.sort());
});

test('failed PDF rendering releases both temporary brand URLs', async () => {
  const f = fixture(true);
  await f.load('portrait');
  await assert.rejects(f.exportPdf(report), /PDF image failed/);
  assert.deepEqual(f.revoked, ['blob:test-1', 'blob:test-2']);
});

test('blocked blob images and single-use assets retain their original sources', async () => {
  const f = fixture(false, true);
  await f.load('portrait');
  await f.exportPdf({ ...report, html: png('YQ==') });
  assert.equal(f.created.length, 0);
  await f.exportPdf(report);
  assert.deepEqual(f.parsed, [png('YQ=='), report.html]);
  assert.deepEqual(f.revoked, ['blob:test-1', 'blob:test-2']);
});

test('multi-page PDF rendering skips cloning the live app DOM and sibling pages on every pass', async () => {
  const f = fixture();
  await f.exportPdf({ html: '<html></html>', filename: 'report.pdf', orientation: 'landscape', renderPagesSeparately: true });
  assert.equal(f.html2canvasOptions.length, 3);
  const { page, options } = f.html2canvasOptions[1];
  assert.equal(typeof options.ignoreElements, 'function');
  const appRoot = { parentElement: f.body, classList: { contains: () => false } };
  assert.equal(options.ignoreElements(appRoot), true, 'live app root sibling should be skipped');
  assert.equal(options.ignoreElements(f.element), false, 'temporary PDF container must stay included');
  assert.equal(options.ignoreElements(page), false, 'current PDF page must stay included');
  assert.equal(options.ignoreElements(f.pages[0]), true, 'previous sibling PDF page should be skipped');
  assert.equal(options.ignoreElements(f.pages[2]), true, 'next sibling PDF page should be skipped');
});
