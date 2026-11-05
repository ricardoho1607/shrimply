const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function fixture(failImage = false) {
  const canvases = [], images = [], sizes = [], saves = [];
  let removed = 0;
  const pages = [{ index: 0 }, { index: 1 }, { index: 2 }];
  const element = { style: {}, appendChild() {}, insertAdjacentHTML() {}, querySelectorAll: () => pages, remove() { removed++; } };
  const document = { createElement: () => element, body: { appendChild() {} } };
  class DOMParser { parseFromString() { return { head: { querySelectorAll: () => [] }, body: { innerHTML: '<div class="pdf-page"></div>' } }; } }
  const html2canvas = async (page, options) => {
    const canvas = { width: options.width * options.scale, height: options.height * options.scale,
      toDataURL(type) { assert.equal(type, 'image/png'); assert.ok(this.width > 0 && this.height > 0); return `data:image/png;base64,page${page.index}`; } };
    canvases.push(canvas); return canvas;
  };
  class jsPDF {
    addPage(dimensions, orientation) { sizes.push({ dimensions, orientation }); }
    addImage(...args) { if (failImage) throw Error('PDF image failed'); images.push(args); }
    save(name) { saves.push(name); }
  }
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, 'mobilePdfExport.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function('exports', 'require', 'document', 'DOMParser', code)(mod.exports, name => {
    if (name === 'html2canvas') return { default: html2canvas };
    if (name === 'jspdf') return { jsPDF };
    throw Error(`Unexpected PDF dependency ${name}`);
  }, document, DOMParser);
  return { exportPdf: mod.exports.downloadMobilePdf, canvases, images, sizes, saves, removed: () => removed };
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
