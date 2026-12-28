const assert = require("node:assert/strict");
const test = require("node:test");
require("../scripts/register-typescript.cjs");
const React = require("react");
const review = require("../functions/shared/consultantReview");
const {
  attentionOrder,
  consultantIssues,
  consultantOverdue,
  consultantPondKey,
} = require("./consultants");
const { useConsultantFarms } = require("./useConsultantFarms");

const date = "2026-10-27";
function pond(id, name, changes = {}) {
  return {
    companyId: "a", id, name, active: true, blockKey: null, alerts: [],
    farmDate: date, targets: { oxygenMin: 6, phMin: null, phMax: null, overdueDays: 2 },
    oxygen: { value: 5, date }, ph: { value: 5, date }, feed: { value: 5, date },
    ...changes,
  };
}

function render(t, clients, { tab = "Attention", farm = "", block, search = "", pins = [] } = {}) {
  const state = [tab, farm, block, search];
  const stub = t.mock.method(React, "useState", (initial) => [
    state.length ? state.shift() : initial, () => {},
  ]);
  try {
    return useConsultantFarms({ workspace: { clients, pins } });
  } finally {
    stub.mock.restore();
  }
}

test("Attention matches the original order and counts after ageing and refresh", (t) => {
  const ponds = [
    pond("ten", "Pond 10"),
    pond("two", "Pond 2"),
    pond("tie", "Pond 02"),
    pond("late", "Pond 99", { feed: { value: null, date: null } }),
    pond("many", "Pond 20", { feedingResponse: "weak", feedingResponseDate: date }),
    pond("critical", "Pond 30", { alerts: [
      { code: "low_do_high_temperature", severity: "critical", title: "Low oxygen" },
    ] }),
    pond("healthy", "Pond 1", { oxygen: { value: 7, date } }),
    pond("inactive", "Pond 0", { active: false }),
  ];
  const clients = [{ companyId: "a", companyName: "Alpha", ponds }];
  function check() {
    const result = render(t, clients);
    const active = ponds.filter((p) => p.active);
    const expected = active.filter((p) => consultantIssues(p).length || consultantOverdue(p))
      .sort(attentionOrder);
    assert.deepEqual(result.visible.map(p => p.id), expected.map(p => p.id));
    assert.equal(result.farms[0].active, active.length);
    assert.equal(result.farms[0].review, active.filter(p => consultantIssues(p).length).length);
    assert.equal(result.farms[0].overdue, active.filter(consultantOverdue).length);
    assert.equal(result.ponds.length, ponds.length);
    return result.visible.map(p => p.id);
  }
  assert.deepEqual(check(), ["critical", "many", "late", "two", "tie", "ten"]);
  for (const p of ponds) p.farmDate = "2026-11-01";
  assert.ok(check().includes("healthy"));
  for (const p of ponds) {
    p.oxygen.date = p.ph.date = p.feed.date = p.farmDate;
    p.oxygen.value = 7;
    p.alerts = [];
  }
  assert.deepEqual(check(), ["late"]);
});

test("Watchlist, farm block and search keep company-specific pond identities", (t) => {
  const clients = ["a", "b"].map(companyId => ({
    companyId, companyName: companyId, permissions: {},
    ponds: [
      pond("1", "Pond 10", { companyId, blockKey: "id:n", blockName: "North" }),
      pond("2", "Pond 2", { companyId, oxygen: { value: 7, date } }),
    ],
  }));
  const watch = render(t, clients, {
    tab: "Watchlist", pins: [consultantPondKey("b", "2"), consultantPondKey("a", "1")],
  });
  assert.deepEqual(watch.visible.map(p => [p.companyName, p.id]), [["a", "1"], ["b", "2"]]);
  const farm = render(t, clients, { tab: "Farms", farm: "b", block: "id:n", search: " NORTH " });
  assert.deepEqual(farm.visible, [farm.ponds[2]]);
  assert.equal(farm.visible[0], farm.block.ponds[0]);
});

test("sorting evaluates alerts and overdue readings once per active pond", (t) => {
  const alerts = t.mock.method(review, "consultantAlerts");
  const overdue = t.mock.method(review, "overdueReadings");
  const ponds = Array.from({ length: 100 }, (_, i) => pond(String(i), "Pond " + (i * 79 % 100)));
  const { visible } = render(t, [{ companyId: "a", companyName: "Alpha", ponds }]);
  assert.deepEqual(visible.map(p => p.name), ponds.map((_, i) => "Pond " + i));
  assert.equal(alerts.mock.callCount(), ponds.length);
  assert.equal(overdue.mock.callCount(), ponds.length);
});
