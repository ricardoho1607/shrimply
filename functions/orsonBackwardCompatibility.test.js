const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(path.dirname(require.resolve("./orsonRequestPolicy")), "..");
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), "utf8");

test("Standard clients omit only the redundant instruction after the server-owned prompt rollout", () => {
  const backend = read("functions/orson.js");
  const start = backend.indexOf("exports.generateOrsonResponse =");
  const end = backend.indexOf("const parseJsonFromModelText", start);
  assert.ok(start >= 0 && end > start, "locate the live callable handler");
  const handler = backend.slice(start, end);
  assert.doesNotMatch(handler, /request\.data\??\.systemInstruction/);
  assert.match(handler, /buildServerOrsonSystemInstruction\(mode, aiFunction, questionRoute\)/);

  for (const clientPath of ["app/hooks/useGemini.ts", "web/src/hooks/useGemini.ts"]) {
    const source = read(clientPath);
    assert.match(source, /analysis\.promptPackage\.questionFocus\.analysisMode !== ['"]standard['"]\s*\?\s*\{\s*systemInstruction:\s*analysis\.promptPackage\.systemInstruction\s*\}\s*:\s*\{\}/);
    assert.match(source, /aiFunction:\s*options\.aiFunction\s*\?\?\s*['"]chat['"]/);
  }
});

test("the backend and rules retain installed-client data paths", () => {
  const backend = read("functions/orson.js");
  const rules = read("firestore.rules");

  assert.match(backend, /request\.data\?\.operation === ["']mortality_context["']/);
  assert.match(rules, /match \/aiUsage\/\{usageDateId\}[\s\S]*?allow read:[\s\S]*?validLegacyAiUsageCreate[\s\S]*?validLegacyAiUsageUpdate/);
  assert.match(rules, /match \/orsonUsage\/\{usageDateId\}[\s\S]*?allow read:[\s\S]*?allow write: if false/);
});

test("Firebase source packaging excludes local credentials and includes the Meta adapter", async () => {
  const { readdirRecursive } = require("firebase-tools/lib/fsAsync");
  const config = JSON.parse(read("firebase.json")).functions;
  const files = await readdirRecursive({ path: path.join(root, config.source), ignore: config.ignore, ignoreStrings: config.ignore });
  const names = files.map((file) => path.relative(root, file.name));
  assert.ok(names.includes("functions/shared/metaModelApi.js"));
  assert.ok(names.includes("functions/shared/orsonAnswerGrounding.js"));
  assert.ok(names.every((name) => !path.basename(name).startsWith(".env") && path.basename(name) !== ".secret.local"));
});

test("the alert synchronization system maintains backward compatibility with legacy notification formats", () => {
  const alertSource = read("functions/orsonAlertState.js");
  assert.match(alertSource, /prevData\.dedupeKey == null/);
  assert.match(alertSource, /prevData\.createdAt == null && prevData\.timestamp != null/);
  assert.match(alertSource, /prevData\.data\?\.status === ['"]resolved['"] \? ['"]resolved['"] : finding\.status/);
});
