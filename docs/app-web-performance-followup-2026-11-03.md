# App and web performance follow-up — 3 November 2026

Changes build on the existing optimizations. No deployment, OTA publication, live model
request or production data write was performed. Existing workflow changes were preserved.

## Changes and measured effects

| Area | Change | Verified result |
| --- | --- | --- |
| Shared app/web pond calculations | Reuse the dated growth timeline for ADG; normalize dates once before sorting; stop feed-based qualification early when that day has no feed record | Same fixture: 37.28 ms → 21.98 ms, about 41% less calculation time |
| Orson server calculations | Regenerate the shared server modules, including the formatter reuse already present in the app | Same fixture: 1,215.39 ms → 22.39 ms, about 98% less local calculation time |
| Dashboard loading | Disable unused farm streams for buyer views; enterprise owner/manager views avoid the hidden basic overview and let their own component load blocks/cycles | Behavioral tests verify the correct screen, subscription flags and absence of hidden calculations |
| Web multi-page PDF export | Release each high-resolution canvas as soon as its PNG has been consumed, including on failure | Regression tests fail before the fix and pass afterward; image data, PNG format, 3× scale and page dimensions remain unchanged |

The calculation fixture contains 24 ponds with 80 daily records each. Each module was run
on Node v24.19.0 with five warm samples. Checksums match exactly: `2254591.8619835214`.
An additional comparison of 240 varied ponds across four time zones matched the original
metrics, ADG variants and feed-rate estimates. One 80-record pond now needs 403 farm-date
format conversions instead of 721. The regression test enforces a work budget rather than
a machine-dependent timing threshold.

The shared pair was measured before background checks started. An initial server measurement
overlapped tests and was discarded; the reported server pair was rerun without concurrent
checks. These are local CPU benchmarks, not total dashboard load time or Orson response time.

## Details and scope

- The native app and web use `shared/pondCalculations.ts`. Calculation formulas, thresholds,
  date boundaries, canonical record ordering and returned values were preserved. There is
  no new cache of farm records or dates.
- Buyers do not open the unused pond, harvest, block and cycle streams. Enterprise overview
  work is skipped only under the same owner/manager condition that selects the enterprise
  screen. Other farm views retain their streams. Disabling a hook immediately hides its
  data and then closes subscriptions; late snapshots remain ignored.
- Firestore can multiplex identical subscriptions. Fewer hook subscriptions do not establish
  a measured reduction in billed reads. No live database-read count was collected.
- The server mirror had not incorporated the existing bounded date-formatter caches. The
  generation command also synchronized existing expense-scoping exports already defined in
  the canonical shared source; no expense calculation was redesigned. All 25 generated
  domain mirrors pass the repository consistency check.
- PDF canvases retain the original render resolution and lossless PNG path. The fix releases
  the raster buffer before rendering the next page and on image-embedding errors. Phone peak
  memory and PDF wall-clock generation time have not been measured.
- Initial web JavaScript size and public login assets were not changed. Faster buyer/enterprise
  data setup should not be described as a measured LCP or download-size improvement.

## Verification

- 52 targeted Node tests passed, including tenant switching, subscription cleanup, real page
  render decisions, growth calculations, final harvest behavior and PDF export cleanup.
- 13 sampling ADG tests passed; farm-date, harvest calculation and feed-rate self-tests passed.
- Native and web TypeScript checks passed with `--noEmit --incremental false`.
- Targeted ESLint passed with no errors. The dashboard's pre-existing unused `error` warning
  remains; unrelated code was not changed to remove it.
- Generated domain verification and Git whitespace checks passed.
- Full-suite comparison: 1,679 tests, 1,647 passed, 32 failed. The 32 failing cases exactly
  match the earlier baseline. Two final page-render guards were then added and passed
  separately; no runtime source changed after that full-suite comparison.

Raw local benchmark evidence is in `output/performance-followup-2026-11-03/measurements.json`.
The benchmark accepts an optional calculation-module snapshot path:

```sh
node scripts/performance/pond-benchmark.cjs
node scripts/performance/pond-benchmark.cjs functions/shared/orsonDomain/pondCalculations.js
```

Live Orson model/network latency, current cold-page loading and physical-phone startup/frame
rate remain unmeasured. No overall app speedup, AI-token reduction or financial saving is claimed.
