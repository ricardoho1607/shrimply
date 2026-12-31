# Shrimply records and metric integrity

Use this reference for repository-backed data access, joins, status, feed reconciliation, or financial rankings. Treat paths and schemas as discovery hints; inspect the current checkout before relying on them.

## Read the intended data

- Resolve the current repository root and applicable project instructions. Read `.firebaserc` or current configuration to identify the project; do not hardcode a project/company ID from an earlier analysis.
- Prefer a sufficient connected read tool. Otherwise use the repository's existing authorized read path. Do not run administrative entrypoints, migrations, billing writes, or data repair scripts to obtain an analysis export.
- The exported `connect(projectId)` in `scripts/company-billing-admin.cjs` has previously provided authenticated `request` and paginated `list` helpers. Its request method is not inherently read-only. Inspect it before reuse and restrict calls to document gets/lists and read-only queries. Do not invoke that script's main workflow.
- Use `.nvmrc` and a resolved Node executable when needed. Keep analysis scratch work separate from application code and unrelated user edits.
- Resolve the company by name, then scope all further reads to its immutable ID. Page through collections; distinguish an empty result from an access error or partial download. Preserve document ID/path and relevant update times when decoding Firestore values.
- Record whether reads share a consistent database snapshot. Multiple sequential reads are not an atomic snapshot. For an update during analysis, re-read affected source records before claiming a reconciled result.

## Likely source map

Under `companies/{companyId}`:

| Collection | Useful contents | Main trap |
|---|---|---|
| `ponds` | `pondName`, `physicalPondId`, `pondCycleId`, `cycleId`, `blockId`, `cycleStatus`, `cycleStartedAt`, `docStart`, `cycleEndedAt`, `initialPopulation`, `pondArea`, `samplings` | A physical pond/name can have several run documents |
| `cycles`, `blocks`, `physicalPonds` | Crop/block scope and physical identity | A cycle name can repeat across blocks |
| `harvestRecords` | Date and pond lines with main/sub biomass, count per kg, price, partial/final type | Finance may mirror the same sale |
| `feeds`, `additives` | Product names/labels/units and nested `usageHistory` | Inventory purchase, consumption, return, or mix production are different events |
| `expenses` | Direct costs, historical feed amounts, `pondAllocations`, category/reference | Shared bills, capital spending, and inventory purchases are not all direct pond costs |
| `revenues` | Posted income and source links | Do not add a harvest sale and its mirrored Finance entry |
| `labReports` | Sample dates, confirmation state, extracted pond results, measurement units/basis | Upload date is not sample date; draft or empty extraction is not a result |

Treatment mixes may have additional usage/batch collections. Discover actual collection IDs and inspect `inventoryKind`, recipes, and usage `source` when mixes are present. Do not add both production components and finished-mix consumption as independent cost.

## Status and identity

Build a pond-run ledger: physical pond, run ID, cycle ID, stocking date, saved status, partial/final harvest dates, last activity, remaining biomass/population, and conclusion.

- Explicitly ended run + final harvest + zero remaining is strong recorded closure evidence.
- Active + final harvest + zero remaining is a status conflict consistent with harvested-out records; it does not establish today's physical state.
- Final harvest + positive remaining biomass is unresolved. Keep the result provisional; do not invent a sale or silently erase the remainder.
- Later feed/treatment might be a misplaced old-run entry, preparation, or valid activity. Report it before interpreting or excluding it. New runs stay separate.

## Calculations and definitions

Use finite numeric values and explicit units. Preserve missing/invalid values as unknown. Negative quantities may be valid documented returns or corrections, not automatic errors.

| Measure | Definition / caveat |
|---|---|
| Harvest biomass | Sum non-voided main + secondary harvest biomass per run |
| Harvest-derived population | Sum biomass kg × size in shrimp/kg, separately for each grade |
| Harvest-derived survival | Harvest-derived population / verified stocking population × 100; includes partials |
| Combined harvest average weight | Total harvested kg × 1,000 / total harvest-derived population; not an unweighted average of sizes or samples |
| Productivity | Harvest kg / area in ha; state whether final or interim |
| Crop duration | Farm-calendar days from the stated stocking date to last/final harvest; state endpoint convention |
| Growth | Change between valid dated weight samples / elapsed days; do not average cumulative feed as daily feed |
| Harvest FCR | Total grow-out feed kg / harvested biomass kg; incomplete harvest is provisional |
| Biomass-gain FCR | Feed kg / (harvested biomass minus verified stocked biomass), for the stated completed scope |
| Revenue | Main biomass × actual main price + secondary biomass × actual secondary price |
| Recorded surplus | Recorded revenue minus included recorded operating costs; not verified net profit |
| Cost/kg and surplus/area | Same disclosed cost/revenue scope divided by harvest kg or pond area |

Survival above 100% requires reconciliation of stocking, harvest weights, sizes/counts, and duplicate/transfer records. It is not a valid efficiency benchmark and does not by itself prove weighed biomass is wrong. Likewise, do not treat a stored/default initial weight as verified merely because code supplies it.

For a yield comparison, use `harvest mass = harvested count × combined average weight`. A useful arithmetic decomposition is:

`mass difference = (count A - count B) × average weight B + count A × (average weight A - average weight B)`

Keep units consistent. This explains arithmetic contributions, not causal shares. Partial harvest timing and grade composition affect these terms.

## Reconcile feed before ranking FCR

Inspect `baselineDate`, `baselineCumulativeFeed`, baseline flags, `cumulativeFeedToDate`, daily `feedData.totalDailyFeed`, inventory usages, and historical Finance `feedQuantityKg`/coverage notes.

- Determine which dates the opening cumulative amount covers. Distinguish "through yesterday" from "through today."
- Sampling `feed` can be cumulative while feeding-management records are daily. Do not sum cumulative totals or the same day's sampling and daily feeding twice.
- Inspect canonical per-date selection and documented returns/corrections; do not merely sum every array entry.
- Reconcile preparation feed, historical imports, opening totals, and daily usage over identical periods. Exclude or include preparation only with an explicit definition, not to obtain a preferred FCR.
- If the stored baseline, dated historical totals, and daily source cannot be reconciled, show separate defensible totals and the effect on ranking. A reconstruction must not be labelled corrected production truth without confirmation.

Current code entry points worth inspecting:

- `shared/pondCalculations.ts`: `getPondBaselineFeed`, `getPondOperationalFeed`, `getPondTotalFeedConsumed`, `calculatePondMetricsWithHarvest`.
- `shared/harvestCalculations.ts`: harvest totals and final-harvest dates.
- `web/src/lib/cycleReport.ts` and `app/services/cycleReportService.ts`: report scope and current app definitions.

Reusing canonical code establishes consistency with the app, not accuracy of its source records or suitability of every estimate for a retrospective comparison.

## Reconcile costs without duplication

- Use saved usage cost, otherwise documented quantity × historical unit price. Do not backfill missing historical prices from current inventory prices without an explicit scenario.
- Count inventory consumption, not its acquisition invoice again. Include direct historical feed costs only after checking overlap with consumption records.
- Use valid saved pond allocations or direct run links. Do not assign unallocated shared costs equally/by area unless that allocation scenario is requested and clearly separate from recorded results.
- Exclude voided records and distinguish documented returns from mix-production transfers. Inspect flags and sources rather than silently filtering negative amounts.
- Keep capital, financing, and other non-operating items separate. State how tax, interest, depreciation, rent, unpaid bills, harvest fees, seed/PL, electricity, labor, and maintenance are treated when material.
- Check the last covered expense period against actual harvest dates. A dated bill can cover a different period or valid harvest/cleanup activity. Do not automatically discard costs after the final harvest.
- Report cost completeness for each comparator. "No unallocated bills found" and "no unpriced usages found" do not prove all real-world expenses were recorded.

Relevant helpers: `savedUsageCost`, `isCycleOperatingExpense` in `shared/reportingIntegrity.ts`; `monetaryValue` and transfer/return helpers in `shared/financeIntegrity.ts`; `scopeExpenseRecordsForPond`, `hasValidExpenseAllocations` in `shared/financeExpenseAllocation.ts`; `shared/harvestProfitability.ts` for allocation/completeness logic. Inspect current behavior before reuse.
