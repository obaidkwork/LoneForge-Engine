/**
 * @type {import('electron-builder').Configuration}
 * @see https://www.electron.build/configuration/configuration
 */
const config = {
  appId: 'com.loneforgegames.engine',
  directories: {
    app: 'app',
    buildResources: 'build',
    output: 'dist',
  },
  extraResources: [
    {
      from: '../app/resources/GDJS',
      to: 'GDJS',
    },
    {
      from: '../app/resources/preview_node_modules',
      to: 'preview_node_modules',
    },
  ],
  linux: {
    target: [
      {
        target: 'AppImage',
        arch: ['x64', 'arm64'],
      },
      {
        target: 'zip',
        arch: ['x64', 'arm64'],
      },
      {
        target: 'deb',
        arch: ['x64', 'arm64'],
      },
    ],
  },
  mac: {
    category: 'public.app-category.developer-tools',
    hardenedRuntime: true,
    // Electron does not run on older versions: this also prevents them from being auto-updated to it.
    minimumSystemVersion: '13.0',
    entitlements: './build/entitlements.mac.inherit.plist',
    target: {
      target: 'default',
      arch: ['universal'],
    },
    mergeASARs: false,
    x64ArchFiles:
      'Contents/Resources/app.asar.unpacked/node_modules/steamworks.js/dist/osx/steamworksjs.darwin-*.node',
  },
  win: {
    executableName: 'LoneForge Engine',
    icon: 'build/loneforge.ico',
    extraResources: [
      {
        from: 'build/loneforge.ico',
        // A dedicated icon location updates Windows' cache key on upgrades.
        to: 'branding/loneforge-start-menu-v2.ico',
      },
    ],
    target: [
      { target: 'nsis', arch: ['x64'] },
      { target: 'zip', arch: ['x64'] },
    ],
  },
  nsis: {
    createStartMenuShortcut: true,
    installerIcon: 'build/loneforge.ico',
    uninstallerIcon: 'build/loneforge.ico',
    oneClick: false,
    allowToChangeInstallationDirectory: true,
  },
  afterSign: 'scripts/electron-builder-after-sign.js',
  // Private pre-release builds never publish or target an upstream feed.
  publish: null,
};

if (process.platform === 'win32') {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const prepareLoneForgeSetup = require('./scripts/loneforge-setup-script.cjs');
  const templates = path.join(
    path.dirname(require.resolve('app-builder-lib/package.json')),
    'templates', 'nsis'
  );
  config.nsis.script = prepareLoneForgeSetup(
    templates,
    fs.mkdtempSync(path.join(os.tmpdir(), 'loneforge-nsis-'))
  );
  const portableRuntime = process.env.LF_PORTABLE_WINDOWS_RUNTIME_DIR ||
    path.join(path.dirname(require.resolve('electron/package.json')), 'dist');
  const electronVersion = require('./package.json').devDependencies.electron;
  if (
    !fs.existsSync(path.join(portableRuntime, 'electron.exe')) ||
    fs.readFileSync(path.join(portableRuntime, 'version'), 'utf8').trim() !== electronVersion
  ) {
    throw new Error('The portable export runtime must match Electron ' + electronVersion);
  }
  config.win.extraResources.push({
    from: portableRuntime,
    to: 'portable-windows-runtime',
    filter: ['**/*', '!resources/default_app.asar'],
  });
  config.nsis.allowElevation = true;
  // Keep the shortcut registered for uninstall, but create it only at Finish.
  config.nsis.createDesktopShortcut = true;
  config.nsis.installerLanguages = ['en_US'];
}

if (process.env.GD_PORTABLE_BUILD === 'true') {
  config.mac.identity = null;
  config.mac.hardenedRuntime = false;
  config.afterSign = undefined;
  // Exclude .exe from signing so signIf() never reaches signtool.
  config.win.signExts = ['!.exe'];
  console.log(
    'ℹ️ GD_PORTABLE_BUILD is set — skipping macOS signing/notarization and Windows Authenticode (exe signing).'
  );
} else if (
  process.env.GD_SIGNTOOL_SUBJECT_NAME &&
  process.env.GD_SIGNTOOL_THUMBPRINT
) {
  config.win.signtoolOptions = {};
  config.win.signtoolOptions.certificateSubjectName =
    process.env.GD_SIGNTOOL_SUBJECT_NAME;
  config.win.signtoolOptions.certificateSha1 =
    process.env.GD_SIGNTOOL_THUMBPRINT;

  // electron-builder default signtool.exe is not sufficient for some reason.
  if (!process.env.SIGNTOOL_PATH) {
    console.error(
      "❌ SIGNTOOL_PATH is not specified - signing won't work with the builtin signtool provided by electron-builder."
    );
  } else {
    console.log(
      'ℹ️ SIGNTOOL_PATH is specified and set to:',
      process.env.SIGNTOOL_PATH
    );
  }

  // Seems required, see https://github.com/electron-userland/electron-builder/issues/6158#issuecomment-1587045539.
  config.win.signtoolOptions.signingHashAlgorithms = ['sha256'];
  console.log(
    'ℹ️ Set Windows build signing options:',
    config.win.signtoolOptions
  );
} else {
  console.log('ℹ️ No Windows build signing options set.');
}

module.exports = config;
