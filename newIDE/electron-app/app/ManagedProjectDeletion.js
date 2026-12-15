const fs = require('node:fs/promises');
const path = require('node:path');
const MARKER = '.loneforge-project';

const normalize = value => {
  const resolved = path.resolve(value);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
};

const within = (parent, target) => {
  const relative = path.relative(normalize(parent), normalize(target));
  return relative === '' || (
    relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)
  );
};

const identity = stats => [stats.dev, stats.ino, stats.birthtimeMs].join(':');
const rejected = reason => ({ ok: false, reason });

async function inspectProjectFolder(fileIdentifier, {
  protectedDirectories = [],
  syncedDirectories = [],
  openFiles = [],
} = {}) {
  if (
    typeof fileIdentifier !== 'string' ||
    !path.isAbsolute(fileIdentifier) ||
    /^[\\/]{2}/.test(fileIdentifier) ||
    path.extname(fileIdentifier).toLowerCase() !== '.json'
  ) return rejected('unmanaged');

  const filePath = path.resolve(fileIdentifier);
  const folder = path.dirname(filePath);
  const filename = path.basename(filePath);
  if (folder === path.parse(folder).root ||
      normalize(path.join(folder, path.basename(folder) + '.json')) !== normalize(filePath) ||
      protectedDirectories.some(p => p && within(folder, p))) {
    return rejected('unmanaged');
  }
  if (
    syncedDirectories.some(p => p && within(p, folder)) ||
    folder.split(path.sep).some(segment => /^OneDrive(?:$| - )/i.test(segment))
  ) return rejected('synced');
  if (openFiles.some(p => p && within(folder, p))) return rejected('open');

  try {
    const [dir, file, canonicalFolder, canonicalFile] = await Promise.all([
      fs.lstat(folder), fs.lstat(filePath), fs.realpath(folder), fs.realpath(filePath),
    ]);
    if (
      !dir.isDirectory() || !file.isFile() ||
      dir.isSymbolicLink() || file.isSymbolicLink() ||
      normalize(canonicalFolder) !== normalize(folder) ||
      normalize(canonicalFile) !== normalize(filePath)
    ) return rejected('unmanaged');

    const markerPath = path.join(folder, MARKER);
    const marker = await fs.lstat(markerPath);
    if (!marker.isFile() || marker.isSymbolicLink() || marker.size > 4096) {
      return rejected('unmanaged');
    }
    const metadata = JSON.parse(await fs.readFile(markerPath, 'utf8'));
    if (!metadata || metadata.version !== 1 || metadata.projectFile !== filename) {
      return rejected('unmanaged');
    }
    return {
      ok: true,
      folder,
      filePath,
      identity: [identity(dir), identity(file), identity(marker)].join('|'),
    };
  } catch (error) {
    return rejected('unmanaged');
  }
}

async function permanentlyDeleteProjectFolder(
  fileIdentifier,
  confirmation,
  expectedIdentity,
  getPolicy
) {
  if (confirmation !== 'delete' || typeof expectedIdentity !== 'string') {
    return rejected('unconfirmed');
  }
  const plan = await inspectProjectFolder(fileIdentifier, getPolicy());
  if (!plan.ok) return plan;
  if (plan.identity !== expectedIdentity) return rejected('changed');
  // Re-check the window list after the asynchronous filesystem checks.
  if (getPolicy().openFiles.some(p => p && within(plan.folder, p))) {
    return rejected('open');
  }

  try {
    // inspectProjectFolder proved this exact folder was app-created, absolute,
    // and resolved in place; share, root, linked and protected paths were refused.
    await fs.rm(plan.folder, { recursive: true, force: false, maxRetries: 1 });
    return { ok: true };
  } catch (error) {
    return rejected('delete-failed');
  }
}

module.exports = { inspectProjectFolder, permanentlyDeleteProjectFolder };
