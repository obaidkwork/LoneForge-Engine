const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  inspectProjectFolder,
  permanentlyDeleteProjectFolder,
} = require('../app/ManagedProjectDeletion');

const emptyPolicy = () => ({ openFiles: [] });
const exists = async value => fs.access(value).then(() => true, () => false);

async function fixture(t) {
  const temp = await fs.realpath(os.tmpdir());
  const parent = await fs.mkdtemp(path.join(temp, 'loneforge-delete-test-'));
  const folder = path.join(parent, 'Scratch Game');
  const file = path.join(folder, 'Scratch Game.json');
  const marker = path.join(folder, '.loneforge-project');
  await fs.mkdir(path.join(folder, 'assets'), { recursive: true });
  await fs.writeFile(file, '{}');
  await fs.writeFile(marker, JSON.stringify({ version: 1, projectFile: 'Scratch Game.json' }));
  await fs.writeFile(path.join(folder, 'assets', 'sample.png'), 'test');
  await fs.writeFile(path.join(parent, 'unrelated.txt'), 'leave alone');
  t.after(async () => {
    const checked = await fs.realpath(parent);
    assert.equal(path.dirname(checked), temp);
    assert.match(path.basename(checked), /^loneforge-delete-test-/);
    await fs.rm(checked, { recursive: true });
  });
  return { parent, folder, file, marker };
}

test('deletes only a verified dedicated scratch project after the exact confirmation', async t => {
  const { parent, folder, file } = await fixture(t);
  const plan = await inspectProjectFolder(file);
  assert.equal(plan.ok, true);
  assert.equal(plan.folder, folder);
  assert.deepEqual(
    await permanentlyDeleteProjectFolder(file, 'DELETE', plan.identity, emptyPolicy),
    { ok: false, reason: 'unconfirmed' }
  );
  assert.equal(await exists(file), true);
  assert.deepEqual(
    await permanentlyDeleteProjectFolder(file, 'delete', plan.identity, emptyPolicy),
    { ok: true }
  );
  assert.equal(await exists(folder), false);
  assert.equal(await exists(path.join(parent, 'unrelated.txt')), true);
});

test('refuses a shared, legacy or mismarked folder', async t => {
  const { file, marker } = await fixture(t);
  await fs.unlink(marker);
  assert.equal((await inspectProjectFolder(file)).reason, 'unmanaged');
  await fs.writeFile(marker, JSON.stringify({ version: 1, projectFile: '../x.json' }));
  assert.equal((await inspectProjectFolder(file)).reason, 'unmanaged');
  assert.equal(await exists(file), true);
});

test('refuses projects open in another window, synced or containing protected folders', async t => {
  const { parent, folder, file } = await fixture(t);
  assert.equal((await inspectProjectFolder(file, { openFiles: [file] })).reason, 'open');
  assert.equal((await inspectProjectFolder(file, { syncedDirectories: [parent] })).reason, 'synced');
  assert.equal((await inspectProjectFolder(file, { protectedDirectories: [folder] })).reason, 'unmanaged');
  const plan = await inspectProjectFolder(file);
  assert.equal((await permanentlyDeleteProjectFolder(file, 'delete', plan.identity, () =>
    ({ openFiles: [file] })
  )).reason, 'open');
});

test('does not follow a directory link to another project folder', async t => {
  const { parent, folder, file } = await fixture(t);
  const linkParent = path.join(parent, 'Link parent');
  await fs.mkdir(linkParent);
  const link = path.join(linkParent, path.basename(folder));
  await fs.symlink(folder, link, process.platform === 'win32' ? 'junction' : 'dir');
  assert.equal((await inspectProjectFolder(path.join(link, path.basename(file)))).reason, 'unmanaged');
  assert.equal(await exists(file), true);
});

test('rejects a different project file swapped in during the confirmation', async t => {
  const { folder, file } = await fixture(t);
  const plan = await inspectProjectFolder(file);
  await fs.rename(file, path.join(folder, 'kept-copy.json'));
  await fs.writeFile(file, '{"replacement":true}');
  assert.deepEqual(
    await permanentlyDeleteProjectFolder(file, 'delete', plan.identity, emptyPolicy),
    { ok: false, reason: 'changed' }
  );
  assert.equal(await exists(file), true);
});

test('removing a project preserves a neighboring folder linked from inside it', async t => {
  const { parent, folder, file } = await fixture(t);
  const neighbor = path.join(parent, 'Unrelated game');
  await fs.mkdir(neighbor);
  const untouched = path.join(neighbor, 'preserve.txt');
  await fs.writeFile(untouched, 'outside the project');
  await fs.symlink(neighbor, path.join(folder, 'linked-assets'), process.platform === 'win32' ? 'junction' : 'dir');
  const plan = await inspectProjectFolder(file);
  assert.equal(plan.ok, true);
  assert.equal((await permanentlyDeleteProjectFolder(file, 'delete', plan.identity, emptyPolicy)).ok, true);
  assert.equal(await fs.readFile(untouched, 'utf8'), 'outside the project');
});
