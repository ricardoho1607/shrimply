#!/usr/bin/env node

const path = require("node:path");
const fs = require("node:fs");

let sharp;
try {
  sharp = require("sharp");
} catch {
  console.error("sharp is required. Load the Codex workspace dependencies and set NODE_PATH to their node_modules directory.");
  process.exit(1);
}

const argv = process.argv.slice(2);
const options = {
  headline: "",
  subtext: "",
  cta: "",
  website: "SHRIMPLYTECH.COM",
  format: "portrait",
  media: [],
  output: "",
};

for (let i = 0; i < argv.length; i += 1) {
  const key = argv[i];
  const value = argv[i + 1];
  if (key === "--media") {
    options.media.push(value);
    i += 1;
  } else if (["--headline", "--subtext", "--cta", "--website", "--format", "--output"].includes(key)) {
    options[key.slice(2)] = value;
    i += 1;
  }
}

const formats = {
  portrait: {
    width: 1080, height: 1350, footerY: 1165, footerHeight: 185,
    headlineX: 68, headlineY: 182, headlineGap: 80, headlineBase: 69,
    subtextX: 72, subtextY: 355, subtextGap: 40, subtextSize: 28,
    ruleX: 72, ruleY: 432, logoWidth: 260, logoTop: 55, logoRight: 65,
    ctaX: 70, ctaY: 1225, ctaSize: 28, websiteX: 72, websiteY: 1293, websiteSize: 21,
    badgeWidth: 230, badgeTop: 1210, badgeRight: 68,
    waveTop: 462,
  },
  story: {
    width: 1080, height: 1920, footerY: 1640, footerHeight: 280,
    headlineX: 68, headlineY: 210, headlineGap: 82, headlineBase: 69,
    subtextX: 72, subtextY: 400, subtextGap: 42, subtextSize: 29,
    ruleX: 72, ruleY: 495, logoWidth: 260, logoTop: 62, logoRight: 65,
    ctaX: 70, ctaY: 1735, ctaSize: 31, websiteX: 72, websiteY: 1825, websiteSize: 22,
    badgeWidth: 255, badgeTop: 1720, badgeRight: 68,
    waveTop: 545,
  },
  landscape: {
    width: 1200, height: 628, footerY: 500, footerHeight: 128,
    headlineX: 58, headlineY: 138, headlineGap: 58, headlineBase: 50,
    subtextX: 62, subtextY: 285, subtextGap: 32, subtextSize: 23,
    ruleX: 62, ruleY: 350, logoWidth: 215, logoTop: 30, logoRight: 45,
    ctaX: 58, ctaY: 548, ctaSize: 22, websiteX: 60, websiteY: 594, websiteSize: 15,
    badgeWidth: 190, badgeTop: 529, badgeRight: 48,
    waveTop: 375,
  },
};

if (!formats[options.format]) {
  console.error("--format must be portrait, story, or landscape.");
  process.exit(1);
}

if (!options.headline || !options.subtext || !options.cta || !options.output || options.media.length < 1 || options.media.length > 3) {
  console.error("Required: --headline, --subtext, --cta, optional --format, 1-3 repeated --media values, and --output.");
  process.exit(1);
}

for (const file of options.media) {
  if (!file || !fs.existsSync(file)) {
    console.error(`Media file not found: ${file}`);
    process.exit(1);
  }
}

const skillRoot = path.resolve(__dirname, "..");
const logoPath = path.join(skillRoot, "assets", "shrimply-logo.png");
const badgePath = path.join(skillRoot, "assets", "google-play-badge.png");

function xml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function splitTwo(value) {
  return value.split("|").map((part) => part.trim()).filter(Boolean).slice(0, 2);
}

async function roundedMedia(file, width, height) {
  const metadata = await sharp(file).metadata();
  const aspect = metadata.width / metadata.height;
  const fit = aspect < 0.78 ? "contain" : "cover";
  const resized = await sharp(file)
    .resize(width, height, { fit, position: "centre", background: "#FFFFFF" })
    .png()
    .toBuffer();
  const mask = Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" rx="22" fill="#fff"/></svg>`);
  return sharp(resized).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
}

function mediaLayout(count, format) {
  if (format === "story") {
    if (count === 1) return [{ x: 230, y: 605, width: 620, height: 900 }];
    if (count === 2) return [
      { x: 145, y: 675, width: 350, height: 760 },
      { x: 585, y: 675, width: 350, height: 760 },
    ];
    return [
      { x: 70, y: 690, width: 300, height: 680 },
      { x: 390, y: 690, width: 300, height: 680 },
      { x: 710, y: 690, width: 300, height: 680 },
    ];
  }
  if (format === "landscape") {
    if (count === 1) return [{ x: 755, y: 125, width: 220, height: 350 }];
    if (count === 2) return [
      { x: 690, y: 135, width: 190, height: 335 },
      { x: 930, y: 135, width: 190, height: 335 },
    ];
    return [
      { x: 625, y: 135, width: 165, height: 330 },
      { x: 815, y: 135, width: 165, height: 330 },
      { x: 1005, y: 135, width: 165, height: 330 },
    ];
  }
  if (count === 1) return [{ x: 160, y: 505, width: 760, height: 585 }];
  if (count === 2) return [
    { x: 115, y: 505, width: 390, height: 585 },
    { x: 575, y: 505, width: 390, height: 585 },
  ];
  return [
    { x: 80, y: 505, width: 270, height: 585 },
    { x: 405, y: 505, width: 270, height: 585 },
    { x: 730, y: 505, width: 270, height: 585 },
  ];
}

(async () => {
  const design = formats[options.format];
  const headline = splitTwo(options.headline);
  const subtext = splitTwo(options.subtext);
  const layout = mediaLayout(options.media.length, options.format);
  const mediaBuffers = await Promise.all(options.media.map((file, index) => roundedMedia(file, layout[index].width, layout[index].height)));
  const logo = await sharp(logoPath).trim({ threshold: 10 }).resize({ width: design.logoWidth }).png().toBuffer();
  const logoMeta = await sharp(logo).metadata();
  const badge = await sharp(badgePath).resize({ width: design.badgeWidth }).png().toBuffer();
  const badgeMeta = await sharp(badge).metadata();

  const maxHeadlineLength = Math.max(...headline.map((line) => line.length));
  const headlineSize = Math.max(38, design.headlineBase - (maxHeadlineLength > 24 ? 11 : maxHeadlineLength > 20 ? 5 : 0));
  const firstHeadline = xml(headline[0] || "");
  const secondHeadline = xml(headline[1] || "");
  const firstSubtext = xml(subtext[0] || "");
  const secondSubtext = xml(subtext[1] || "");

  const background = Buffer.from(`<svg width="${design.width}" height="${design.height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8FBFC"/><stop offset="1" stop-color="#E6F2F7"/></linearGradient>
      <linearGradient id="footer" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#081F2E"/><stop offset="1" stop-color="#0F4C75"/></linearGradient>
      <filter id="shadow" x="-25%" y="-20%" width="150%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#0B2A3D" flood-opacity="0.18"/></filter>
    </defs>
    <rect width="${design.width}" height="${design.height}" fill="url(#bg)"/>
    <circle cx="${design.width - 150}" cy="${options.format === "story" ? 370 : options.format === "landscape" ? 210 : 310}" r="${options.format === "story" ? 330 : 270}" fill="#BBE1FA" fill-opacity="0.33"/>
    <path d="M0 ${design.waveTop} C250 ${design.waveTop - 47} 470 ${design.waveTop + 38} 720 ${design.waveTop - 2} C880 ${design.waveTop - 28} ${design.width - 100} ${design.waveTop - 37} ${design.width} ${design.waveTop - 17} L${design.width} ${design.footerY + 15} L0 ${design.footerY + 15} Z" fill="#DCECF4" fill-opacity="0.76"/>
    <rect x="0" y="${design.footerY}" width="${design.width}" height="${design.footerHeight}" fill="url(#footer)"/>
    <text x="${design.headlineX}" y="${design.headlineY}" fill="#0A263A" font-family="Plus Jakarta Sans, Avenir Next, Helvetica Neue, Arial, sans-serif" font-size="${headlineSize}" font-weight="700" letter-spacing="-2">
      <tspan x="${design.headlineX}" dy="0">${firstHeadline}</tspan>${secondHeadline ? `<tspan x="${design.headlineX}" dy="${design.headlineGap}" fill="#3282B8">${secondHeadline}</tspan>` : ""}
    </text>
    <text x="${design.subtextX}" y="${design.subtextY}" fill="#37586A" font-family="Plus Jakarta Sans, Avenir Next, Helvetica Neue, Arial, sans-serif" font-size="${design.subtextSize}" font-weight="500">
      <tspan x="${design.subtextX}" dy="0">${firstSubtext}</tspan>${secondSubtext ? `<tspan x="${design.subtextX}" dy="${design.subtextGap}">${secondSubtext}</tspan>` : ""}
    </text>
    <rect x="${design.ruleX}" y="${design.ruleY}" width="76" height="5" rx="2.5" fill="#3282B8"/>
    ${layout.map((item) => `<rect x="${item.x}" y="${item.y}" width="${item.width}" height="${item.height}" rx="22" fill="#FFFFFF" filter="url(#shadow)"/>`).join("")}
    <text x="${design.ctaX}" y="${design.ctaY}" fill="#FFFFFF" font-family="Plus Jakarta Sans, Avenir Next, Helvetica Neue, Arial, sans-serif" font-size="${design.ctaSize}" font-weight="700">${xml(options.cta)}</text>
    <text x="${design.websiteX}" y="${design.websiteY}" fill="#BBE1FA" font-family="Plus Jakarta Sans, Avenir Next, Helvetica Neue, Arial, sans-serif" font-size="${design.websiteSize}" font-weight="600" letter-spacing="1.2">${xml(options.website.toUpperCase())}</text>
  </svg>`);

  const layers = [
    { input: background, top: 0, left: 0 },
    ...mediaBuffers.map((input, index) => ({ input, top: layout[index].y, left: layout[index].x })),
    { input: logo, top: design.logoTop, left: design.width - design.logoRight - logoMeta.width },
    { input: badge, top: design.badgeTop, left: design.width - design.badgeRight - badgeMeta.width },
  ];

  fs.mkdirSync(path.dirname(path.resolve(options.output)), { recursive: true });
  const png = await sharp({ create: { width: design.width, height: design.height, channels: 4, background: "#F8FBFC" } })
    .composite(layers)
    .png({ compressionLevel: 9 })
    .toBuffer();
  fs.writeFileSync(options.output, png, { flag: "wx" });
  console.log(path.resolve(options.output));
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
