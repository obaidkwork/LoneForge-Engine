'use strict';
// Windows LoneForge releases are deliberately separate from upstream GDevelop versions.
// No install on app exit. Only install() can launch the verified branded installer.
const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const crypto = require('node:crypto');
const { Readable, Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { execFile, spawn } = require('node:child_process');
const { promisify } = require('node:util');
const semver = require('semver');

const REPO = 'obaidkwork/LoneForge-Engine';
const API = 'https://api.github.com/repos/' + REPO + '/releases?per_page=100';
const MAX_BYTES = 1500 * 1024 * 1024;
const validVersion = v =>
  typeof v === 'string' &&
  v.length <= 64 &&
  /^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?$/.test(v) &&
  semver.valid(v) === v;
const digestPattern = /^sha256:([0-9a-f]{64})$/i;
const installerName = v => 'LoneForge-Engine-v' + v + '-Windows-x64-Setup.exe';
const zipName = v => 'LoneForge-Engine-v' + v + '-Windows-x64.zip';
const assetURL = (v, name) =>
  'https://github.com/' + REPO + '/releases/download/v' + v + '/' + name;
function trustedDownloadURL(value) {
  try {
    const u = new URL(value);
    return (
      u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      [
        'github.com',
        'release-assets.githubusercontent.com',
        'objects.githubusercontent.com',
      ].includes(u.hostname)
    );
  } catch (_) {
    return false;
  }
}
function parseRelease(release) {
  if (
    !release ||
    release.draft ||
    typeof release.tag_name !== 'string' ||
    !release.tag_name.startsWith('v')
  )
    return null;
  const version = release.tag_name.slice(1);
  if (!validVersion(version) || !release.published_at) return null;
  const assets = Array.isArray(release.assets) ? release.assets : [];
  const names = [installerName(version), zipName(version)];
  let asset = null;
  for (const name of names) {
    const a = assets.find(
      x =>
        x &&
        x.name === name &&
        x.state === 'uploaded' &&
        x.browser_download_url === assetURL(version, name) &&
        Number.isSafeInteger(x.size) &&
        x.size > 0 &&
        x.size <= MAX_BYTES &&
        typeof x.digest === 'string' &&
        digestPattern.test(x.digest)
    );
    if (a) {
      asset = {
        name,
        url: a.browser_download_url,
        size: a.size,
        sha256: a.digest.slice(7).toLowerCase(),
      };
      break;
    }
  }
  return {
    version,
    asset,
    notes:
      typeof release.body === 'string' ? release.body.slice(0, 100000) : '',
    notesUrl: 'https://github.com/' + REPO + '/releases/tag/v' + version,
  };
}
function selectRelease(releases, installed) {
  if (!validVersion(installed) || !Array.isArray(releases))
    throw Error('Invalid LoneForge release information.');
  const all = releases
    .map(parseRelease)
    .filter(Boolean)
    .filter(r => semver.gt(r.version, installed));
  // Stable builds do not automatically opt into prerelease channels. Preview builds may advance to stable.
  const newer = all
    .filter(r => semver.prerelease(installed) || !semver.prerelease(r.version))
    .sort((a, b) => semver.rcompare(a.version, b.version));
  if (!newer.length) return null;
  const result = newer.find(r => r.asset);
  if (!result)
    throw Error(
      'A newer LoneForge release has no verified Windows installer yet.'
    );
  return result;
}
const sha256 = file =>
  new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256'),
      stream = fs.createReadStream(file);
    stream
      .on('error', reject)
      .on('data', b => hash.update(b))
      .on('end', () => resolve(hash.digest('hex')));
  });
const validSha = s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
async function isInstaller(file) {
  const h = await fsp.open(file, 'r');
  try {
    const b = Buffer.alloc(2);
    await h.read(b, 0, 2, 0);
    return b.toString('ascii') === 'MZ';
  } finally {
    await h.close();
  }
}
// Extract only the exact expected root file. Never extract arbitrary archive entries.
async function extractInstaller(zip, output, expectedName) {
  const script = [
    '$ErrorActionPreference="Stop"',
    'Add-Type -AssemblyName System.IO.Compression',
    'Add-Type -AssemblyName System.IO.Compression.FileSystem',
    '$z=[IO.Compression.ZipFile]::OpenRead($env:LF_UPDATE_ZIP)',
    'try {',
    '  $entry=@($z.Entries | Where-Object {$_.FullName -ceq $env:LF_UPDATE_ENTRY})',
    '  if($entry.Count -ne 1 -or $entry[0].Length -le 0 -or $entry[0].Length -gt 1572864000){throw "Invalid installer archive"}',
    '  $in=$entry[0].Open();$out=[IO.File]::Open($env:LF_UPDATE_OUTPUT,[IO.FileMode]::CreateNew)',
    '  try {$in.CopyTo($out)} finally {$out.Dispose();$in.Dispose()}',
    '} finally {$z.Dispose()}',
  ].join('\n');
  await promisify(execFile)(
    'powershell.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-EncodedCommand',
      Buffer.from(script, 'utf16le').toString('base64'),
    ],
    {
      windowsHide: true,
      timeout: 180000,
      env: {
        ...process.env,
        LF_UPDATE_ZIP: zip,
        LF_UPDATE_OUTPUT: output,
        LF_UPDATE_ENTRY: expectedName,
      },
    }
  );
}
async function fetchTrusted(fetchImpl, url, options = {}, redirects = 0) {
  if (!trustedDownloadURL(url) || redirects > 5)
    throw Error('Untrusted download redirect.');
  const response = await fetchImpl(url, { ...options, redirect: 'manual' });
  if ([301, 302, 303, 307, 308].includes(response.status)) {
    const location = response.headers.get('location');
    if (!location) throw Error('Invalid download redirect.');
    return fetchTrusted(
      fetchImpl,
      new URL(location, url).href,
      options,
      redirects + 1
    );
  }
  if (!response.ok || !response.body)
    throw Error(
      'LoneForge update download failed (HTTP ' + response.status + ').'
    );
  return response;
}

class LoneForgeReleaseUpdater {
  constructor({
    installedVersion,
    cacheDir,
    notify,
    fetchImpl = global.fetch,
    extract = extractInstaller,
    launch = null,
    now = Date.now,
    log = console,
  }) {
    this.installedVersion = installedVersion;
    this.cacheDir = cacheDir;
    this.notify = notify;
    this.fetchImpl = fetchImpl;
    this.extract = extract;
    this.launch =
      launch ||
      (file => {
        const child = spawn(file, [], {
          detached: true,
          stdio: 'ignore',
          windowsHide: false,
        });
        return new Promise((resolve, reject) => {
          child.once('error', reject);
          child.once('spawn', () => {
            child.unref();
            resolve();
          });
        });
      });
    this.now = now;
    this.log = log;
    this.status = { status: 'unknown', message: '', installedVersion };
    this.inFlight = null;
    this.ready = null;
    this.explicit = false;
    this.lastCheck = 0;
    this.installing = false;
  }
  emit(status, message, release, more = {}) {
    this.status = {
      status,
      message,
      installedVersion: this.installedVersion,
      explicit: this.explicit,
      ...more,
    };
    if (release)
      this.status.info = {
        version: release.version,
        releaseNotes: release.notes,
        releaseUrl: release.notesUrl,
      };
    this.notify(this.status);
    return this.status;
  }
  // Cache records never supply a file path. It is derived from validated semver.
  files(v) {
    if (!validVersion(v)) throw Error('Invalid release version.');
    const dir = path.join(this.cacheDir, v);
    return {
      dir,
      file: path.join(dir, installerName(v)),
      zip: path.join(dir, zipName(v)),
      part: path.join(dir, 'download.part'),
      extracted: path.join(dir, 'installer.part'),
      record: path.join(dir, 'verified.json'),
    };
  }
  async validateReady(release) {
    const files = this.files(release.version);
    try {
      const record = JSON.parse(await fsp.readFile(files.record, 'utf8'));
      if (
        record.version !== release.version ||
        record.assetSha !== release.asset.sha256 ||
        !validSha(record.installerSha)
      )
        return false;
      if (
        (await sha256(files.file)) !== record.installerSha ||
        !(await isInstaller(files.file))
      )
        return false;
      if (
        release.asset.name === installerName(release.version) &&
        record.installerSha !== release.asset.sha256
      )
        return false;
      this.ready = { release, installerSha: record.installerSha };
      return true;
    } catch (_) {
      return false;
    }
  }
  async restoreReady() {
    try {
      const dirs = await fsp.readdir(this.cacheDir, { withFileTypes: true });
      const versions = dirs
        .filter(
          d =>
            d.isDirectory() &&
            validVersion(d.name) &&
            semver.gt(d.name, this.installedVersion) &&
            (semver.prerelease(this.installedVersion) ||
              !semver.prerelease(d.name))
        )
        .map(d => d.name)
        .sort(semver.rcompare);
      for (const version of versions) {
        const file = this.files(version).record;
        try {
          const r = JSON.parse(await fsp.readFile(file, 'utf8'));
          const release = r.release;
          if (
            !release ||
            release.version !== version ||
            !release.asset ||
            !validSha(release.asset.sha256) ||
            ![installerName(version), zipName(version)].includes(
              release.asset.name
            ) ||
            release.asset.url !== assetURL(version, release.asset.name) ||
            release.notesUrl !==
              'https://github.com/' + REPO + '/releases/tag/v' + version
          )
            continue;
          if (await this.validateReady(release)) {
            this.emit(
              'update-downloaded',
              'Update downloaded. Install when you are ready.',
              release
            );
            return true;
          }
        } catch (_) {}
      }
    } catch (_) {}
    return false;
  }
  async download(release) {
    const files = this.files(release.version);
    await fsp.mkdir(files.dir, { recursive: true });
    if (await this.validateReady(release)) return;
    // Delete only our own partial/generated files, never an arbitrary archive path.
    for (const file of [
      files.part,
      files.extracted,
      files.file,
      files.zip,
      files.record,
    ])
      await fsp.rm(file, { force: true });
    const res = await fetchTrusted(this.fetchImpl, release.asset.url, {
      headers: { 'User-Agent': 'LoneForge-Engine-Updater' },
      signal: AbortSignal.timeout(30 * 60 * 1000),
    });
    const hash = crypto.createHash('sha256');
    let bytes = 0,
      lastPerc = -1;
    const expected = release.asset.size;
    const sink = new Transform({
      transform: (chunk, _enc, cb) => {
        bytes += chunk.length;
        if (bytes > expected || bytes > MAX_BYTES)
          return cb(Error('Download size exceeds release metadata.'));
        hash.update(chunk);
        const p = Math.floor((bytes / expected) * 100);
        if (p !== lastPerc) {
          lastPerc = p;
          this.emit('download-progress', 'Downloading update…', release, {
            percent: p,
            transferred: bytes,
            total: expected,
          });
        }
        cb(null, chunk);
      },
    });
    try {
      await pipeline(
        Readable.fromWeb(res.body),
        sink,
        fs.createWriteStream(files.part, { flags: 'wx' })
      );
      if (bytes !== expected || hash.digest('hex') !== release.asset.sha256)
        throw Error(
          'Update checksum did not match GitHub. Nothing was installed.'
        );
      if (release.asset.name.endsWith('.zip')) {
        await fsp.rename(files.part, files.zip);
        await this.extract(
          files.zip,
          files.extracted,
          installerName(release.version)
        );
        await fsp.rename(files.extracted, files.file);
      } else await fsp.rename(files.part, files.file);
      if (!(await isInstaller(files.file)))
        throw Error('The update is not a Windows executable.');
      const installerSha = await sha256(files.file);
      await fsp.writeFile(
        files.record,
        JSON.stringify({
          version: release.version,
          assetSha: release.asset.sha256,
          installerSha,
          release,
        }),
        { flag: 'wx' }
      );
      this.ready = { release, installerSha };
      // ZIP was already hashed and extracted. Keep only the installer.
      await fsp.rm(files.zip, { force: true });
    } catch (error) {
      for (const file of [
        files.part,
        files.extracted,
        files.file,
        files.zip,
        files.record,
      ])
        await fsp.rm(file, { force: true }).catch(() => {});
      throw error;
    }
  }
  check({ explicit = false } = {}) {
    if (explicit) this.explicit = true;
    if (this.inFlight) {
      if (explicit) this.notify({ ...this.status, explicit: true });
      return this.inFlight;
    }
    if (
      !explicit &&
      this.lastCheck &&
      this.now() - this.lastCheck < 5 * 60 * 1000
    )
      return Promise.resolve(this.status);
    this.lastCheck = this.now();
    this.explicit = !!explicit;
    this.inFlight = this.runCheck().finally(() => {
      this.inFlight = null;
      this.explicit = false;
    });
    return this.inFlight;
  }
  async runCheck() {
    if (!validVersion(this.installedVersion))
      return this.emit('error', 'This build has no LoneForge release version.');
    if (!this.ready) await this.restoreReady();
    this.emit('checking-for-update', 'Checking for LoneForge updates…');
    try {
      const response = await this.fetchImpl(API, {
        headers: {
          'User-Agent': 'LoneForge-Engine-Updater',
          Accept: 'application/vnd.github+json',
        },
        redirect: 'error',
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok)
        throw Error(
          'Unable to check GitHub releases (HTTP ' + response.status + ').'
        );
      const data = await response.json();
      const release = selectRelease(data, this.installedVersion);
      if (!release) {
        this.ready = null;
        return this.emit(
          'update-not-available',
          'You are using the latest LoneForge release.'
        );
      }
      if (this.ready && this.ready.release.version !== release.version)
        this.ready = null;
      this.emit(
        'update-available',
        'A new LoneForge version is available.',
        release
      );
      await this.download(release);
      return this.emit(
        'update-downloaded',
        'Update downloaded. Install when you are ready.',
        release
      );
    } catch (error) {
      this.log.warn('LoneForge update check failed:', error.message);
      if (this.ready)
        return this.emit(
          'update-downloaded',
          'Downloaded update is ready. Online check unavailable.',
          this.ready.release
        );
      return this.emit(
        'error',
        error.message || 'Unable to check for LoneForge updates.'
      );
    }
  }
  async install() {
    if (
      this.installing ||
      this.inFlight ||
      !this.ready ||
      this.status.status !== 'update-downloaded'
    )
      return { ok: false, error: 'No verified update is ready to install.' };
    this.installing = true;
    try {
      const { release, installerSha } = this.ready;
      const { file } = this.files(release.version);
      if ((await sha256(file)) !== installerSha || !(await isInstaller(file)))
        throw Error(
          'The downloaded installer failed its integrity check. Please check for updates again.'
        );
      await this.launch(file);
      return { ok: true };
    } catch (error) {
      this.ready = null;
      this.emit('error', error.message);
      return { ok: false, error: error.message };
    } finally {
      this.installing = false;
    }
  }
}
module.exports = {
  LoneForgeReleaseUpdater,
  selectRelease,
  parseRelease,
  validVersion,
  installerName,
  zipName,
  assetURL,
  extractInstaller,
  sha256,
};
