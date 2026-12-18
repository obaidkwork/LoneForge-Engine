const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { pipeline } = require('node:stream/promises');
const archiver = require('archiver');
const { packageSingleHtml } = require('./SingleHtmlExport');

const runtimeFolderName = 'portable-windows-runtime';
const shellFile = path.join(__dirname, 'PortableWindowsGame.cjs');
const validWindowsPath = value =>
  typeof value === 'string' && /^[a-z]:[\\/]/i.test(value) &&
  !/[\u0000-\u001f]/.test(value) &&
  // No UNC, alternate data streams, or Win32 reserved special names.
  !value.slice(2).split(/[\\/]/).some(part =>
    /[:*?"<>|]/.test(part) || /^(CON|PRN|AUX|NUL|COM[0-9¹²³]|LPT[0-9¹²³])(?:\.|$)/i.test(part.replace(/[ .]+$/, ''))
  );

function safeGameName(value) {
  const name = (typeof value === 'string' ? value : '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .trim().slice(0, 70).replace(/[. ]+$/, '');
  if (!name || /^(CON|PRN|AUX|NUL|COM[0-9¹²³]|LPT[0-9¹²³])(?:\.|$)/i.test(name)) {
    return 'LoneForge Game';
  }
  return name;
}

function size(value, fallback) {
  return Number.isFinite(value) ? Math.min(3840, Math.max(320, Math.round(value))) : fallback;
}

async function listFiles(base, prefix = '') {
  const files = [];
  for (const item of await fsp.readdir(path.join(base, prefix), { withFileTypes: true })) {
    if (/[:\\/]/.test(item.name)) throw new Error('An export contains an invalid filename.');
    const relative = path.posix.join(prefix, item.name);
    if (item.isDirectory()) files.push(...await listFiles(base, relative));
    else if (item.isFile()) files.push(relative);
    else throw new Error('An export contains a link or unsupported file.');
  }
  return files;
}

async function requireRegularFile(file) {
  if (!(await fsp.lstat(file)).isFile()) throw new Error('The export input is not a regular file.');
}

async function publishWithoutReplacing(temporaryZip, destination, title) {
  for (let n = 1; n <= 1000; n++) {
    const target = path.join(destination, title + ' - Windows x64' + (n === 1 ? '' : ' (' + n + ')') + '.zip');
    try {
      await fsp.link(temporaryZip, target);
      return target;
    } catch (error) {
      if (error.code === 'EEXIST') continue;
      if (!['EPERM', 'ENOSYS', 'ENOTSUP', 'EOPNOTSUPP', 'EXDEV'].includes(error.code)) throw error;
      // FAT and some removable drives don't support hard links.
      try {
        await fsp.copyFile(temporaryZip, target, fs.constants.COPYFILE_EXCL);
        return target;
      } catch (copyError) {
        if (copyError.code !== 'EEXIST') throw copyError;
      }
    }
  }
  throw new Error('Too many exports have this name. Choose a different folder.');
}

async function packageGame({ runtime, gameDirectory, outputDirectory, notice, name, width, height }) {
  const title = safeGameName(name);
  const destination = await fsp.realpath(outputDirectory);
  if (!(await fsp.stat(destination)).isDirectory()) throw new Error('Choose an existing output folder.');
  await Promise.all([
    requireRegularFile(path.join(runtime, 'electron.exe')),
    requireRegularFile(notice),
    requireRegularFile(path.join(runtime, 'LICENSE')),
    requireRegularFile(path.join(runtime, 'LICENSES.chromium.html')),
    requireRegularFile(path.join(gameDirectory, 'index.html')),
    requireRegularFile(path.join(gameDirectory, 'data.js')),
  ]);
  const [runtimeFiles, gameFiles] = await Promise.all([listFiles(runtime), listFiles(gameDirectory)]);
  const archive = archiver('zip', { zlib: { level: 6 } });
  // Write privately in the destination volume so that publishing can use a hard link.
  const temporaryDirectory = await fsp.mkdtemp(path.join(destination, '.loneforge-export-'));
  const temporaryZip = path.join(temporaryDirectory, 'game.zip');
  try {
    archive.on('warning', error => archive.destroy(error));
    const writing = pipeline(archive, fs.createWriteStream(temporaryZip, { flags: 'wx' }));
    // Handle the error even if it arrives while files are still being queued.
    void writing.catch(() => {});
    try {
      for (const file of runtimeFiles) {
        if (file === 'resources/default_app.asar' || file === 'version') continue;
        archive.file(path.join(runtime, file), { name: file === 'electron.exe' ? 'Play.exe' : file });
      }
      for (const file of gameFiles) {
        archive.file(path.join(gameDirectory, file), { name: 'resources/app/game/' + file });
      }
      archive.file(notice, { name: 'LICENSE.GDevelop.txt' });
      archive.file(shellFile, { name: 'resources/app/main.cjs' });
      const metadata = [
        ['package.json', 'resources/app/package.json', JSON.stringify({
          name: 'loneforge-portable-game', productName: title, version: '1.0.0', main: 'main.cjs',
        })],
        ['game.json', 'resources/app/game.json', JSON.stringify({
          title, width: size(width, 960), height: size(height, 540),
        })],
        ['README.txt', 'README.txt',
          title + '\r\n\r\nExtract the entire ZIP and double-click Play.exe. Keep all files together.\r\n' +
          'Windows x64, unsigned, offline gameplay; no installation required.\r\n'],
      ];
      for (const [basename, name, contents] of metadata) {
        const file = path.join(temporaryDirectory, basename);
        await fsp.writeFile(file, contents, { flag: 'wx' });
        archive.file(file, { name });
      }
      void Promise.resolve(archive.finalize()).catch(error => archive.destroy(error));
    } catch (error) {
      archive.destroy(error);
    }
    await writing;
    return await publishWithoutReplacing(temporaryZip, destination, title);
  } finally {
    await fsp.rm(temporaryDirectory, { recursive: true, force: true });
  }
}

function registerStagedGameExport({ ipcMain, isEditorFrame, resourcesDirectory, singleHtml = false }) {
  const prefix = singleHtml ? 'loneforge-single-html' : 'loneforge-portable';
  const sessions = new Map();
  const runtime = path.join(resourcesDirectory, runtimeFolderName);
  const authorize = event => {
    if (!isEditorFrame(event)) throw new Error('Only the editor window can export a game.');
  };
  async function cleanup(id) {
    const record = sessions.get(id);
    if (!record) return;
    sessions.delete(id);
    record.sender.removeListener('destroyed', record.onDestroyed);
    await fsp.rm(record.root, { recursive: true, force: true });
  }
  ipcMain.handle(prefix + '-prepare', async (event, outputDirectory) => {
    authorize(event);
    if (!singleHtml && (process.platform !== 'win32' || process.arch !== 'x64' ||
        !fs.existsSync(path.join(runtime, 'electron.exe')))) {
      throw new Error('This build does not include the Portable Windows x64 runtime.');
    }
    if (!validWindowsPath(outputDirectory)) throw new Error('Choose an existing folder on a Windows drive.');
    const output = await fsp.realpath(outputDirectory);
    if (!validWindowsPath(output) || !(await fsp.stat(output)).isDirectory()) {
      throw new Error('Choose an existing folder on a Windows drive.');
    }
    if ([...sessions.values()].some(record => record.sender === event.sender)) throw new Error('An export is already running.');
    const id = randomUUID();
    const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix + '-'));
    const record = { root, output, sender: event.sender, running: false };
    record.onDestroyed = () => { if (!record.running) void cleanup(id).catch(console.error); };
    event.sender.once('destroyed', record.onDestroyed);
    sessions.set(id, record);
    return { id, folder: root };
  });
  ipcMain.handle(prefix + '-finish', async (event, id, settings) => {
    authorize(event);
    const record = sessions.get(id);
    if (!record || record.sender !== event.sender || record.running) throw new Error('Invalid or expired export.');
    record.running = true;
    try {
      if (singleHtml) return await packageSingleHtml({
        gameDirectory: record.root,
        outputDirectory: record.output,
      });
      return await packageGame({
        runtime,
        notice: path.join(resourcesDirectory, 'GDJS', 'Runtime', 'Electron', 'LICENSE.GDevelop.txt'),
        gameDirectory: record.root,
        outputDirectory: record.output,
        name: settings.name, width: settings.width, height: settings.height,
      });
    } finally {
      await cleanup(id);
    }
  });
  ipcMain.handle(prefix + '-discard', async (event, id) => {
    authorize(event);
    const record = sessions.get(id);
    if (record && record.sender === event.sender && !record.running) await cleanup(id);
  });
}

module.exports = { registerStagedGameExport, packageGame, safeGameName, validWindowsPath };
