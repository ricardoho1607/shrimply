// Stage only the existing public static export. No server source or credential files are copied.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const { releaseMetadata } = require('./cloudflare-release.cjs');
const source = path.join(root, 'web/out');
const destination = path.join(root, 'output/cloudflare/site');
const marker = path.join(destination, '.shrimply-artifact');
if (!fs.existsSync(path.join(source, 'index.html')) || !fs.existsSync(path.join(source, '404.html'))) throw Error('Build the static web app before preparing Cloudflare.');
const files = [];
function inspect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw Error('Static assets must not contain symbolic links.');
    if (entry.isDirectory()) inspect(file);
    else if (entry.isFile()) {
      if (/^(?:\.env(?:\..*)?|credentials\.json|.*service.account.*\.json)$|\.(?:jks|keystore|p12|key)$/i.test(entry.name)) throw Error('Private file found in the public export.');
      const size = fs.statSync(file).size;
      if (size > 25 * 1024 * 1024) throw Error('A static file exceeds the Cloudflare 25 MiB limit.');
      files.push({ file, size });
    }
  }
}
inspect(source);
if (files.length + 2 > 20000) throw Error('Static file count exceeds the Cloudflare free plan limit.');
for (const directory of [path.join(root, 'output'), path.dirname(destination), destination]) {
  if (fs.existsSync(directory) && fs.lstatSync(directory).isSymbolicLink()) throw Error('Refusing a symbolic-link staging directory.');
}
if (fs.existsSync(destination) && !fs.existsSync(marker)) throw Error('Existing staging folder is not owned by this script.');
const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
// Vercel supplied this HTTPS policy by default; retain it after the hosting move.
const headerRoutes = new Map([['/*', new Map([['Strict-Transport-Security', 'max-age=63072000']])]]);
headerRoutes.set('/deployment.json', new Map([['Cache-Control', 'no-store']]));
for (const rule of config.headers) {
  const patterns = rule.source.endsWith('/:path*')
    ? [rule.source.replace(/\/:path\*$/, ''), rule.source.replace(/\/:path\*$/, '/*')]
    : [rule.source];
  for (const pattern of patterns) {
    if (pattern.includes(':')) throw Error('Unsupported header route; translate it before staging.');
    const values = headerRoutes.get(pattern) || new Map();
    for (const header of rule.headers) values.set(header.key, header.value);
    headerRoutes.set(pattern, values);
  }
}
const headers = [...headerRoutes].map(([pattern, values]) => pattern + '\n' + [...values].map(([key, value]) => `  ${key}: ${value}`).join('\n')).join('\n\n') + '\n';
fs.rmSync(destination, { force: true, recursive: true });
fs.mkdirSync(destination, { recursive: true });
fs.cpSync(source, destination, { recursive: true });
fs.writeFileSync(path.join(destination, '_headers'), headers);
fs.writeFileSync(path.join(destination, 'deployment.json'), JSON.stringify(releaseMetadata()) + '\n');
fs.writeFileSync(marker, 'Generated public Cloudflare artifact.\n');
fs.writeFileSync(path.join(destination, '.assetsignore'), '.shrimply-artifact\n.assetsignore\n');
console.log(JSON.stringify({ directory: 'output/cloudflare/site', files: files.length + 2, bytes: files.reduce((sum, item) => sum + item.size, 0), largestFileBytes: Math.max(...files.map(item => item.size)), headers: headerRoutes.size }));
