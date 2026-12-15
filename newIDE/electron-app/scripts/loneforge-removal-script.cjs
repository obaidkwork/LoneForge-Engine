const fs = require('node:fs');
const path = require('node:path');

module.exports = function removal(template, output, write, substitute) {
  const binary = process.env.LF_UNINSTALL_WIZARD;
  const packaged = process.env.LF_PACKAGED_APP;
  if (!binary && !packaged) return null;
  if (!binary || !packaged || !fs.statSync(binary).isFile() || /["$\r\n]/.test(binary)) {
    throw new Error('Set LF_UNINSTALL_WIZARD and LF_PACKAGED_APP to the built Windows inputs');
  }
  const dirs = [];
  const files = [];
  function inventory(dir, relative) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (/["$\r\n\\/]/.test(entry.name) || ['.', '..'].includes(entry.name) ||
          (!entry.isDirectory() && !entry.isFile())) throw new Error('Invalid installer inventory entry: ' + entry.name);
      const name = relative + '\\' + entry.name;
      if (entry.isDirectory()) {
        dirs.push(name);
        inventory(path.join(dir, entry.name), name);
      } else files.push(name);
    }
  }
  inventory(path.resolve(packaged), '');
  if (!files.includes('\\LoneForge Engine.exe') || !files.includes('\\resources\\app.asar')) {
    throw new Error('The inventory must match the prepackaged LoneForge Windows app');
  }

  // Prefer the actual silent backend for upgrades, not the Windows Settings UI.
  let installUtil = template('include/installUtil.nsh');
  for (const key of ['UNINSTALL_REGISTRY_KEY', 'UNINSTALL_REGISTRY_KEY_2']) {
    const original = '  !insertmacro readReg $uninstallString "$rootKey" "${' + key + '}" UninstallString';
    const quiet = original.replace(/UninstallString$/, 'QuietUninstallString');
    installUtil = substitute(installUtil, original, quiet + '\n' +
        '  ${If} $uninstallString == ""\n' + original + '\n  ${EndIf}');
  }
  write('loneforge-install-util.nsh', installUtil);

  let uninstall = template('uninstaller.nsh');
  // Keep preferences by construction, including unattended calls.
  uninstall = substitute(uninstall,
    uninstall.slice(uninstall.indexOf('  Var /GLOBAL isDeleteAppData'), uninstall.indexOf('  DeleteRegKey SHELL_CONTEXT')),
    '  ; LoneForge never deletes user preferences during uninstall.\n\n');
  uninstall = substitute(uninstall, '  !insertmacro initMultiUser',
    '  !insertmacro initMultiUser\n  Call un.LFVerifyRoot');
  write('loneforge-uninstaller.nsh', uninstall);

  // NSIS uses a compiled inventory of the shipped app instead of recursive removal.
  // Reject redirected directories before changing anything; remove only empty dirs.
  const safe = [
    'Function un.LFVerifyRoot',
    '  ReadRegStr $0 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" InstallLocation',
    '  ${If} $0 != "$INSTDIR"',
    '  ${OrIf} $0 == ""',
    '    SetErrorLevel 6',
    '    Quit',
    '  ${EndIf}',
    '  ${If} $installMode == "all"',
    '    System::Call \'kernel32::SetEnvironmentVariableW(w "LF_SETUP_DESTINATION", w "$INSTDIR")i.r0\'',
    '    ${If} $0 == 0',
    '      SetErrorLevel 6',
    '      Quit',
    '    ${EndIf}',
    '    nsExec::Exec \'"$SYSDIR\\WindowsPowerShell\\v1.0\\powershell.exe" -NoProfile -NonInteractive -EncodedCommand ${LF_MACHINE_ACL}\'',
    '    Pop $0',
    '    System::Call \'kernel32::SetEnvironmentVariableW(w "LF_SETUP_DESTINATION", p 0)i\'',
    '    ${If} $0 != 0',
    '      SetErrorLevel 6',
    '      Quit',
    '    ${EndIf}',
    '  ${EndIf}',
    '  !insertmacro LFCheckUninstallDir ""',
    'FunctionEnd',
    '',
  ];
  write('loneforge-removal-files.nsh', [
    '!macro LFCheckUninstallDir REL',
    '  System::Call \'kernel32::GetFileAttributesW(w "$INSTDIR${REL}")i.r0\'',
    '  ${If} $0 != -1',
    '    IntOp $0 $0 & 0x410',
    '    ${If} $0 != 16',
    '      SetErrorLevel 6',
    '      Quit',
    '    ${EndIf}',
    '  ${EndIf}',
    '!macroend',
    '!macro LFDeleteAppFile REL',
    '  ${If} ${FileExists} "$INSTDIR${REL}"',
    '    ClearErrors',
    '    Delete "$INSTDIR${REL}"',
    '    ${If} ${Errors}',
    '      SetErrorLevel 7',
    '      Quit',
    '    ${EndIf}',
    '  ${EndIf}',
    '!macroend',
    '!macro customRemoveFiles',
    ...dirs.map(d => '  !insertmacro LFCheckUninstallDir "' + d + '"'),
    ...files.map(f => '  !insertmacro LFDeleteAppFile "' + f + '"'),
    '  !insertmacro LFDeleteAppFile "\\LoneForge Uninstall.exe"',
    '  !ifdef UNINSTALLER_ICON',
    '    !insertmacro LFDeleteAppFile "\\uninstallerIcon.ico"',
    '  !endif',
    '  Delete "$INSTDIR\\${UNINSTALL_FILENAME}"',
    ...dirs.slice().reverse().map(d => '  RMDir "$INSTDIR' + d + '"'),
    '  SetOutPath "$TEMP"',
    '  RMDir "$INSTDIR"',
    '!macroend',
    ...safe,
  ].join('\n'));

  return {
    setup: [
      '!define LF_UNINSTALL_WIZARD "' + path.resolve(binary) + '"',
      '!include "loneforge-removal-files.nsh"',
    ].join('\n'),
    installedFile: [
      'WriteUninstaller "$INSTDIR\\${UNINSTALL_FILENAME}"',
      'File "/oname=LoneForge Uninstall.exe" "${LF_UNINSTALL_WIZARD}"',
    ].join('\n  '),
    interactiveRegistration:
      '  WriteRegStr SHELL_CONTEXT "${UNINSTALL_REGISTRY_KEY}" UninstallString \'"$INSTDIR\\LoneForge Uninstall.exe" $0\'',
  };
};