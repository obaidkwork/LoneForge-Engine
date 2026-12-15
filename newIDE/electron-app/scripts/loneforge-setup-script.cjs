const fs = require('node:fs');
const path = require('node:path');

module.exports = function prepareLoneForgeSetup(templateDir, destination) {
  const substitute = (input, needle, replacement) => {
    if (input.split(needle).length !== 2) {
      throw new Error('Unexpected electron-builder NSIS template: ' + needle);
    }
    return input.replace(needle, () => replacement);
  };
  const read = file => fs.readFileSync(path.join(templateDir, file), 'utf8').replace(/\r\n/g, '\n');
  const write = (name, contents) => fs.writeFileSync(path.join(destination, name), contents);
  fs.mkdirSync(destination, { recursive: true });
  const removal = require('./loneforge-removal-script.cjs')(read, destination, write, substitute);
  const assisted = read('assistedInstaller.nsh');
  // Stock NSIS reads a fixed-size block from a variable-length Shell buffer.
  // Registered paths and /D still take precedence. Do not dereference that buffer.
  const multiUser = read('multiUser.nsh');
  const knownFolder = multiUser.match(/^[ \t]+System::Store S\n[\s\S]*?^[ \t]+System::Store L$/m);
  if (!knownFolder || !knownFolder[0].includes('SHGetKnownFolderPath')) {
    throw new Error('Unexpected per-user NSIS folder lookup');
  }
  write('loneforge-multi-user.nsh', substitute(multiUser, knownFolder[0], [
    '    ${IfNot} ${FileExists} "$0\\*.*"',
    '      StrCpy $0 "$LOCALAPPDATA"',
    '    ${EndIf}',
  ].join('\n')));
  const init = assisted.indexOf('!macro initMultiUser');
  if (init < 0) throw new Error('NSIS initMultiUser is missing');
  write('loneforge-setup-init.nsh', assisted.slice(init));

  // A custom script does not receive electron-builder's pre-generated uninstaller.
  // Embed the same upstream Uninstall section and let NSIS write it at install time.
  let payload = substitute(read('include/installer.nsh'),
    'File "/oname=${UNINSTALL_FILENAME}" "${UNINSTALLER_OUT_FILE}"',
    removal ? removal.installedFile : 'WriteUninstaller "$INSTDIR\\${UNINSTALL_FILENAME}"');
  if (removal) {
    const line = '  WriteRegStr SHELL_CONTEXT "${UNINSTALL_REGISTRY_KEY}" UninstallString \'"$2" $0\'';
    payload = substitute(payload, line, removal.interactiveRegistration);
  }
  write('loneforge-payload.nsh', payload);
  let section = substitute(read('installSection.nsh'), '!include installer.nsh', '!include loneforge-payload.nsh');
  section = substitute(section, '!insertmacro addDesktopLink $keepShortcuts',
    '; Desktop shortcut is created only on the Finish page.');
  write('loneforge-install-section.nsh', section);
  // Never interpolate a user-selected Windows path into a shell command as the
  // stock process-close helper does. Ask the user to close the editor instead.
  const safeCheck = [
    '!macro customCheckAppRunning',
    '  ${nsProcess::FindProcess} "${APP_EXECUTABLE_FILENAME}" $0',
    '  ${If} $0 == 0',
    '    MessageBox MB_OK|MB_ICONEXCLAMATION "Close LoneForge Engine before continuing." /SD IDOK',
    '    SetErrorLevel 5',
    '    Quit',
    '  ${EndIf}',
    '!macroend',
  ].join('\n');
  let script = substitute(read('installer.nsi'), '!include "multiUser.nsh"', [
    '!addincludedir "' + destination + '"', '!include "loneforge-multi-user.nsh"',
  ].join('\n'));
  script = substitute(script, '!include "allowOnlyOneInstallerInstance.nsh"', [
    safeCheck, '!addincludedir "' + destination + '"', '!include "loneforge-process-check.nsh"',
  ].join('\n'));
  // Both installer and uninstaller live in this script, so declare the stock
  // helper registers once instead of inside both expansions of its macro.
  write('loneforge-process-check.nsh', read('include/allowOnlyOneInstallerInstance.nsh')
    .replace(/^  Var \/GLOBAL (CmdPath|FindPath|PowerShellPath)\n/gm, '')
    .replace('!macro CHECK_APP_RUNNING', 'Var CmdPath\nVar FindPath\nVar PowerShellPath\n\n!macro CHECK_APP_RUNNING'));
  const fontDir = process.env.LF_SETUP_SWITZER_DIR;
  const fontDefines = [];
  if (fontDir) {
    for (const [define, file] of [
      ['LF_SWITZER_LIGHT', 'Switzer-Light.otf'],
      ['LF_SWITZER_BOLD', 'Switzer-Bold.otf'],
      ['LF_SWITZER_LICENSE', 'FFL.txt'],
    ]) {
      const font = path.resolve(fontDir, file);
      if (/["$\r\n]/.test(font) || !fs.statSync(font).isFile()) {
        throw new Error('Invalid private Switzer setup resource: ' + file);
      }
      fontDefines.push('!define ' + define + ' "' + font + '"');
    }
  }
  const pageNeedle = '!include "assistedInstaller.nsh"';
  script = substitute(script, pageNeedle, [
    '!addincludedir "' + destination + '"',
    '!define LF_MACHINE_ACL "' + Buffer.from(fs.readFileSync(path.join(__dirname, 'loneforge-machine-acl.ps1'), 'utf8'), 'utf16le').toString('base64') + '"',
    ...fontDefines,
    '!include "loneforge-setup.nsh"',
    ...(removal ? [removal.setup] : []),
    '!insertmacro MUI_UNPAGE_CONFIRM',
    '!insertmacro MUI_UNPAGE_INSTFILES',
    '!insertmacro MUI_UNPAGE_FINISH',
  ].join('\n'));
  script = substitute(script, '  SetOutPath $INSTDIR', '  ; Set the output path only after validating the destination.');
  script = substitute(script, '    !include "installSection.nsh"', [
    '    Call LF_ValidateInstallTarget',

    '    ${If} $LFError != ""',
    '      ReadEnvStr $0 "LF_WIZARD_REPORT"',
    '      ${If} $0 == "1"',
    '        FileOpen $0 "$EXEDIR\\SetupResult.txt" w',
    '        FileWrite $0 "$LFError"',
    '        FileClose $0',
    '      ${EndIf}',
    '      ${Unless} ${Silent}',
    '        MessageBox MB_ICONSTOP "$LFError"',
    '      ${EndUnless}',
    '      SetErrorLevel 2',
    '      Quit',
    '    ${EndIf}',
    '    !include "loneforge-install-section.nsh"',
  ].join('\n'));
  script = substitute(script, '!ifdef BUILD_UNINSTALLER\n  !include "uninstaller.nsh"\n!endif',
    removal ? '!include "loneforge-uninstaller.nsh"' : '!include "uninstaller.nsh"');
  if (removal) script = substitute(script, '!include "installUtil.nsh"', '!include "loneforge-install-util.nsh"');
  const file = path.join(destination, 'loneforge-installer.nsi');
  fs.writeFileSync(file, script);
  return file;
};
