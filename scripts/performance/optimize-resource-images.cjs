// Regenerate with: node scripts/performance/optimize-resource-images.cjs
// Keep original URLs for existing links and crawlers. Browsers use responsive WebP.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('../../web/node_modules/sharp');
const root = path.resolve(__dirname, '../../web/public/resources');
const assetsDir = path.resolve(__dirname, '../../web/public/assets');
const WEBP_REENCODE_THRESHOLD_BYTES = 100 * 1024;

(async () => {
  const out = path.join(root, 'optimized');
  await fs.mkdir(out, { recursive: true });
  const manifest = {};
  for (const name of (await fs.readdir(path.join(root, 'images'))).sort()) {
    const isRaster = /\.(png|jpe?g)$/i.test(name);
    const isWebp = /\.webp$/i.test(name);
    if (!isRaster && !isWebp) continue;
    const input = path.join(root, 'images', name);
    const stat = await fs.stat(input);
    const meta = await sharp(input).metadata();
    const widths = [...new Set([480, 960, 1600].map(w => Math.min(w, meta.width)))];
    const reencodeFull = isRaster || stat.size > WEBP_REENCODE_THRESHOLD_BYTES;
    const variants = [];
    for (const width of widths) {
      if (!reencodeFull && width === meta.width) {
        variants.push(`/resources/images/${name} ${width}w`);
        continue;
      }
      const filename = `${path.parse(name).name}-${width}.webp`;
      await sharp(input).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(path.join(out, filename));
      variants.push(`/resources/optimized/${filename} ${width}w`);
    }
    manifest[`/resources/images/${name}`] = variants.join(', ');
  }
  await fs.writeFile(path.resolve(__dirname, '../../web/src/data/resourceImages.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Optimized ${Object.keys(manifest).length} resource images`);

  let pondCount = 0;
  for (const name of (await fs.readdir(assetsDir)).sort()) {
    if (!/^pond-[a-z]+\.webp$/i.test(name)) continue;
    const input = path.join(assetsDir, name);
    const meta = await sharp(input).metadata();
    for (const width of [480, 960]) {
      if (meta.width <= width) continue;
      const filename = `${path.parse(name).name}-${width}.webp`;
      await sharp(input).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(path.join(assetsDir, filename));
    }
    pondCount += 1;
  }
  console.log(`Generated responsive variants for ${pondCount} pond marketing assets`);
})().catch(e => { console.error(e); process.exit(1); });
