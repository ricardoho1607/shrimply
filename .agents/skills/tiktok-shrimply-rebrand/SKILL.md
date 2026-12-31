---
name: tiktok-shrimply-rebrand
description: Create or revise any Shrimply TikTok video. Default to the approved Pondlight Benur PL10 v2 style from Post 16 with unique artwork for every beat. For standalone background requests, use the separate background template.
---

# TikTok Shrimply Rebrand

Start by viewing the [approved 15 frames](references/benur-v2.png) at phone size. The [working Remotion template](assets/remotion/src/index.tsx) and [type styles](assets/remotion/src/feeding-rate.css) reproduce this version. Copy the whole [project](assets/remotion) to a new topic folder before editing. Keep the master and previous exports intact.

## Story

- Follow the brief and verified facts. Default to informal Bahasa Indonesia for one farmer, using kamu, kolam mu and udang mu naturally. Keep approved planner captions unchanged.
- Open with a situation before numbers. For myth versus fact, label MITOS and FAKTA plainly. Explain the cause in simple language, then show the number, what to do and what to avoid. Choose a structure suited to the topic.
- Give each beat one idea. Use short headlines and enough supporting text to understand the silent version. Allow about 3 to 4 seconds per beat, longer for detail. Adapt the duration and scene count. The example's 62 seconds and 15 scenes belong to Benur.
- Remove decorative lines, dashes, strikeouts and progress bars. Avoid em dashes anywhere in copy. Preserve exact URLs, including necessary hyphens.

## One new image per beat

**Never show the same illustration twice in a video.** Give every beat its own fresh painting, including the opening hook, recap and closing URL. A 15-beat video needs at least 15 distinct paintings. The fixed Shrimply logo stays in place throughout.

Before generating art, list each beat, its visual idea and its unique artwork file or panel. Vary the scale, action and viewpoint to advance the story. For example, move from a wide pond at dawn to a close-up of a farmer checking a meter, then to an underwater view of shrimp near the pond floor.

A painting may move continuously within its beat. A new crop, zoom, pan, mirror, colour change, text overlay or renamed copy still counts as the same image. If a later beat revisits a subject, paint a genuinely different scene. Generate any missing artwork before rendering.

## Portrait art and movement

Use the [Shrimply Rebrand illustration guide](../shrimply-rebrand/references/illustrations.md) and native image generation for fresh topic-specific art. Use the bundled paintings as style and framing references. Paint luminous tropical working shrimp farms with opaque gouache, visible brushwork, turquoise reflections, warm ochre and deep blue shadows. Give each shot a distinct subject and viewpoint. Keep lettering and branding out of paintings.

Fill the entire vertical canvas edge to edge. Continue scenery behind the type with a soft warm paper fade, then show saturated detail to the bottom. Keep the main action near the lower middle clear of platform controls. Avoid horizontal picture strips, hard transitions into blank space, empty footers and boxed photos.

The Benur reference repeats paintings. In the copied project, replace its repeated art indices and two-file selector with an explicit mapping from each beat to a unique portrait. Prefer individual 9:16 files with cover sizing and remove the paired offset. If using diptychs, each independently painted panel may appear once. Check the crop throughout the camera move.

Use subtle camera movement, staggered checks and reveals. Animate a meaningful detail such as a clock, current or focus ring. Adapt or remove subject-specific effects, especially the bubbles on index 1 and the fixed ring coordinates. Keep movement clear of text. Match the reference's quiet reading area.

## Type and placement

- Render the bundled transparent logo once outside all sequences at x 88, y 177, width 258 px, original aspect and colours. Use 1080 × 1920 at 30 fps.
- Keep the local fonts and exact CSS. Headlines use Cormorant Garamond 500 in #123348, letter spacing -0.025em, line height 0.96. Use weight 400 italic #286d98 for the second line. Default 111 px, usually 90 to 111 px. The sample adds 6 px to the size prop.
- Supporting text uses DM Sans 400, 53 px, #3d6074, line height 1.3, normal tracking. Section labels use DM Sans 500, 39 px, #286d98. Keep the 88 px left margin, 135 px right inset and 34 px gap. Adjust copy and the fade depth for legibility.
- Close with the exact topic title at the start, www.shrimplytech.com after 1 second and the full verified resource URL after 2.2 seconds. Keep positions fixed. Use the template's upright 88 px domain and 39 px DM Sans URL, splitting before the localized path. Hold all three together for reading. No extra call to action.

## Produce and verify

1. Work locally, one Mac job at a time. In the copied project run npm ci when dependencies are absent. Use the installed Remotion plugin and local CLI. Replace the sample sequences, names, artwork, URL and composition ID. Update frame offsets and total duration to match. Check for leftover sample facts or visuals.
2. Default to silent. Skip speech services unless narration is requested. Keep local files private. Publishing, uploading or messaging another thread needs user authorization.
3. Run npm run lint. Render one preview frame per beat with one worker. Compare them side by side in story order. Check that every beat has a unique source file or painted panel and that the illustrations look distinct. Replace duplicates and near-duplicates, then repeat the check. Then render a versioned output with the actual composition ID and topic name.

```sh
npx remotion render src/index.tsx Benur out/BenurPL10-visual-v2.mp4 --concurrency=1 --muted --crf=17 --jpeg-quality=94 --disallow-parallel-encoding
```

4. Verify H.264, yuv420p, size, fps, duration and intended audio streams with ffprobe. If only Remotion's macOS binaries are available, set DYLD_LIBRARY_PATH to the absolute node_modules/@remotion/compositor-darwin-arm64 directory and invoke ffprobe and ffmpeg there. If the silent render reports yuvj420p, convert to a separate file with FFmpeg using `-vf scale=in_range=full:out_range=tv -pix_fmt yuv420p -c:v libx264 -preset fast -crf 16 -movflags +faststart`. Recheck the final file. Decode it fully with `ffmpeg -v error -xerror -i FILE.mp4 -c:v rawvideo -f null -`.
5. Inspect exported frames from every beat at phone size for repeated artwork, fixed branding, spelling, numbers, contrast, line breaks, artwork framing, no heading decorations and the complete closing URL. Provide the MP4 link, exact Finder and project paths, duration, format, audio status, thread title and any unchecked items.
6. After the final MP4 passes verification, remove the topic folder's local `node_modules` directory (keeping `package.json`, `package-lock.json`, `src/`, artwork, and `out/*.mp4`) so finished videos do not leave ~850 MB to 1.6 GB of duplicate Remotion dependencies on disk. If iterating on multiple videos, prefer reusing one shared Remotion `node_modules` workspace.
