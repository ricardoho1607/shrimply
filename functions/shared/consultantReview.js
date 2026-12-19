"use strict";

function readingAge(pond, date) {
  const days = (Date.parse(pond.farmDate) - Date.parse(date)) / 86400000;
  return days >= 0 ? days : Infinity;
}

function overdueReadings(pond) {
  if (!pond.active) return [];
  return ["oxygen", "ph", "feed"]
    .filter(
      (field) =>
        pond[field].value === null ||
        readingAge(pond, pond[field].date) > pond.targets.overdueDays,
    )
    .map((field) => (field === "ph" ? "pH" : field));
}

function consultantIssues(pond) {
  if (!pond.active) return [];
  const issues = [];
  const age = (date) => readingAge(pond, date);
  const oxygenFresh = age(pond.oxygen.date) <= pond.targets.overdueDays;
  const phFresh = age(pond.ph.date) <= pond.targets.overdueDays;
  if (
    oxygenFresh &&
    pond.oxygen.value !== null &&
    pond.targets.oxygenMin !== null &&
    pond.oxygen.value < pond.targets.oxygenMin
  )
    issues.push("Oxygen below farm target");
  if (
    phFresh &&
    pond.ph.value !== null &&
    ((pond.targets.phMin !== null && pond.ph.value < pond.targets.phMin) ||
      (pond.targets.phMax !== null && pond.ph.value > pond.targets.phMax))
  )
    issues.push("pH outside farm target");
  if (
    pond.feedingResponse === "weak" &&
    age(pond.feedingResponseDate) <= pond.targets.overdueDays
  )
    issues.push("Weak feeding response");
  return issues;
}

module.exports = { consultantIssues, overdueReadings };
