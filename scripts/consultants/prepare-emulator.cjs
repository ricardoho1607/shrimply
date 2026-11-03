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
  `require('firebase-admin/app').initializeApp({projectId:'demo-shrimply-agent'}); Object.assign(exports, require(${JSON.stringify(path.join(root, "functions/consultants.js"))}));\n`,
);
if (!fs.existsSync(path.join(target, "node_modules")))
  fs.symlinkSync(
    path.join(root, "functions/node_modules"),
    path.join(target, "node_modules"),
    "dir",
  );
fs.writeFileSync(
  path.join(target, ".secret.local"),
  "MODEL_API_KEY=local-emulator-only\n",
);
fs.writeFileSync(
  path.join(target, ".env.local"),
  "AI_GENERATION_PAUSED=true\n",
);
console.log(
  "Prepared a local-only consultant emulator. Paid AI calls are disabled.",
);
