"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function loadRegionalModule(relPath, calls, behavior) {
  const fullPath = path.resolve(__dirname, "..", relPath);
  const source = fs.readFileSync(fullPath, "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;

  const mockedRequire = (name) => {
    if (name === "firebase/functions") {
      return {
        getFunctions: (_app, region = "us-central1") => ({ region }),
        httpsCallable: (fn, callableName, options) => async (data) => {
          calls.push({ region: fn.region, name: callableName, options, data });
          return behavior(fn.region, callableName, data);
        },
      };
    }
    return require(name);
  };

  const mod = { exports: {} };
  new Function("require", "module", "exports", compiled)(mockedRequire, mod, mod.exports);
  return mod.exports;
}

for (const relPath of ["app/services/regionalCallable.ts", "web/src/lib/regionalCallable.ts"]) {
  test(`${relPath}: read failover excludes functions/internal and mutation failover only retries functions/not-found`, async () => {
    const calls = [];
    let nextCode = "functions/internal";
    const mod = loadRegionalModule(relPath, calls, async (region) => {
      if (region === "asia-southeast1") {
        throw Object.assign(new Error(nextCode), { code: nextCode });
      }
      return { data: { ok: true, region } };
    });

    // Read mode does NOT fall back on functions/internal
    await assert.rejects(
      mod.callRegionalCallable({}, "getCompanyBillingSummary", { companyId: "c1" }),
      (err) => err?.code === "functions/internal",
    );
    assert.deepEqual(calls.map((c) => [c.region, c.name]), [
      ["asia-southeast1", "getCompanyBillingSummarySingapore"],
    ]);

    // Mutation mode (not-found-only) does NOT fall back on unavailable or deadline-exceeded
    for (const code of ["functions/unavailable", "functions/deadline-exceeded", "functions/internal"]) {
      calls.length = 0;
      nextCode = code;
      await assert.rejects(
        mod.callRegionalCallable({}, "executeOrsonAction", { action: "prepare" }, { failoverMode: "not-found-only" }),
        (err) => err?.code === code,
      );
      assert.deepEqual(calls.map((c) => [c.region, c.name]), [
        ["asia-southeast1", "executeOrsonActionSingapore"],
      ], code);
    }

    // Mutation mode DOES fall back on functions/not-found (missing regional deploy)
    calls.length = 0;
    nextCode = "functions/not-found";
    const res = await mod.callRegionalCallable(
      {},
      "executeOrsonAction",
      { action: "prepare" },
      { failoverMode: "not-found-only" },
    );
    assert.equal(res.data.ok, true);
    assert.deepEqual(calls.map((c) => [c.region, c.name]), [
      ["asia-southeast1", "executeOrsonActionSingapore"],
      ["us-central1", "executeOrsonAction"],
    ]);

    // Orson failover helper blocks deadline-exceeded on streaming and blocks unavailable on non-streaming
    assert.equal(mod.isOrsonRegionalFallbackError({ code: "functions/not-found" }), true);
    assert.equal(mod.isOrsonRegionalFallbackError({ code: "functions/unavailable" }), true);
    assert.equal(mod.isOrsonRegionalFallbackError({ code: "functions/deadline-exceeded" }), false);
    assert.equal(mod.isOrsonRegionalFallbackError({ code: "functions/not-found" }, { streaming: false }), true);
    assert.equal(mod.isOrsonRegionalFallbackError({ code: "functions/unavailable" }, { streaming: false }), false);
    assert.equal(mod.isOrsonRegionalFallbackError({ code: "functions/deadline-exceeded" }, { streaming: false }), false);
  });
}
