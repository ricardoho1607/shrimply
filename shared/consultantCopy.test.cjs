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
      if (file === "app/consultants.tsx") {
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
