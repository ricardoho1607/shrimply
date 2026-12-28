const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const { inflateSync } = require('node:zlib');
const { jsPDF } = require('jspdf');
const ts = require('typescript');

const code = ts.transpileModule(fs.readFileSync(`${__dirname}/mobilePdfExport.ts`, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

async function render({ alpha = 255, stream = CompressionStream, compress = true, readError = false, version = jsPDF.version } = {}) {
  const pages = Array.isArray(alpha) ? alpha : [alpha, alpha];
  const element = {
    style: {}, appendChild() {}, insertAdjacentHTML() {}, remove() {},
    querySelectorAll: () => pages.map((_, i) => i + 1),
  };
  const document = { createElement: () => element, body: { appendChild() {} } };
  class DOMParser {
    parseFromString() { return { head: { querySelectorAll: () => [] }, body: { innerHTML: '' } }; }
  }
  const png = [];
  const html2canvas = async n => ({
    width: 2, height: 1,
    getContext: () => ({
      getImageData() {
        if (readError) throw Error('read failed');
        return { width: 2, height: 1, data: new Uint8ClampedArray([0, 128, 255, 255, 3, 4, n, pages[n - 1]]) };
      },
    }),
    toDataURL(type) {
      assert.equal(type, 'image/png');
      png.push(n);
      return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    },
  });
  let output;
  function Pdf(options) {
    const pdf = new jsPDF(options);
    const processor = pdf.processRGBA;
    pdf.save = () => {
      assert.equal(pdf.processRGBA, processor);
      assert.equal(pdf.getNumberOfPages(), pages.length);
      output = pdf.output();
    };
    return pdf;
  }
  Pdf.version = version;
  const mod = {};
  new Function('exports', 'require', 'DOMParser', 'document', 'CompressionStream', code)(
    mod, name => name === 'jspdf' ? { jsPDF: Pdf } : { default: html2canvas }, DOMParser, document, stream,
  );
  await mod.downloadMobilePdf({ html: '', filename: 'test.pdf', orientation: 'portrait', compress });
  return { output, png };
}

function checkRgb(image, page) {
  const [header, body] = image.split('stream\n');
  assert.match(header, /\/Width 2\s+\/Height 1/);
  assert.match(header, /\/ColorSpace \/DeviceRGB/);
  assert.match(header, /\/BitsPerComponent 8/);
  assert.match(header, /\/Filter \/FlateDecode/);
  const length = Number(header.match(/\/Length (\d+)/)[1]);
  const rgb = inflateSync(Buffer.from(body.slice(0, length), 'latin1'));
  assert.deepEqual([...rgb], [0, 128, 255, 3, 4, page]);
}

test('jsPDF embeds distinct lossless RGB streams in page order without changing its processor', async () => {
  const { output, png } = await render();
  assert.deepEqual(png, []);
  const images = output.split('/Subtype /Image').slice(1);
  assert.equal(images.length, 2);
  images.forEach((image, index) => checkRgb(image, index + 1));
});

test('transparent pixels, disabled compression and unavailable or failed native APIs use PNG', async () => {
  class BrokenStream {
    constructor() { return new TransformStream({ transform() { throw Error('deflate failed'); } }); }
  }
  for (const options of [{ alpha: 254 }, { compress: false }, { stream: null }, { stream: BrokenStream }, { readError: true }]) {
    const { png } = await render(options);
    assert.deepEqual(png, [1, 2]);
  }
});

test('an unverified jsPDF version keeps every page on PNG', async () => {
  const { png } = await render({ version: '4.2.2' });
  assert.deepEqual(png, [1, 2]);
});

test('an alpha page between native pages keeps distinct image resources in order', async () => {
  const { output, png } = await render({ alpha: [255, 254, 255] });
  assert.deepEqual(png, [2]);
  const images = output.split('/Subtype /Image').slice(1);
  assert.deepEqual(images.map(image => Number(image.match(/\/Width (\d+)/)[1])), [2, 1, 2]);
  checkRgb(images[0], 1);
  checkRgb(images[2], 3);
});
