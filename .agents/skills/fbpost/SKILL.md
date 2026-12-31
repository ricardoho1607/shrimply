---
name: fbpost
description: "Create Shrimply Facebook graphics using its saved brand layout and assets. Only for Shrimply."
---

# Shrimply Facebook Post Format

Create every Shrimply Facebook image in the saved brand system. Default to 1080 × 1350 portrait, with reusable 1080 × 1920 Story and 1200 × 628 landscape adaptations when requested. Use [assets/layout-reference.png](assets/layout-reference.png) as the visual reference.

## Fixed visual system

- Use an off-white to pale-blue background with restrained soft-blue shapes.
- Put a short two-line hook at the upper-left. Use dark navy for line one and `#3282B8` for line two.
- Put the transparent Shrimply logo at the upper-right without a box, panel, glow, or shadow.
- Place one to three real supplied images or product screenshots in the center with equal sizing, 22px rounded corners, and a soft shadow.
- Keep supplied screenshots exact. Never regenerate, redraw, rewrite, or invent UI content.
- Use a navy gradient footer with the CTA on the left, `SHRIMPLYTECH.COM` below it, and the official Google Play badge on the right.
- Use Plus Jakarta Sans when available; otherwise use Avenir Next or Helvetica Neue.
- Keep visible copy brief. Do not use em dashes in image text.
- Avoid fake UI, decorative icons, excessive effects, crowded copy, and AI-looking imagery.

## Assets

- `assets/shrimply-logo.png`: exact transparent logo.
- `assets/google-play-badge.png`: official Google Play badge. Do not recolor, crop, distort, or restyle it.
- `assets/layout-reference.png`: approved composition and spacing reference.

## Workflow

1. Inspect all supplied media and choose up to three images that communicate the post most clearly. Prefer real product screenshots.
2. Write one short hook, one short supporting statement, and one short CTA in the user's requested language.
3. Use `scripts/render_fbpost.cjs` for the standard layout whenever possible. Pass `--format portrait`, `--format story`, or `--format landscape`; pass line breaks with `|`; and supply media with repeated `--media` arguments.
4. If an AI-created photo is explicitly needed, generate only the photo layer. Add all text, logos, badges, and real UI afterward with deterministic compositing.
5. Preview the final PNG, verify text and logos visually, and confirm the requested canvas size: 1080 × 1350, 1080 × 1920, or 1200 × 628.
6. Check that the web dependencies include sharp and that the intended fonts are available. Run the example from this skill directory with a new output name. Save project outputs under `output/social/` with a descriptive filename. Do not post or publish unless the user explicitly asks.

Example renderer call:

```bash
NODE_PATH="$(git rev-parse --show-toplevel)/web/node_modules" node scripts/render_fbpost.cjs \
  --headline "Data tambakmu|berantakan?" \
  --subtext "Kolam, kualitas air, dan pakan|sekarang rapi dalam satu platform." \
  --cta "Rapikan semuanya dengan Shrimply." \
  --media /path/ponds.jpg \
  --media /path/water-quality.jpg \
  --media /path/feed.jpg \
  --output /path/output.png
```
