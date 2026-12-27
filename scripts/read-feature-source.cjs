const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const featureEntries = new Map([
  ['app/hooks/useFirebaseSync.ts', 'app/services/firebaseSync'],
  ['app/(tabs)/index.tsx', 'features/pond-management'],
  ['web/src/app/dashboard/water/page.tsx', 'web/src/app/dashboard/water'],
  ['web/src/app/dashboard/ponds/detail/PondDetailClient.tsx', 'web/src/app/dashboard/ponds/detail'],
  ['web/src/app/dashboard/inventory/feeds/page.tsx', 'web/src/app/dashboard/inventory/feeds'],
]);

// Source-contract tests follow the modules actually imported by a feature entry.
// Unconnected files cannot accidentally satisfy an assertion after extraction.
function readFeatureSource(file) {
  const entry = path.resolve(file);
  const feature = featureEntries.get(path.relative(root, entry));
  if (!feature) return fs.readFileSync(entry, 'utf8');
  const ts = require('typescript');
  const directory = path.join(root, feature);
  const seen = new Set();
  function readModule(current) {
    if (seen.has(current)) return '';
    seen.add(current);
    const text = fs.readFileSync(current, 'utf8');
    const source = ts.createSourceFile(current, text, ts.ScriptTarget.Latest, true);
    const imports = [];
    function collect(node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && !node.importClause?.isTypeOnly && !node.isTypeOnly) {
        imports.push(node.moduleSpecifier.text);
      } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
        imports.push(node.arguments[0].text);
      }
      ts.forEachChild(node, collect);
    }
    collect(source);
    const dependencies = imports.flatMap(name => {
      if (!name.startsWith('.')) return [];
      const base = path.resolve(path.dirname(current), name);
      if (!base.startsWith(directory + path.sep)) return [];
      const resolved = ['.ts', '.tsx'].map(ext => base + ext).find(candidate => fs.existsSync(candidate));
      return resolved ? [readModule(resolved)] : [];
    });
    return [text, ...dependencies].join('\n');
  }
  return readModule(entry);
}
module.exports = { readFeatureSource };
