const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Buffer } = require('node:buffer');
const { execFileSync } = require('node:child_process');

const VERSION = 1;
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const git = (root, ...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }).trimEnd();
const gitFiles = (root, ...args) => git(root, ...args).split('\0').filter(Boolean);
const privateFile = name => /(^|\/)(?:\.env(?:\..*)?|\.secret\.local|credentials\.json|google-services\.json|.*service.account.*\.json)$|\.(?:jks|keystore|p12|pfx|pk8|pepk|key)$/i.test(name);
const generated = name => /^(?:output|tmp|artifacts|\.workflow-state)\//.test(name);

function safePath(root, name) {
  if (typeof name !== 'string' || !name || name.includes('\0') || path.isAbsolute(name) || name.split(/[\\/]/).some(p => p === '..' || p === '.git')) throw Error('Unsafe repository path');
  const absolute = path.resolve(root, name);
  for (let item = absolute; item !== root; item = path.dirname(item)) {
    try { if (fs.lstatSync(item).isSymbolicLink()) throw Error(`Symlink is not supported: ${name}`); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return absolute;
}

// Keep peak memory independent of the size of the runtime or source asset.
const chunkSize = 256 * 1024;
function fileDigest(file, buffer = Buffer.allocUnsafe(chunkSize)) {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(file, 'r');
  try {
    let bytes;
    while ((bytes = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) {
      hash.update(buffer.subarray(0, bytes));
    }
    return hash.digest('hex');
  } finally {
    fs.closeSync(fd);
  }
}

function fileManifest(root, names) {
  const buffer = Buffer.allocUnsafe(chunkSize);
  return [...new Set(names)].sort().map(name => {
    if (privateFile(name)) throw Error(`Credential file is outside workflow scope: ${name}`);
    const file = safePath(root, name);
    if (!fs.existsSync(file)) return [name, null];
    const stat = fs.statSync(file);
    if (!stat.isFile()) throw Error(`Expected a file: ${name}`);
    return [name, stat.mode & 0o777, fileDigest(file, buffer)];
  });
}

function sourceFingerprint(root) {
  const names = gitFiles(root, 'ls-files', '-z').concat(gitFiles(root, 'ls-files', '--others', '--exclude-standard', '-z')).filter(n => !generated(n) && fs.existsSync(safePath(root, n)));
  return digest(JSON.stringify(fileManifest(root, names)));
}

function ensureStateDir(root) {
  const directory = safePath(root, '.workflow-state');
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const stat = fs.lstatSync(directory);
  if (!stat.isDirectory() || (typeof process.getuid === 'function' && stat.uid !== process.getuid())) throw Error('Unsafe workflow state directory');
  fs.chmodSync(directory, 0o700);
  return directory;
}

function statePath(root, name) {
  if (!/^[a-z0-9-]+\.json$/.test(name)) throw Error('Invalid state name');
  const directory = ensureStateDir(root);
  const file = safePath(root, `.workflow-state/${name}`);
  if (fs.existsSync(file)) {
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.size > 1024 * 1024 || (typeof process.getuid === 'function' && stat.uid !== process.getuid())) throw Error('Unsafe or oversized workflow record');
  }
  return { directory, file };
}

function readState(root, name, fallback = null) {
  const { file } = statePath(root, name);
  if (!fs.existsSync(file)) return fallback;
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!value || value.version !== VERSION || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid workflow record; preserve it and start a new record');
  return value;
}

async function locked(root, operation) {
  const directory = ensureStateDir(root);
  const lock = path.join(directory, 'write.lock');
  let fd;
  try { fd = fs.openSync(lock, 'wx', 0o600); }
  catch (error) { if (error.code === 'EEXIST') throw Error('Workflow is locked. Confirm the owner stopped before removing .workflow-state/write.lock.'); throw error; }
  try {
    fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, started: new Date().toISOString() }));
    return await operation();
  } finally { fs.closeSync(fd); fs.unlinkSync(lock); }
}

function writeState(root, name, value) {
  const { directory, file } = statePath(root, name);
  const temporary = path.join(directory, `${name}.${crypto.randomUUID()}.tmp`);
  try {
    const contents = JSON.stringify({ ...value, version: VERSION }, null, 2) + '\n';
    if (Buffer.byteLength(contents) > 1024 * 1024) throw Error('Workflow record is too large');
    const fd = fs.openSync(temporary, 'wx', 0o600);
    try { fs.writeFileSync(fd, contents); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(temporary, file);
  } finally { if (fs.existsSync(temporary)) fs.unlinkSync(temporary); }
}

module.exports = { VERSION, digest, fileDigest, git, gitFiles, privateFile, generated, safePath, fileManifest, sourceFingerprint, readState, writeState, locked };
