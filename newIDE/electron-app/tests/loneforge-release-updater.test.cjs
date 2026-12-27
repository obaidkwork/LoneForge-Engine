'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises'),
  path = require('node:path'),
  os = require('node:os'),
  crypto = require('node:crypto');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const {
  LoneForgeReleaseUpdater,
  selectRelease,
  parseRelease,
  installerName,
  zipName,
  assetURL,
  sha256,
  extractInstaller,
} = require('../app/LoneForgeReleaseUpdater.cjs');
const exe = Buffer.from('MZ synthetic test-only installer; never executable');
const sha = b =>
  crypto
    .createHash('sha256')
    .update(b)
    .digest('hex');
const release = (version, payload = exe, zip = false, overrides = {}) => {
  const name = zip ? zipName(version) : installerName(version);
  return {
    tag_name: 'v' + version,
    draft: false,
    published_at: '2026-12-27T00:00:00Z',
    body: 'LoneForge-specific notes for ' + version,
    assets: [
      {
        name,
        state: 'uploaded',
        size: payload.length,
        digest: 'sha256:' + sha(payload),
        browser_download_url: assetURL(version, name),
      },
    ],
    ...overrides,
  };
};
const quiet = { warn: () => {} };
async function setup(
  t,
  {
    releases = [release('0.1.0-preview.9')],
    payload = exe,
    installedVersion = '0.1.0-preview.8',
    fetchImpl,
    extract,
  } = {}
) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'lf-updater-test-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const events = [],
    launches = [],
    requests = [];
  const defaultFetch = async url => {
    requests.push(url);
    return url.startsWith('https://api.github.com/')
      ? new Response(JSON.stringify(releases), { status: 200 })
      : new Response(payload, { status: 200 });
  };
  const opts = {
    installedVersion,
    cacheDir: dir,
    notify: s => events.push(s),
    fetchImpl: fetchImpl || defaultFetch,
    launch: async p => {
      launches.push(p);
    },
    log: quiet,
    ...(extract ? { extract } : {}),
  };
  return {
    dir,
    events,
    launches,
    requests,
    opts,
    updater: new LoneForgeReleaseUpdater(opts),
  };
}
test('selects the highest newer valid preview and ignores drafts and foreign names', () => {
  const releases = [
    release('0.1.0-preview.10'),
    release('0.1.0-preview.9'),
    release('0.1.0-preview.11', exe, false, { draft: true }),
    { tag_name: 'vGDevelop6', published_at: '2026' },
  ];
  assert.equal(
    selectRelease(releases, '0.1.0-preview.8').version,
    '0.1.0-preview.10'
  );
});
test('stable builds do not opt into previews; preview graduates to stable', () => {
  assert.equal(selectRelease([release('0.2.0-preview.1')], '0.1.0'), null);
  assert.equal(
    selectRelease([release('0.1.0')], '0.1.0-preview.8').version,
    '0.1.0'
  );
});
test('same and older versions do not update', () =>
  assert.equal(
    selectRelease(
      [release('0.1.0-preview.7'), release('0.1.0-preview.8')],
      '0.1.0-preview.8'
    ),
    null
  ));
test('reject non-GitHub paths, mismatched name, missing digest, invalid version', () => {
  const r = release('0.1.0-preview.9');
  r.assets[0].browser_download_url = 'https://example.com/evil.exe';
  assert.equal(parseRelease(r).asset, null);
  assert.throws(() => selectRelease([r], '0.1.0-preview.8'), /no verified/);
  const r2 = release('0.1.0-preview.9');
  r2.assets[0].digest = 'unknown';
  assert.equal(parseRelease(r2).asset, null);
  assert.equal(parseRelease({ tag_name: 'v../bad', published_at: 'x' }), null);
});
test('automatic check downloads, verifies, reports progress and never launches until explicit install', async t => {
  const { updater, launches, events, requests } = await setup(t);
  const result = await updater.check();
  assert.equal(result.status, 'update-downloaded');
  assert.equal(result.info.version, '0.1.0-preview.9');
  assert.match(result.info.releaseNotes, /LoneForge-specific/);
  assert.ok(events.some(e => e.status === 'download-progress'));
  assert.equal(launches.length, 0);
  assert.equal(requests.length, 2);
  assert.equal((await updater.install()).ok, true);
  assert.equal(launches.length, 1);
});
test('manual check coalesces and downloads even when background check is running', async t => {
  const { updater, events, requests } = await setup(t);
  const a = updater.check(),
    b = updater.check({ explicit: true });
  assert.equal(a, b);
  await a;
  assert.equal(requests.length, 2);
  assert.ok(events.some(e => e.explicit));
  assert.equal(updater.status.status, 'update-downloaded');
});
test('no update and explicit offline error', async t => {
  const a = await setup(t, { releases: [release('0.1.0-preview.7')] });
  assert.equal(
    (await a.updater.check({ explicit: true })).status,
    'update-not-available'
  );
  assert.equal(a.requests.length, 1);
  const b = await setup(t, {
    fetchImpl: async () => {
      throw Error('offline');
    },
  });
  assert.equal((await b.updater.check({ explicit: true })).status, 'error');
  assert.equal(b.launches.length, 0);
});
test('incorrect download SHA never reaches ready or launch', async t => {
  const bad = Buffer.from(exe);
  bad[bad.length - 1] ^= 1;
  const { updater, launches } = await setup(t, { payload: bad });
  assert.equal((await updater.check()).status, 'error');
  assert.equal((await updater.install()).ok, false);
  assert.equal(launches.length, 0);
});
test('tampering after download prevents installer launch', async t => {
  const { updater, launches } = await setup(t);
  await updater.check();
  await fs.appendFile(updater.files('0.1.0-preview.9').file, 'tamper');
  assert.equal((await updater.install()).ok, false);
  assert.equal(launches.length, 0);
});
test('verified cache is restored offline and can be installed only on click', async t => {
  const { updater, opts, launches } = await setup(t);
  await updater.check();
  const restarted = new LoneForgeReleaseUpdater({
    ...opts,
    fetchImpl: async () => {
      throw Error('offline');
    },
  });
  assert.equal((await restarted.check()).status, 'update-downloaded');
  assert.equal(launches.length, 0);
  assert.equal((await restarted.install()).ok, true);
  assert.equal(launches.length, 1);
});
test('redirect to untrusted host is rejected without reading second host', async t => {
  const r = release('0.1.0-preview.9');
  const called = [];
  const { updater } = await setup(t, {
    fetchImpl: async url => {
      called.push(url);
      return url.startsWith('https://api.github.com/')
        ? new Response(JSON.stringify([r]))
        : new Response(null, {
            status: 302,
            headers: { location: 'https://evil.invalid/file.exe' },
          });
    },
  });
  assert.equal((await updater.check()).status, 'error');
  assert.equal(called.length, 2);
});
test(
  'trusted ZIP extraction extracts only exact installer, no other files',
  { skip: process.platform !== 'win32' },
  async t => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'lf-zip-test-'));
    t.after(() => fs.rm(dir, { recursive: true, force: true }));
    const version = '0.1.0-preview.9',
      name = installerName(version),
      input = path.join(dir, name),
      zip = path.join(dir, 'test.zip');
    await fs.writeFile(input, exe);
    const script =
      '$ErrorActionPreference="Stop"; Add-Type -AssemblyName System.IO.Compression; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[IO.Compression.ZipFile]::Open($env:LF_TEST_ZIP,[IO.Compression.ZipArchiveMode]::Create); try { [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($z,$env:LF_TEST_INPUT,$env:LF_TEST_NAME)|Out-Null; $e=$z.CreateEntry("../escape.txt"); $w=[IO.StreamWriter]::new($e.Open());try{$w.Write("do not extract")}finally{$w.Dispose()} } finally {$z.Dispose()}';
    await promisify(execFile)(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-EncodedCommand',
        Buffer.from(script, 'utf16le').toString('base64'),
      ],
      {
        env: {
          ...process.env,
          LF_TEST_ZIP: zip,
          LF_TEST_INPUT: input,
          LF_TEST_NAME: name,
        },
        windowsHide: true,
      }
    );
    const output = path.join(dir, 'extracted.exe');
    await extractInstaller(zip, output, name);
    assert.equal(await sha256(output), sha(exe));
    const payload = await fs.readFile(zip);
    const { updater, launches } = await setup(t, {
      releases: [release(version, payload, true)],
      payload,
    });
    assert.equal((await updater.check()).status, 'update-downloaded');
    assert.equal(await sha256(updater.files(version).file), sha(exe));
    assert.equal(launches.length, 0);
    assert.equal((await updater.install()).ok, true);
    assert.equal(launches.length, 1);
  }
);
