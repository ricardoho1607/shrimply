---
name: shrimply-analysis
description: Analyze Shrimply pond and crop records to compare productivity, profitability, FCR, water conditions, and treatment use, and research possible performance drivers. Use for Shrimply farm analysis, including "shrimply analysis"; not software debugging, resource articles, or diagnosis.
---

# Shrimply Analysis

Explain what separates better-performing ponds using traceable farm records, fair comparisons, and relevant product research. Distinguish a measured outcome, a possible explanation, and a proven cause. Never invent missing records, doses, costs, product ingredients, or mechanisms.

## Scope and source

- Resolve the requested company, blocks, pond runs, crop periods, and dates from connected sources or the current Shrimply checkout. Ask only when an unresolved choice materially changes the answer.
- Reading records and creating local analysis artifacts are within the analysis task. Changing farm data, repairing records, deploying code, or contacting suppliers requires separate authorization.
- Discover available data tools first. For repository-backed access, read [source-and-metrics.md](references/source-and-metrics.md). Use existing authorized credentials without exposing them; never store credentials or private farm exports in this skill.
- Record retrieval time, farm timezone, source collection/file, run IDs, and the inclusion/exclusion rule. Reuse a dated snapshot for a follow-up when suitable; refresh for a new request about current state. Do not describe an old snapshot as live.
- If data access is blocked, report exactly what is unavailable and continue only with clearly identified supplied records. Public web results cannot substitute for private farm records.

## Analysis workflow

1. **Establish run identity and status.** Join by immutable company, pond-run, and cycle IDs, not repeated names alone. Separate old and newly stocked runs of the same physical pond. Compare saved status with final/partial harvests, remaining biomass/population, and later activity. Label conflicting closure evidence; zero estimated biomass alone does not prove an empty pond.
2. **Check the records before ranking.** Reconcile harvest lines and stored totals, cumulative feed and daily feed, usage costs, and saved expense allocations. Check missing periods, units, multiple-day treatment entries, corrections, and source-linked duplicates. Preserve unknowns and explain ranking-sensitive gaps. See [source-and-metrics.md](references/source-and-metrics.md).
3. **Compare suitable peers.** Prefer matching stocking date, initial population/density, area, supplier or batch where known, production system, and crop stage. Include more than one useful comparator where available; disclose limited peer coverage. Separate completed results from interim results and distinguish absolute profit from productivity or profit per area/time.
4. **Calculate transparent outcomes.** Show the FCR definition and feed source; distinguish harvest FCR from biomass-gain FCR. Separate recorded operating surplus from verified net profit. Do not count an estimated remaining biomass as a sale. If credible sources disagree, show the alternatives and whether the winner changes rather than choosing the favorable value.
5. **Explain the outcome before proposing a cause.** Separate harvested quantity, recovered shrimp count, average harvest weight, sale price, and costs. Inspect growth before and after partial harvests. A pond can yield more because more shrimp were recovered even when another pond has larger final shrimp. Harvest-derived survival is an estimate, not an independently observed survival measurement.
6. **Investigate treatments and water when relevant.** Read [treatment-investigation.md](references/treatment-investigation.md). Compare product identity, coverage dates, application route, quantity, frequency, and usage relative to feed/area or verified water volume. Check whether the proposed difference existed before the outcome diverged. Browse primary sources for mechanisms and product claims; look for contradictory results as well as support.
7. **Rank explanations by evidence.** For each material candidate, state the measured difference, plausible mechanism, supporting and opposing observations, and confidence. Say when a product is shared background management rather than a differentiator. Do not manufacture a single root cause from a few observational ponds. Identify the specific missing observation or fair comparison that would distinguish the leading explanations.
8. **Deliver a usable result.** Lead with the best-supported finding, then the comparison and limits that affect decisions. Match the user's language and requested format. For charts or reports, read [reports-and-checks.md](references/reports-and-checks.md). Correct discovered errors in prior analysis and affected artifacts explicitly; preserve the distinction between changed conclusions and unchanged financial/harvest totals.

## Essential interpretation rules

- Missing is not zero. A product category, a default setting, or a supplier claim is not a verified composition, measurement, or effect.
- Use the date a treatment covers as well as its entry date. A late entry can describe applications inside the comparison period. Do not let a calendar cutoff create a false product difference.
- "Product per tonne of total feed" is usage intensity unless feed application is verified. Do not call it a delivered dietary dose, convert kg to L without density, or infer active concentration without the label.
- A smaller overall pH/salinity range is not automatically a smaller daily swing or proof of less stress. Deeper water and more treatment are not automatically better.
- Later treatment cannot explain an earlier growth advantage. More product may be a response to larger biomass or a problem rather than its cause.
- Never turn this analysis into a diagnosis or an instruction to increase a chemical/probiotic dose. When useful, propose a bounded comparison with the relevant label, route, water measurements, and farm conditions verified first.
