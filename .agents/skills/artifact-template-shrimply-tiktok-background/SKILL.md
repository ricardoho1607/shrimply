---
name: artifact-template-shrimply-tiktok-background
description: "Create an image using the Shrimply TikTok Background template and its retained reference file. Use when the user selects this template, names Shrimply TikTok Background, or explicitly invokes $artifact-template-shrimply-tiktok-background. Create fresh Shrimply TikTok video backgrounds with the supplied Shrimply logo, off-white and navy theme, bold typography, open video space, and subtle shrimp pond imagery."
---

# Shrimply TikTok Background

Create an image from this template. Keep the reference file unchanged.

The canonical header is the corrected original logo in `assets/shrimply-logo.png`, pasted directly onto the background. Both `assets/reference.png` and `assets/preview.png` use that corrected header. Retain this exact logo for every future variant.

## Workflow

1. Read `artifact-template.json` and resolve its paths relative to this skill directory.
2. Inspect `assets/reference.png` and `assets/shrimply-logo.png` with `view_image`. The first is the approved layout/style reference; the second is the supplied logo asset. Keep both unchanged.
3. For fresh imagery, use the available image generator with the approved template as a layout/style reference, explicitly requesting a completely blank header for the logo. Do not ask imagegen to render, recreate, or reinterpret the logo. For a simple logo placement on the saved background, use `assets/background-no-logo.png` directly without another generation.
4. Treat the user's prompt and available sources as the content input. Default to short, natural Bahasa Indonesia copy unless another language is requested. Do not invent capabilities, results, or metrics.
5. Apply the stable theme and controlled variation below. If only a topic is supplied, choose concise copy and one fresh pond treatment without asking about minor design choices.
6. Paste the original logo into the clean header using `scripts/composite-logo.py`, a Python runtime with Pillow (verify with `python3 -c "from PIL import Image"` using the selected interpreter). This direct compositing approach is explicitly requested by the user. The helper takes `--background`, `--logo`, and a new `--output` path. Use `assets/shrimply-logo.png`; crop only transparent padding and resize proportionally. Do not redraw, retouch, recolor, or retype the logo. Preserve the reference header placement and fit; adjust geometry only if the user requests it or a different canvas requires it.
7. Visually inspect the exact logo, text spelling, background blend, contrast, and empty video space. Save with a distinct filename and return the image and file link. Add a caption or video script only when requested.

## Fidelity

Preserve the reference's composition and visual hierarchy while varying campaign content and supporting pond scenery. The user wants the same theme with a fresh appearance each time.

User instructions control requested content and explicit deviations. The retained reference controls layout and formatting where the user has not requested a change.

## Stable theme

- Vertical 9:16 raster background for real video the user inserts later. Aim for 1080 × 1920 or an equivalent portrait ratio; report actual dimensions when relevant.
- Warm off-white middle field; navy `#0F4C75`, blue `#3282B8`, and pale blue `#BBE1FA` accents. Use dark navy for strong text contrast and preserve the professional Shrimply aquaculture feel.
- Generous margins and left-aligned type resembling Plus Jakarta Sans. Use the complete supplied logo in `assets/shrimply-logo.png` as a modest upper-left header. Preserve its blue shrimp symbol, black wordmark, proportions, and transparency; do not substitute plain Shrimply text or invent a logo.
- Below the logo, use a medium blue topic label such as “Orson AI”, then a large, short dark navy headline in one or two lines near the top.
- Keep the large middle area, roughly 30–80% of canvas height, uninterrupted and light for the user's video. Do not add phone mockups, frames, fake app screens, charts, buttons, placeholder labels, or supporting slogans here.
- Omit “Anda cek. Anda konfirmasi.” and other lower supporting lines by default. The user explicitly reserves this area for video.
- Use a subtle realistic shrimp-pond scene in the bottom fifth, softly fading into off-white. Water reflections, distant banks, or a paddlewheel aerator add context without competing with the video.
- Keep important content clear of TikTok controls with breathing room at the top, along the right, and near the bottom. These are composition guides, not guaranteed platform safe-zone specifications.

## Controlled variation

Choose one or two visual changes per fresh asset: pond viewpoint, distant aerator position, bank silhouette, water reflections, restrained edge ripple details, or gentle morning/overcast/late-afternoon light. Adapt the headline and topic label to the requested subject.

Retain the core palette, spacious layout, logo, text hierarchy, and empty video area. Do not repeat the original headline for an unrelated topic. When recent variants are available, avoid repeating their exact scene and copy. Avoid robot mascots, neon circuitry, unrelated colors, clutter, tiny text, invented logo symbols, and unsupported statistics.

For farm-record topics, describe preparation and confirmation accurately; do not imply automatic saving. Explain this in requested captions or scripts rather than adding a lower slogan to the background.

## Generation brief

Build the image-generation prompt from the approved layout reference, requested topic, exact quoted headline and topic label, stable palette and hierarchy, empty video area, and selected fresh pond treatment. Explicitly leave the upper-left logo area blank, even though the reference contains a logo. Ask for no extra text, no invented UI, and no watermark. Composite the supplied logo afterward. This background workflow does not authorize publishing a TikTok post.
