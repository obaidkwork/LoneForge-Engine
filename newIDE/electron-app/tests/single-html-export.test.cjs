
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, mkdir, rm, writeFile, readFile, readdir } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { buildSingleHtml, packageSingleHtml } = require('../app/SingleHtmlExport');
async function fixture(t, { resource, code, script = 'code0.js', extra } = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'loneforge-single-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const gameDirectory = path.join(root, 'game');
  const outputDirectory = path.join(root, 'out');
  await mkdir(gameDirectory); await mkdir(outputDirectory);
  const data = { resources: { resources: [resource || { kind: 'image', name: 'art', file: 'sprite.png' }] } };
  const contents = {
    'index.html': '<html><head><link rel="manifest" href="manifest.webmanifest"><script src="' +
      script + '" crossorigin="anonymous"></script><script src="data.js"></script></head><body></body></html>',
    'manifest.webmanifest': '{}',
    'code0.js': code || 'var safe = "</script>";',
    'data.js': 'gdjs.projectData = ' + JSON.stringify(data) + ';\ngdjs.runtimeGameOptions = {};',
    'sprite.png': Buffer.from('local-image'),
    'LICENSE.GDevelop.txt': 'License notice',
    ...extra,
  };
  await Promise.all(Object.entries(contents).map(([key, content]) => writeFile(path.join(gameDirectory, key), content)));
  return { gameDirectory, outputDirectory };
}
test('embeds scripts and image bytes, preserves the notice and blocks external loads', async t => {
  const { gameDirectory } = await fixture(t);
  const html = await buildSingleHtml(gameDirectory);
  assert.match(html, /data:image\/png;base64,bG9jYWwtaW1hZ2U=/);
  assert.match(html, /"<\\\/script>"/);
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /License notice/);
  assert.doesNotMatch(html, /<script\s+src|manifest\.webmanifest/);
});
test('never replaces existing or concurrent exports', async t => {
  const options = await fixture(t);
  const first = path.join(options.outputDirectory, 'Play.html');
  await writeFile(first, 'Sentinel', { flag: 'wx' });
  const outputs = await Promise.all([packageSingleHtml(options), packageSingleHtml(options)]);
  assert.deepEqual(outputs.map(output => path.basename(output)).sort(), ['Play (2).html', 'Play (3).html']);
  assert.equal(await readFile(first, 'utf8'), 'Sentinel');
  assert.deepEqual((await readdir(options.outputDirectory)).sort(), ['Play (2).html', 'Play (3).html', 'Play.html']);
});
test('rejects linked assets, unsupported resources, custom networking, missing files and traversal', async t => {
  const cases = [
    { resource: { kind: 'image', name: 'remote', file: 'https://example.test/asset.png' } },
    { resource: { kind: 'json', name: 'config', file: 'level.json' } },
    { resource: { kind: 'image', name: 'outside', file: '../sprite.png' } },
    { resource: { kind: 'image', name: 'missing', file: 'missing.png' } },
    { code: 'gdjs.evtTools.network.sendAsyncRequest("https://example.test/")' },
    { code: 'gdjs.evtTools.window.openURL(runtimeScene, "https://example.test/")' },
    { script: 'https://example.test/boot.js' },
    { extra: { 'helper.wasm': 'wasm' } },
  ];
  for (const flags of cases) {
    const options = await fixture(t, flags);
    await assert.rejects(packageSingleHtml(options), /Use the standard HTML5 export instead/);
    assert.deepEqual(await readdir(options.outputDirectory), []);
  }
});
