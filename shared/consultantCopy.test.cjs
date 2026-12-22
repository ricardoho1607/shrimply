const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const read = (name) =>
  fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const languages = Object.keys(require("../app/translations").translations);

test("consultant links use the shared weighted dashboard icon in all four menus", () => {
  const menu = read("app/components/sidebarComponents.tsx");
  assert.equal(
    menu.match(
      /icon="consultants" text=\{consultantText\('Consultant workspace', currentLanguage\)\}/g,
    )?.length,
    4,
  );
  assert.match(menu, /consultants: 'consultants'/);
  assert.match(
    read("app/components/icons/DashboardIcon.tsx"),
    /case 'consultants':/,
  );
});

test("every consultant label has all five translations and matching placeholders", () => {
  const { consultantRows, consultantText } = require("./consultantCopy");
  const seen = new Set();
  const tokens = (value) => (value.match(/\{\w+\}/g) || []).sort();
  for (const row of consultantRows.trim().split("\n").filter(Boolean)) {
    const columns = row.split("|");
    const key = columns[0];
    assert.equal(columns.length, languages.length, key);
    assert.ok(!seen.has(key), key);
    seen.add(key);
    for (const lang of languages) {
      const value = consultantText(key, lang);
      assert.ok(value.trim(), key);
      assert.deepEqual(tokens(value), tokens(key), key);
      if (
        lang !== "en" &&
        !(key === "N/A" || (key === "Protozoa" && lang === "id"))
      )
        assert.notEqual(value, key, lang + " " + key);
    }
  }
  for (const file of [
    "app/consultants.tsx",
    "app/consultant-reports.tsx",
    "features/consultants/SamplingHistory.tsx",
    "app/roleselection.tsx",
    "app/userprofile.tsx",
    "app/components/sidebarComponents.tsx",
  ]) {
    const src = ts.createSourceFile(
      file,
      read(file),
      ts.ScriptTarget.Latest,
      true,
    );
    function visit(n) {
      if (
        ts.isCallExpression(n) &&
        ["tr", "consultantText"].includes(n.expression.getText(src)) &&
        ts.isStringLiteral(n.arguments[0])
      ) {
        assert.ok(seen.has(n.arguments[0].text), n.arguments[0].text);
      }
      if (
        file === "app/consultants.tsx" ||
        file === "app/consultant-reports.tsx"
      ) {
        if (ts.isJsxText(n)) assert.doesNotMatch(n.text, /[a-zA-Z]{2}/);
        if (
          ts.isJsxAttribute(n) &&
          [
            "label",
            "title",
            "accessibilityLabel",
            "backLabel",
            "placeholder",
          ].includes(n.name.text)
        )
          assert.ok(!ts.isStringLiteral(n.initializer), n.getText(src));
      }
      ts.forEachChild(n, visit);
    }
    visit(src);
  }
});

test("dashboard controls, standard lab findings, errors and CSV columns have translations", () => {
  const { consultantRows, consultantText } = require("./consultantCopy");
  const { consultantCsv } = require("./consultantExport");
  const keys = new Set(
    consultantRows
      .trim()
      .split("\n")
      .map((r) => r.split("|")[0]),
  );
  const required = [
    "Farms",
    "Attention",
    "Watchlist",
    "Follow-ups",
    "Access",
    "Water",
    "Growth",
    "Feeding",
    "Review",
    "Overdue",
    "All",
    "open",
    "acknowledged",
    "completed",
    "requested",
    "invited",
    "strong",
    "normal",
    "weak",
    "expenses",
    "revenues",
    "Critical",
    "Warning",
    "Watch",
    "No flags",
    "Unrated",
    "Performance",
    "Records",
    "weight",
    "oxygen",
    "feed",
    "block",
    "blocks",
    "Pin {name}",
    "Unpin {name}",
    "Orson recap",
    "View recap",
    "Select a block for an Orson recap.",
    "Recaps require a block.",
    "The farm owner can enable Orson access.",
    "Uses one farm chat",
  ];
  for (const match of read("functions/orson.js").matchAll(
    /id:\s*["']lab_\w+["'][^{}]*?title:\s*["']([^"']+)["']/g,
  ))
    required.push(match[1]);
  for (const match of read("functions/consultantAlerts.js")
    .split("function pondAlerts")[0]
    .matchAll(/\w+: "([^"]+)"/g))
    required.push(match[1]);
  for (const file of [
    "functions/consultantPolicy.js",
    "functions/consultantService.js",
    "functions/consultantLabs.js",
  ]) {
    for (const match of read(file).matchAll(
      /new HttpsError\(\s*"[^"]+",\s*"([^"]+)"/g,
    ))
      required.push(match[1]);
  }
  consultantCsv("Test", { history: [], pond: { name: "Test" } }, (key) => {
    required.push(key);
    return key;
  });
  for (const key of required) assert.ok(keys.has(key), key);
  for (const language of languages) {
    const name = "A {pond} $1";
    assert.ok(consultantText("Pin {name}", language, { name }).includes(name));
    assert.equal(
      consultantText("Unrecognized farm note", language),
      "Unrecognized farm note",
    );
  }
});

test("consultant alerts preserve measured values, recorded notes and lab units across languages", () => {
  const {
    localizeConsultantAction,
    localizeConsultantAlert,
    labReadingText,
  } = require("./consultantCopy");
  const alert = {
    code: "low_do",
    detail: "Low oxygen 3.2 mg/L",
    displayValues: { value: 3.2 },
    severity: "critical",
  };
  for (const language of languages) {
    assert.match(localizeConsultantAlert(alert, language), /3\.2 mg\/L/);
    assert.equal(
      localizeConsultantAlert(
        { ...alert, code: "lab_report_risk", detail: "Original note" },
        language,
      ),
      "Original note",
    );
    assert.match(labReadingText("mg/L as N", language), /mg\/L.*N/);
    if (language !== "en") {
      const action = "Check and update the oxygen, pH, feed records.";
      assert.notEqual(localizeConsultantAction(action, language), action);
      assert.notEqual(
        labReadingText("Diatoms species", language),
        "Diatoms species",
      );
    }
  }
});

test("all app language files include the same nonempty profile fields", () => {
  const { translations } = require("../app/translations");
  for (const { userProfile } of Object.values(translations)) {
    assert.deepEqual(
      Object.keys(userProfile).sort(),
      Object.keys(translations.en.userProfile).sort(),
    );
    for (const value of Object.values(userProfile)) assert.ok(value.trim());
  }
});

test("consultant sampling CSV keeps one localized row per weight sample and protects names", () => {
  const { consultantSamplingCsv } = require("./consultantExport");
  const { consultantText } = require("./consultantCopy");
  const sample = {
    samplingDate: "2026-12-01",
    doc: 35,
    mbw: 9.2,
    adg: 0.1 + 0.2,
    sr: 90,
    biomass: 1234.5,
    feedCumulative: 1000.2000000001,
    fcr: 1.23456,
  };
  const csv = consultantSamplingCsv(
    {
      companyName: "PT. Pesisir",
      ponds: [
        {
          pondNumber: "=1+2",
          samplingHistory: [sample, { ...sample, samplingDate: "2026-12-02" }],
        },
        { pondNumber: "A-02", samplingHistory: [sample] },
      ],
    },
    (key) => consultantText(key, "id"),
  );
  const rows = csv.split("\r\n");
  assert.equal(rows.length, 4);
  assert.match(rows[0], /Pakan kumulatif/);
  assert.equal(
    rows[1],
    `"PT. Pesisir","'=1+2","2026-12-01","35","9.2","0.3","90","1234.5","1000.2","1.235"`,
  );
  assert.match(rows[2], /2026-12-02/);
  assert.match(rows[3], /A-02/);
});

test("sampling dates combine same-day ponds across batches, newest month first", async () => {
  const {
    listSamplingDates,
  } = require("../features/consultants/samplingDates");
  const ids = Array.from({ length: 21 }, (_, i) => "p" + i);
  const calls = [];
  const call = async (action, data) => {
    assert.equal(action, "samplingDates");
    assert.equal(data.companyId, "one");
    calls.push(data);
    if (data.checkOnly) return {};
    return {
      dates: data.pondIds.map((pondId) => ({
        pondId,
        days:
          pondId === "p0"
            ? ["2026-12-01", "2026-11-30", "2026-12-01"]
            : pondId === "p20"
              ? ["2026-12-01", "2026-12-12"]
              : [],
      })),
    };
  };
  assert.deepEqual(await listSamplingDates(call, "one", ids), [
    {
      month: "2026-12",
      data: [
        { date: "2026-12-12", pondIds: ["p20"] },
        { date: "2026-12-01", pondIds: ["p0", "p20"] },
      ],
    },
    { month: "2026-11", data: [{ date: "2026-11-30", pondIds: ["p0"] }] },
  ]);
  assert.deepEqual(
    calls.map((c) => c.pondIds.length),
    [20, 1, 21],
  );
  assert.equal(calls[2].checkOnly, true);
  await assert.rejects(
    listSamplingDates(
      (a, d) => {
        if (d.checkOnly) throw Error("revoked");
        return call(a, d);
      },
      "one",
      ids,
    ),
    /revoked/,
  );
  assert.deepEqual(await listSamplingDates(call, "one", ["p1"]), []);
});

test("consultants can dismiss the drawer without a duplicate workspace entry", () => {
  const menu = read("app/components/sidebarComponents.tsx");
  const drawer = read("app/components/MobileSidebarLayout.tsx");
  assert.doesNotMatch(menu, /drawerClose|close-outline/);
  assert.equal(
    menu.match(
      /!consultant && <(?:DrawerMenuItem|MenuButton) icon="consultants"/g,
    )?.length,
    2,
  );
  assert.match(drawer, /onPress=\{\(\) => setSidebarVisible\(false\)\}/);
  assert.match(menu, /navigateAndClose\('\/settings'\)/);
});

test("same-day oxygen warnings share one badge and keep both findings and the highest severity", () => {
  const { pondBadges, consultantAlerts } = require("./consultants");
  const date = "2026-12-22";
  const low = {
    code: "low_do",
    title: "Low oxygen",
    date,
    severity: "warning",
    detail: "3.6 mg/L",
    action: "Check the reading.",
  };
  const trend = {
    code: "do_decline",
    title: "Falling oxygen",
    date,
    severity: "critical",
    detail: "Down 1.3 mg/L",
    action: "Check the trend.",
  };
  const lab = {
    code: "lab_report_risk",
    title: "Plankton lab",
    date,
    severity: "warning",
  };
  const pond = {
    active: true,
    farmDate: date,
    targets: { overdueDays: 1, oxygenMin: null, phMin: null, phMax: null },
    oxygen: { date, value: 3.6 },
    ph: { date, value: 8 },
    alerts: [low, lab, trend],
  };
  const result = pondBadges(pond);
  assert.deepEqual(
    result.visible.map((a) => a.title),
    ["Low and falling oxygen", "Plankton lab"],
  );
  assert.equal(result.more, 0);
  assert.equal(result.all[0].severity, "critical");
  assert.deepEqual(result.all[0].findings, [low, trend]);
  assert.equal(consultantAlerts(pond).length, 3);
  assert.equal(
    pondBadges({ ...pond, alerts: [low, { ...trend, date: "2026-12-21" }] }).all
      .length,
    2,
  );
  assert.equal(
    pondBadges({
      ...pond,
      alerts: [{ ...low, title: "Oxygen below farm target" }, trend],
    }).all.length,
    2,
  );
  assert.equal(
    pondBadges({ ...pond, alerts: [trend] }).all[0].title,
    "Falling oxygen",
  );
});
