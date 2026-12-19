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

function consultantAlerts(pond) {
  if (!pond.active) return [];
  const issues = [...(pond.alerts || [])];
  const add = (codes, title, date, action) => {
    if (!issues.some((item) => codes.includes(item.code)))
      issues.push({
        code: codes[0],
        title,
        detail: "",
        date,
        action,
        severity: "warning",
      });
  };
  const age = (date) => readingAge(pond, date);
  const oxygenFresh = age(pond.oxygen.date) <= pond.targets.overdueDays;
  const phFresh = age(pond.ph.date) <= pond.targets.overdueDays;
  if (
    oxygenFresh &&
    pond.oxygen.value !== null &&
    pond.targets.oxygenMin !== null &&
    pond.oxygen.value < pond.targets.oxygenMin
  )
    add(
      ["low_do", "low_do_high_temperature"],
      "Oxygen below farm target",
      pond.oxygen.date,
      "Recheck oxygen and verify aerator operation.",
    );
  if (
    phFresh &&
    pond.ph.value !== null &&
    ((pond.targets.phMin !== null && pond.ph.value < pond.targets.phMin) ||
      (pond.targets.phMax !== null && pond.ph.value > pond.targets.phMax))
  )
    add(
      ["unsafe_ph"],
      "pH outside farm target",
      pond.ph.date,
      "Recheck pH and alkalinity against the farm targets.",
    );
  if (
    pond.feedingResponse === "weak" &&
    age(pond.feedingResponseDate) <= pond.targets.overdueDays
  )
    add(
      ["weak_appetite"],
      "Weak feeding response",
      pond.feedingResponseDate,
      "Check feed trays, oxygen and shrimp behaviour.",
    );
  return issues.sort((a, b) => priority[a.severity] - priority[b.severity]);
}

const priority = { critical: 0, warning: 1, performance: 2, records: 3 };

function consultantIssues(pond) {
  return consultantAlerts(pond).map((item) => item.title);
}

function recordGaps(pond) {
  if (!pond.active) return [];
  const overdue = overdueReadings(pond);
  return (pond.missing || []).filter(
    (field) => !overdue.includes(field === "DO" ? "oxygen" : field),
  );
}

// Use the same current, authorized records as the recap. Combine identical
// checks across ponds, keeping critical checks first even in large blocks.
function blockActions(ponds, targets) {
  const groups = new Map();
  for (const pond of ponds) {
    const p = { ...pond, targets };
    const add = (severity, action) => {
      const key = severity + ":" + action;
      if (!groups.has(key)) groups.set(key, { severity, action, ponds: [] });
      const group = groups.get(key);
      if (group.ponds.at(-1) !== pond.name) group.ponds.push(pond.name);
    };
    for (const item of consultantAlerts(p)) add(item.severity, item.action);
    const records = [...overdueReadings(p), ...recordGaps(p)];
    if (records.length)
      add(
        "records",
        "Check and update the " + records.join(", ") + " records.",
      );
  }
  return [...groups.values()].sort(
    (a, b) => priority[a.severity] - priority[b.severity],
  );
}

module.exports = {
  consultantAlerts,
  consultantIssues,
  overdueReadings,
  recordGaps,
  blockActions,
};
