const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
function rollbackArgs(version, config) {
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(version || '')) throw Error('Provide the exact known-good Cloudflare version ID.');
  if (config.name !== 'shrimply-web' || config.account_id !== 'd54c227204771100a474a5b0117d7e93') throw Error('Unexpected Worker/account; refusing rollback.');
  return ['wrangler@4.157.0', 'rollback', version, '--config', 'cloudflare/wrangler.jsonc', '--message', 'Restore a known-good Shrimply website version', '--yes'];
}
if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.some(a => a.startsWith('--') && a !== '--dry-run')) throw Error('Only VERSION_ID and --dry-run are supported.');
    const versions = args.filter(a => a !== '--dry-run');
    if (versions.length !== 1) throw Error('Usage: npm run cloudflare:rollback -- VERSION_ID [--dry-run]');
    const command = rollbackArgs(versions[0], JSON.parse(fs.readFileSync(path.join(root, 'cloudflare/wrangler.jsonc'), 'utf8')));
    if (args.includes('--dry-run')) console.log(JSON.stringify({ worker: 'shrimply-web', version: versions[0], command: ['npx', ...command], executed: false }, null, 2));
    else execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', command, { cwd: root, stdio: 'inherit' });
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { rollbackArgs };
