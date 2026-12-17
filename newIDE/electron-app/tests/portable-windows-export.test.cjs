const test = require('node:test');
const assert = require('node:assert/strict');
const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { packageGame, safeGameName, validWindowsPath } = require('../app/PortableWindowsExport');

test('normalizes names and rejects devices, UNC paths and alternate data streams', () => {
  assert.equal(safeGameName('CON.txt'), 'LoneForge Game');
  assert.equal(safeGameName('  My:Game? .  '), 'My-Game-');
  assert.equal(safeGameName('...'), 'LoneForge Game');
  assert.ok(validWindowsPath('C:\\Users\\Player\\À Game'));
  for (const invalid of ['C:relative', '/tmp', '\\\\server\\share', 'C:\\AUX', 'C:\\folder:stream']) {
    assert.ok(!validWindowsPath(invalid), invalid);
  }
});

test('chooses unique names for simultaneous exports and preserves existing files', async t => {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), 'lf-portable-test-'));
  t.after(() => fsp.rm(root, { recursive: true, force: true }));
  const runtime = path.join(root, 'runtime'), gameDirectory = path.join(root, 'game');
  const outputDirectory = path.join(root, 'output'), notice = path.join(root, 'NOTICE.txt');
  for (const directory of [runtime, gameDirectory, outputDirectory]) await fsp.mkdir(directory);
  for (const n of ['electron.exe', 'LICENSE', 'LICENSES.chromium.html']) await fsp.writeFile(path.join(runtime, n), n);
  for (const n of ['index.html', 'data.js']) await fsp.writeFile(path.join(gameDirectory, n), n);
  await fsp.writeFile(notice, 'license');
  const existing = path.join(outputDirectory, 'Test - Windows x64.zip');
  await fsp.writeFile(existing, 'Existing content');
  const inputs = { runtime, gameDirectory, outputDirectory, notice, name: 'Test' };
  const result = await Promise.all([packageGame(inputs), packageGame(inputs)]);
  assert.equal(new Set(result).size, 2);
  assert.deepEqual(result.map(p => path.basename(p)).sort(), ['Test - Windows x64 (2).zip', 'Test - Windows x64 (3).zip']);
  assert.equal(await fsp.readFile(existing, 'utf8'), 'Existing content');
  for (const p of result) {
    const zip = await fsp.readFile(p);
    assert.equal(zip.subarray(0, 4).toString('hex'), '504b0304');
    const files = new Map();
    const end = zip.lastIndexOf(Buffer.from('504b0506', 'hex'));
    assert.ok(end >= 0);
    let offset = zip.readUInt32LE(end + 16);
    for (let i = 0; i < zip.readUInt16LE(end + 10); i++) {
      assert.equal(zip.readUInt32LE(offset), 0x02014b50);
      const nameLength = zip.readUInt16LE(offset + 28);
      const name = zip.toString('utf8', offset + 46, offset + 46 + nameLength);
      files.set(name, zip.readUInt32LE(offset + 24));
      offset += 46 + nameLength + zip.readUInt16LE(offset + 30) + zip.readUInt16LE(offset + 32);
    }
    for (const n of ['Play.exe', 'resources/app/game/index.html', 'resources/app/main.cjs',
      'resources/app/package.json', 'resources/app/game.json', 'README.txt', 'LICENSE.GDevelop.txt']) {
      assert.ok(files.get(n) > 0, n + ' missing or empty');
    }
  }
  assert.equal((await fsp.readdir(outputDirectory)).length, 3);

  await fsp.unlink(path.join(gameDirectory, 'data.js'));
  await assert.rejects(() => packageGame(inputs), /data\.js/);
  assert.equal((await fsp.readdir(outputDirectory)).length, 3);
});
