import type { PdfBrandAssets } from '@/lib/generated/mobileProfitLossReport';

type PdfOrientation = 'portrait' | 'landscape';

interface Html2PdfWorker {
  from: (element: HTMLElement) => Html2PdfWorker;
  set: (options: unknown) => Html2PdfWorker;
  save: () => Promise<void>;
}

type Html2PdfFactory = () => Html2PdfWorker;

// jsPDF 4.2.1 dispatches addImage through this.processRGBA synchronously.
// Keep its page placement and resource handling, but supply the already
// deflated RGB stream for this call only. Recheck the hook on upgrades.
const preparePage = async (pdf: import('jspdf').jsPDF, canvas: HTMLCanvasElement) => {
  if (typeof CompressionStream !== 'function' || !('processRGBA' in pdf)
    || typeof pdf.processRGBA !== 'function') return null;

  try {
    const { width, height } = canvas;
    const pixels = canvas.getContext('2d')?.getImageData(0, 0, width, height);
    if (!pixels) return null;
    const { data } = pixels;
    // getImageData returns a private copy. Pack RGB into its front, always
    // behind the read position. The original canvas stays intact for PNG.
    const rgb = new Uint8Array(data.buffer, data.byteOffset, width * height * 3);
    for (let i = 0, j = 0; i < data.length; i += 4) {
      if (data[i + 3] !== 255) return null;
      rgb[j++] = data[i];
      rgb[j++] = data[i + 1];
      rgb[j++] = data[i + 2];
    }

    // Enqueue the view directly so a Blob does not copy the page again.
    const stream = new ReadableStream<BufferSource>({
      start(controller) {
        controller.enqueue(rgb);
        controller.close();
      },
    }).pipeThrough(new CompressionStream('deflate'));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    const chunks: string[] = [];
    for (let i = 0; i < bytes.length; i += 8192) {
      chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
    }
    const compressed = chunks.join('');
    const page: import('jspdf').jsPDF = Object.create(pdf, {
      processRGBA: {
        value: (_pixels: ImageData, index: number, alias: string) => ({
          index, alias, width, height, data: compressed,
          colorSpace: 'DeviceRGB', bitsPerComponent: 8, filter: 'FlateDecode',
        }),
      },
    });
    return { page, pixels };
  } catch {
    // Canvas readback or native compression failed before any PDF writes.
    return null;
  }
};

const assetCache = new Map<string, Promise<string>>();

// Only the three bundled brand assets loaded below can be reused.
const brandImages = new Map<string, Blob>();

const assetToBase64 = (url: string): Promise<string> => {
  const cached = assetCache.get(url);
  if (cached) return cached;

  const request = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`Unable to load PDF asset: ${url}`);
      return response.blob();
    })
    .then((blob) => new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = String(reader.result).split(',')[1] || '';
        if (base64) brandImages.set(` src="data:image/png;base64,${base64}"`, blob);
        resolve(base64);
      };
      reader.onerror = () => reject(reader.error || new Error(`Unable to read PDF asset: ${url}`));
      reader.readAsDataURL(blob);
    }))
    .catch((error) => {
      // A dropped connection must not poison every later export in this tab.
      assetCache.delete(url);
      throw error;
    });

  assetCache.set(url, request);
  return request;
};

export const loadMobilePdfBrandAssets = async (orientation: PdfOrientation): Promise<PdfBrandAssets> => {
  const background = orientation === 'landscape'
    ? '/pdf/shrimply-pdf-background.png'
    : '/pdf/shrimply-pdf-background-portrait.png';
  const [backgroundBase64, logoBase64] = await Promise.all([
    assetToBase64(background),
    assetToBase64('/pdf/shrimply-logo.png'),
  ]);
  return { backgroundBase64, logoBase64 };
};

const renderMobilePdf = async ({
  html,
  filename,
  orientation,
  compress = true,
  preserveTemplateScale = true,
  renderPagesSeparately = true,
  paperFormat = 'letter',
}: {
  html: string;
  filename: string;
  orientation: PdfOrientation;
  compress?: boolean;
  preserveTemplateScale?: boolean;
  renderPagesSeparately?: boolean;
  paperFormat?: 'letter' | 'a4';
}) => {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const physicalWidth = paperFormat === 'a4'
    ? (orientation === 'landscape' ? 841.89 : 595.28)
    : orientation === 'landscape' ? 792 : 612;
  const pageWidth = preserveTemplateScale ? physicalWidth * 4 / 3 : physicalWidth;
  const physicalHeight = paperFormat === 'a4'
    ? (orientation === 'landscape' ? 595.28 : 841.89)
    : orientation === 'landscape' ? 612 : 792;
  const pageHeight = preserveTemplateScale ? physicalHeight * 4 / 3 : physicalHeight;
  const element = document.createElement('div');
  element.className = `mobile-pdf-document ${parsed.body.className}`;
  element.style.width = `${pageWidth}px`;
  element.style.height = 'auto';
  element.style.overflow = 'visible';
  parsed.head.querySelectorAll('style').forEach((sourceStyle) => {
    const style = document.createElement('style');
    style.textContent = (sourceStyle.textContent || '')
      .replace(/\bhtml\s*,\s*body\b/g, '.mobile-pdf-document')
      .replace(/\bbody\b(?=\s*\{)/g, '.mobile-pdf-document')
      .replace(/\bhtml\b(?=\s*\{)/g, '.mobile-pdf-document');
    element.appendChild(style);
  });
  const pageDimensions = document.createElement('style');
  pageDimensions.textContent = `
    .mobile-pdf-document {
      width: ${pageWidth}px !important;
      height: auto !important;
      min-height: 0 !important;
      overflow: visible !important;
    }
    .mobile-pdf-document .pdf-page {
      width: ${pageWidth}px !important;
      height: ${pageHeight}px !important;
      min-height: ${pageHeight}px !important;
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
  `;
  element.appendChild(pageDimensions);
  element.insertAdjacentHTML('beforeend', parsed.body.innerHTML);
  document.body.appendChild(element);

  try {
    if (renderPagesSeparately) {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      const pages = Array.from(element.querySelectorAll<HTMLElement>('.pdf-page'));
      if (!pages.length) throw new Error('No report pages to export.');
      const pdf = new jsPDF({ compress, unit: 'pt', format: [physicalWidth, physicalHeight], orientation });
      for (const [index, page] of pages.entries()) {
        // Skip cloning the live app DOM and sibling PDF pages on every page pass
        // so multi-page exports scale O(P) instead of O(P^2) + P * app DOM.
        const ignoreElements = (node: Element) =>
          (node !== element && node.parentElement === document.body)
          || (node !== page && Boolean(node.classList?.contains('pdf-page')));
        const canvas = await html2canvas(page, { scale: 3, useCORS: true, backgroundColor: '#fff', width: pageWidth, height: pageHeight, windowWidth: pageWidth, ignoreElements });
        try {
          if (index) pdf.addPage([physicalWidth, physicalHeight], orientation);
          const prepared = compress && jsPDF.version === '4.2.1' && await preparePage(pdf, canvas);
          if (prepared) {
            prepared.page.addImage(prepared.pixels, 'RGBA', 0, 0, physicalWidth, physicalHeight, `page-${index}`);
          } else {
            pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, physicalWidth, physicalHeight);
          }
        } finally {
          // jsPDF has consumed the image synchronously. Release the large 3x
          // bitmap before rendering the next page, including on export errors.
          canvas.width = 0;
          canvas.height = 0;
        }
      }
      pdf.save(filename);
      return;
    }
    const html2pdf = ((await import('html2pdf.js')) as { default: Html2PdfFactory }).default;
    await html2pdf().from(element).set({
      margin: [0, 0, 0, 0],
      filename,
      image: { type: 'png' },
      html2canvas: {
        scale: 3,
        useCORS: true,
        backgroundColor: null,
        width: pageWidth,
        windowWidth: pageWidth,
      },
      jsPDF: {
        compress,
        unit: 'pt',
        format: [physicalWidth, physicalHeight],
        orientation,
      },
      pagebreak: { mode: [] },
    }).save();
  } finally {
    element.remove();
  }
};

// Avoid parsing and serializing the same large PNG on every page. Each
// export owns its URLs until the renderer has finished cloning the document.
export const downloadMobilePdf = async (options: Parameters<typeof renderMobilePdf>[0]) => {
  let { html } = options;
  const urls: string[] = [];
  try {
    if (typeof URL.createObjectURL === 'function' && typeof URL.revokeObjectURL === 'function') {
      for (const [source, blob] of brandImages) {
        const parts = html.split(source);
        if (parts.length < 3) continue;
        try {
          const url = URL.createObjectURL(blob);
          urls.push(url);
          const allowed = await new Promise<boolean>((resolve) => {
            const image = new Image();
            image.onload = () => resolve(true);
            image.onerror = () => resolve(false);
            image.src = url;
          });
          if (allowed) html = parts.join(` src="${url}"`);
        } catch {
          // Keep the embedded PNG if blob images are unsupported or blocked by CSP.
        }
      }
    }
    await renderMobilePdf({ ...options, html });
  } finally {
    for (const url of urls) URL.revokeObjectURL(url);
  }
};
