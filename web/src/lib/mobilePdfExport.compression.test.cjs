const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const { inflateSync } = require('node:zlib');
const { jsPDF } = require('jspdf');
const ts = require('typescript');

const code = ts.transpileModule(fs.readFileSync(`${__dirname}/mobilePdfExport.ts`, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

async function render({ alpha = 255, stream = CompressionStream, compress = true, readError = false } = {}) {
  const element = {
    style: {}, appendChild() {}, insertAdjacentHTML() {}, remove() {},
    querySelectorAll: () => [1, 2],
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
        return { width: 2, height: 1, data: new Uint8ClampedArray([0, 128, 255, 255, 3, 4, n, alpha]) };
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
      assert.equal(pdf.getNumberOfPages(), 2);
      output = pdf.output();
    };
    return pdf;
  }
  Pdf.version = jsPDF.version;
  const mod = {};
  new Function('exports', 'require', 'DOMParser', 'document', 'CompressionStream', code)(
    mod, name => name === 'jspdf' ? { jsPDF: Pdf } : { default: html2canvas }, DOMParser, document, stream,
  );
  await mod.downloadMobilePdf({ html: '', filename: 'test.pdf', orientation: 'portrait', compress });
  return { output, png };
}

test('jsPDF embeds distinct lossless RGB streams in page order without changing its processor', async () => {
  const { output, png } = await render();
  assert.deepEqual(png, []);
  const images = output.split('/Subtype /Image').slice(1);
  assert.equal(images.length, 2);
  images.forEach((image, index) => {
    const [header, body] = image.split('stream\n');
    assert.match(header, /\/Width 2\s+\/Height 1/);
    assert.match(header, /\/ColorSpace \/DeviceRGB/);
    assert.match(header, /\/BitsPerComponent 8/);
    assert.match(header, /\/Filter \/FlateDecode/);
    const length = Number(header.match(/\/Length (\d+)/)[1]);
    const rgb = inflateSync(Buffer.from(body.slice(0, length), 'latin1'));
    assert.deepEqual([...rgb], [0, 128, 255, 3, 4, index + 1]);
  });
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
