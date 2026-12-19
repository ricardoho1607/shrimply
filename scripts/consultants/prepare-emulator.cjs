const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../..");
const target = path.join(root, "tmp/consultant-emulator");
fs.mkdirSync(target, { recursive: true });
fs.writeFileSync(
  path.join(target, "package.json"),
  JSON.stringify({
    name: "shrimply-consultant-emulator",
    private: true,
    main: "index.js",
    engines: { node: "22" },
    dependencies: {
      "firebase-admin": "^14.2.0",
      "firebase-functions": "^7.3.2",
    },
  }),
);
fs.writeFileSync(
  path.join(target, "index.js"),
  `require('firebase-admin/app').initializeApp({projectId:'demo-shrimply-agent'}); const handlers = require(${JSON.stringify(path.join(root, "functions/consultants.js"))});
exports.consultantWorkspace = handlers.consultantWorkspace;
exports.refreshConsultantPond = handlers.refreshConsultantPond;
const { createConsultantService } = require(${JSON.stringify(path.join(root,"functions/consultantService.js"))});
const demo = createConsultantService({
  db:require("firebase-admin/firestore").getFirestore(),
  generateInsights: async ({evidence}) => {
    if (!evidence.attention) return "Demo only. Live Orson is disabled.";
    const rows = evidence.attention.map(p => p.name + " · " + [
      ...p.findings.map(f => f.title + (f.title === "Low oxygen" && p.oxygenMgL.value !== null ? " (" + p.oxygenMgL.value + " mg/L)" : "")),
      ...[...p.overdue,...p.missing].map(k => "Check " + k + " records")
    ].join(", "));
    return "Demo only · " + evidence.farmDate + "\\n" + (rows.join("\\n") || "No review flags in approved active ponds.");
  }
});
exports.consultantInsights = require("firebase-functions/v2/https").onCall(req => demo.handle({
  auth:req.auth, data:{...req.data,action:"insights"}
}));\n`,
);
if (!fs.existsSync(path.join(target, "node_modules")))
  fs.symlinkSync(
    path.join(root, "functions/node_modules"),
    path.join(target, "node_modules"),
    "dir",
  );
fs.writeFileSync(
  path.join(target, ".secret.local"),
  "GEMINI_API_KEY=local-emulator-only\n",
);
fs.writeFileSync(
  path.join(target, ".env.local"),
  "AI_GENERATION_PAUSED=true\n",
);
console.log(
  "Prepared a local-only consultant emulator. Paid AI calls are disabled.",
);
