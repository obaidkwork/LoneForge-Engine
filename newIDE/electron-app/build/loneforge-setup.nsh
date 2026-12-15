; LoneForge assisted installer, with electron-builder's tested UAC/payload machinery.
!include "nsDialogs.nsh"
!include "loneforge-setup-init.nsh"
!define LF_BG "202020"
!define LF_FG "F5F5F5"
!define LF_AMBER "FBA02A"
!define LF_MUTED "C4BEB7"
!define LF_NAME "LoneForge Engine"
Var LFDialog
Var LFHeading
Var LFSmall
Var LFBody
Var LFButton
Var LFMode
Var LFOwn
Var LFAll
Var LFParent
Var LFTarget
Var LFEdit
Var LFPreview
Var LFError
Var LFDesktop
Var LFPin
Var LFLaunch
Var LFLogo
Var LFBitmap

!define MUI_CUSTOMFUNCTION_GUIINIT LF_Theme
!define MUI_INSTFILESPAGE_COLORS "F5F5F5 202020"
Page custom LF_Scope LF_LeaveScope
Page custom LF_Path LF_LeavePath
!define MUI_PAGE_CUSTOMFUNCTION_SHOW LF_Progress
!insertmacro MUI_PAGE_INSTFILES
Page custom LF_Done LF_LeaveDone

Function LF_Theme
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 20, *i 1, i 4)i'
  SetCtlColors $HWNDPARENT "${LF_FG}" "${LF_BG}"
  InitPluginsDir
  StrCpy $2 "Segoe UI"
  StrCpy $3 "Segoe UI"
  !ifdef LF_SWITZER_LIGHT
    File "/oname=$PLUGINSDIR\lf-light.otf" "${LF_SWITZER_LIGHT}"
    File "/oname=$PLUGINSDIR\lf-bold.otf" "${LF_SWITZER_BOLD}"
    File "/oname=$PLUGINSDIR\FFL.txt" "${LF_SWITZER_LICENSE}"
    System::Call 'gdi32::AddFontResourceExW(w "$PLUGINSDIR\lf-light.otf", i 0x10, p 0)i.r0'
    System::Call 'gdi32::AddFontResourceExW(w "$PLUGINSDIR\lf-bold.otf", i 0x10, p 0)i.r1'
    ${If} $0 > 0
      StrCpy $2 "Switzer Light"
    ${EndIf}
    ${If} $1 > 0
      StrCpy $3 "Switzer"
    ${EndIf}
  !endif
  CreateFont $LFHeading "$3" 17 700
  CreateFont $LFSmall "$3" 8 700
  CreateFont $LFBody "$2" 9 400
  CreateFont $LFButton "$3" 9 700
FunctionEnd

!macro LF_Text x y w h text fg bg font
  ${NSD_CreateLabel} ${x} ${y} ${w} ${h} "${text}"
  Pop $0
  SetCtlColors $0 "${fg}" "${bg}"
  !if "${font}" != ""
    SendMessage $0 ${WM_SETFONT} ${font} 1
  !else
    SendMessage $0 ${WM_SETFONT} $LFBody 1
  !endif
!macroend

!macro LF_Step y title index current
  !if "${index}" == "${current}"
    !insertmacro LF_Text 8u ${y} 83u 16u "0${index}   ${title}" "${LF_AMBER}" "322719" $LFSmall
  !else
    !insertmacro LF_Text 8u ${y} 83u 16u "0${index}   ${title}" "${LF_MUTED}" "191919" ""
  !endif
!macroend

!macro LF_Frame step heading subtitle next
  nsDialogs::Create 1044
  Pop $LFDialog
  ${If} $LFDialog == error
    Abort
  ${EndIf}
  SetCtlColors $LFDialog "${LF_FG}" "${LF_BG}"
  !insertmacro LF_Text 0u 0u 95u 100% "" "${LF_FG}" "191919" ""
  ${NSD_CreateIcon} 8u 11u 23u 24u ""
  Pop $LFLogo
  ${NSD_SetIconFromInstaller} $LFLogo $LFBitmap
  !insertmacro LF_Text 34u 13u 58u 13u "LoneForge" "${LF_FG}" "191919" $LFSmall
  !insertmacro LF_Text 34u 26u 58u 12u "ENGINE" "${LF_AMBER}" "191919" $LFSmall
  !insertmacro LF_Step 55u "Install scope" 1 ${step}
  !insertmacro LF_Step 73u "Install location" 2 ${step}
  !insertmacro LF_Step 91u "Installing" 3 ${step}
  !insertmacro LF_Step 109u "Finish" 4 ${step}
  !insertmacro LF_Text 8u 164u 80u 12u "WINDOWS / X64" "${LF_MUTED}" "191919" $LFSmall
  !insertmacro LF_Text 108u 12u 200u 12u "STEP 0${step} OF 04" "${LF_AMBER}" "${LF_BG}" $LFSmall
  !insertmacro LF_Text 108u 26u 204u 24u "${heading}" "${LF_FG}" "${LF_BG}" $LFHeading
  !insertmacro LF_Text 108u 54u 204u 22u "${subtitle}" "${LF_MUTED}" "${LF_BG}" ""
  GetDlgItem $0 $HWNDPARENT 1028
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 1034
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 1256
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 1
  System::Call 'uxtheme::SetWindowTheme(p r0,w "DarkMode_Explorer",p 0)i'
  SendMessage $0 ${WM_SETTEXT} 0 "STR:${next}"
  SendMessage $0 ${WM_SETFONT} $LFButton 1
  GetDlgItem $0 $HWNDPARENT 2
  SendMessage $0 ${WM_SETFONT} $LFBody 1
  GetDlgItem $0 $HWNDPARENT 3
  SendMessage $0 ${WM_SETFONT} $LFBody 1
!macroend

!macro LF_Show
  nsDialogs::Show
  ${NSD_FreeIcon} $LFBitmap
!macroend


; Keep a real named radio/checkbox for keyboard and accessibility. Its label is
; separately painted because UxTheme ignores dark text colors for these controls.
!macro LF_ClickableLabel y text handler
  nsDialogs::CreateControl STATIC ${WS_CHILD}|${WS_VISIBLE}|${SS_NOTIFY} 0 122u ${y} 185u 14u "${text}"
  Pop $0
  SetCtlColors $0 "${LF_FG}" "${LF_BG}"
  SendMessage $0 ${WM_SETFONT} $LFBody 1
  ${NSD_OnClick} $0 ${handler}
!macroend
!macro LF_ClickLabel function target
  Function ${function}
    Pop $0
    SendMessage ${target} ${BM_CLICK} 0 0
  FunctionEnd
!macroend
!insertmacro LF_ClickLabel LF_ClickOwn $LFOwn
!insertmacro LF_ClickLabel LF_ClickAll $LFAll
!insertmacro LF_ClickLabel LF_ClickDesktop $LFDesktop
!insertmacro LF_ClickLabel LF_ClickPin $LFPin
!insertmacro LF_ClickLabel LF_ClickLaunch $LFLaunch

Function LF_Scope
  ${If} ${UAC_IsInnerInstance}
  ${AndIf} ${UAC_IsAdmin}
    !insertmacro setInstallModePerAllUsers
    StrCpy $LFMode "all"
    Abort
  ${EndIf}
  ${If} ${isForAllUsers}
    ${IfNot} ${UAC_IsAdmin}
      !insertmacro UAC_RunElevated
      SetErrorLevel $0
      Quit
    ${EndIf}
    !insertmacro setInstallModePerAllUsers
    StrCpy $LFMode "all"
    Abort
  ${EndIf}
  ${If} ${isForCurrentUser}
    !insertmacro setInstallModePerUser
    StrCpy $LFMode "current"
    Abort
  ${EndIf}
  !insertmacro LF_Frame 1 "Who can use LoneForge?" "Choose which Windows accounts can use the engine." "Next"
  ${NSD_CreateRadioButton} 108u 80u 11u 14u "Just me"
  Pop $LFOwn
  SendMessage $LFOwn ${WM_SETFONT} $LFBody 1
  SetCtlColors $LFOwn "${LF_FG}" "${LF_BG}"
  !insertmacro LF_ClickableLabel 80u "Just me" LF_ClickOwn
  !insertmacro LF_Text 122u 96u 188u 17u "Only your Windows account. No admin approval needed." "${LF_MUTED}" "${LF_BG}" ""
  ${NSD_CreateRadioButton} 108u 120u 11u 14u "Everyone on this PC"
  Pop $LFAll
  SendMessage $LFAll ${WM_SETFONT} $LFBody 1
  SetCtlColors $LFAll "${LF_FG}" "${LF_BG}"
  !insertmacro LF_ClickableLabel 120u "Everyone on this PC" LF_ClickAll
  !insertmacro LF_Text 122u 136u 188u 18u "Windows asks for administrator approval when selected." "${LF_MUTED}" "${LF_BG}" ""
  ${If} $LFMode == "all"
    ${NSD_Check} $LFAll
  ${Else}
    ${NSD_Check} $LFOwn
  ${EndIf}
  ${NSD_OnClick} $LFAll LF_Elevate
  !insertmacro LF_Show
FunctionEnd

Function LF_Elevate
  Pop $0
  ${If} ${UAC_IsAdmin}
    Return
  ${EndIf}
  ; UAC relaunches the same installer at the folder page. Cancellation stays here.
  ShowWindow $HWNDPARENT ${SW_HIDE}
  !insertmacro UAC_RunElevated
  ${If} $0 == 0
  ${AndIf} $1 == 1
    SetErrorLevel $2
    Quit
  ${EndIf}
  ShowWindow $HWNDPARENT ${SW_SHOW}
  BringToFront
  ${NSD_Uncheck} $LFAll
  ${NSD_Check} $LFOwn
  ${If} $0 != 1223
    MessageBox MB_ICONEXCLAMATION "Administrator approval was not granted. You can still install just for your account."
  ${EndIf}
FunctionEnd

Function LF_LeaveScope
  ${NSD_GetState} $LFAll $0
  ${If} $0 == ${BST_CHECKED}
    ${Unless} ${UAC_IsAdmin}
      Abort
    ${EndUnless}
    !insertmacro setInstallModePerAllUsers
    ${If} $LFMode != "all"
      StrCpy $LFParent ""
    ${EndIf}
    StrCpy $LFMode "all"
  ${Else}
    !insertmacro setInstallModePerUser
    ${If} $LFMode != "current"
      StrCpy $LFParent ""
    ${EndIf}
    StrCpy $LFMode "current"
  ${EndIf}
FunctionEnd

Function LF_Resolve
  ; Accept only drive-letter paths. Canonicalize and append the exact leaf once.
  StrCpy $LFTarget ""
  StrCpy $LFError "Choose an existing folder on a local fixed drive."
  StrCpy $0 $LFParent 2 1
  ${If} $0 != ":\"
    Return
  ${EndIf}
  GetFullPathName $LFTarget "$LFParent"
  ${If} $LFTarget == ""
    Return
  ${EndIf}
  StrLen $0 $LFTarget
  ${If} $0 > 3
    StrCpy $0 $LFTarget 1 -1
    ${If} $0 == "\"
      StrCpy $LFTarget $LFTarget -1
    ${EndIf}
  ${EndIf}
  ${GetFileName} "$LFTarget" $0
  ${If} $0 != "${LF_NAME}"
    StrCpy $0 $LFTarget 1 -1
    ${If} $0 == "\"
      StrCpy $LFTarget "$LFTarget${LF_NAME}"
    ${Else}
      StrCpy $LFTarget "$LFTarget\${LF_NAME}"
    ${EndIf}
  ${EndIf}
  StrLen $0 $LFTarget
  ${If} $0 > 190
    StrCpy $LFTarget ""
    StrCpy $LFError "The installation path is too long. Choose a shorter path."
    Return
  ${EndIf}
  StrCpy $LFError ""
FunctionEnd

Function LF_Path
  ${If} $LFParent == ""
    ${GetParent} "$INSTDIR" $LFParent
  ${EndIf}
  !insertmacro LF_Frame 2 "Choose an install folder" "Pick a parent folder. Setup adds the engine folder for you." "Install"
  !insertmacro LF_Text 108u 80u 202u 12u "Parent folder" "${LF_FG}" "${LF_BG}" $LFSmall
  ${NSD_CreateDirRequest} 108u 95u 145u 14u "$LFParent"
  Pop $LFEdit
  SendMessage $LFEdit ${WM_SETFONT} $LFBody 1
  SetCtlColors $LFEdit "${LF_FG}" "171717"
  ${NSD_OnChange} $LFEdit LF_Changed
  ${NSD_CreateBrowseButton} 260u 94u 47u 16u "Browse..."
  Pop $0
  ${NSD_OnClick} $0 LF_Browse
  !insertmacro LF_Text 108u 120u 198u 13u "LoneForge will install to" "${LF_AMBER}" "29231C" $LFSmall
  ${NSD_CreateText} 108u 135u 198u 14u ""
  Pop $LFPreview
  SendMessage $LFPreview ${WM_SETFONT} $LFBody 1
  SendMessage $LFPreview 0x00CF 1 0 ; EM_SETREADONLY, selectable for long paths
  SetCtlColors $LFPreview "${LF_FG}" "29231C"
  Call LF_Update
  !insertmacro LF_Show
FunctionEnd

Function LF_Changed
  Pop $0
  Call LF_Update
FunctionEnd

Function LF_Update
  ${NSD_GetText} $LFEdit $LFParent
  Call LF_Resolve
  ${If} $LFTarget == ""
    ${NSD_SetText} $LFPreview "$LFError"
  ${Else}
    ${NSD_SetText} $LFPreview "$LFTarget"
  ${EndIf}
FunctionEnd

Function LF_Browse
  Pop $0
  nsDialogs::SelectFolderDialog "Choose a parent folder" "$LFParent"
  Pop $0
  ${If} $0 != error
    ${NSD_SetText} $LFEdit "$0"
    Call LF_Update
  ${EndIf}
FunctionEnd

Function LF_LeavePath
  Call LF_Update
  ${If} $LFError != ""
    MessageBox MB_ICONEXCLAMATION "$LFError"
    Abort
  ${EndIf}
  Push $LFParent
  Push $INSTDIR
  StrCpy $INSTDIR $LFTarget
  Call LF_ValidateInstallTarget
  ${If} $LFError != ""
    Pop $INSTDIR
    Pop $LFParent
    MessageBox MB_ICONEXCLAMATION "$LFError"
    Abort
  ${EndIf}
  Pop $0
  Pop $LFParent
FunctionEnd

Function LF_ValidateInstallTarget
  ; Also runs for silent installs before any files are written.
  Push $0
  Push $1
  Push $2
  Push $3
  StrCpy $LFParent $INSTDIR
  Call LF_Resolve
  ${If} $LFError != ""
    Goto LF_TargetDone
  ${EndIf}
  StrCpy $INSTDIR $LFTarget
  StrCpy $0 $LFTarget 3
  System::Call 'kernel32::GetDriveTypeW(w r0)i.r1'
  ${If} $1 != 3
    StrCpy $LFError "Choose a folder on a local fixed drive."
    Goto LF_TargetDone
  ${EndIf}
  ${GetParent} "$INSTDIR" $0
  System::Call 'kernel32::GetFileAttributesW(w r0)i.r1'
  IntOp $2 $1 & 0x10
  ${If} $1 == -1
  ${OrIf} $2 == 0
    StrCpy $LFError "The parent folder does not exist. Browse to an existing folder."
    Goto LF_TargetDone
  ${EndIf}
  StrCpy $0 $INSTDIR
  ${Do}
    System::Call 'kernel32::GetFileAttributesW(w r0)i.r1'
    ${If} $1 != -1
      IntOp $2 $1 & 0x400
      IntOp $3 $1 & 0x10
      ${If} $2 != 0
      ${OrIf} $3 == 0
        StrCpy $LFError "Choose a normal folder, not a file, junction, mount point, or symbolic link."
        Goto LF_TargetDone
      ${EndIf}
    ${EndIf}
    ${GetParent} "$0" $2
    StrLen $1 $2
    ${If} $2 == $0
    ${OrIf} $1 < 3
      ${Break}
    ${EndIf}
    StrCpy $0 $2
  ${Loop}
  ${If} $installMode == "all"
    ; The elevated installer must not leave binaries/uninstaller in folders
    ; writable by standard users. Pass the path via the environment, never as code.
    System::Call 'kernel32::SetEnvironmentVariableW(w "LF_SETUP_DESTINATION", w "$INSTDIR")i.r0'
    ${If} $0 == 0
      StrCpy $LFError "Could not verify permissions for the machine install folder."
      Goto LF_TargetDone
    ${EndIf}
    nsExec::Exec '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -EncodedCommand ${LF_MACHINE_ACL}'
    Pop $0
    System::Call 'kernel32::SetEnvironmentVariableW(w "LF_SETUP_DESTINATION", p 0)i'
    ${If} $0 != 0
      StrCpy $LFError "Choose an administrator-controlled folder on an NTFS drive for Everyone on this PC. Program Files is recommended."
      Goto LF_TargetDone
    ${EndIf}
  ${EndIf}
  ReadRegStr $3 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" "InstallLocation"
  ${If} $3 == "$INSTDIR"
  ${AndIf} ${FileExists} "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
    Goto LF_TargetDone
  ${EndIf}
  ClearErrors
  FindFirst $1 $2 "$INSTDIR\*"
  ${IfNot} ${Errors}
    ${Do}
      ${If} $2 != "."
      ${AndIf} $2 != ".."
        StrCpy $LFError "That LoneForge Engine folder is not empty or registered for this install scope. Choose another parent folder."
        ${Break}
      ${EndIf}
      ClearErrors
      FindNext $1 $2
      ${If} ${Errors}
        ${Break}
      ${EndIf}
    ${Loop}
    FindClose $1
  ${EndIf}
  LF_TargetDone:
  Pop $3
  Pop $2
  Pop $1
  Pop $0
FunctionEnd

Function LF_Progress
  FindWindow $0 "#32770" "" $HWNDPARENT
  SetCtlColors $0 "${LF_FG}" "${LF_BG}"
  GetDlgItem $1 $0 1006
  SetCtlColors $1 "${LF_MUTED}" "${LF_BG}"
  GetDlgItem $1 $0 1004
  SendMessage $1 0x0409 0 0x002AA0FB ; PBM_SETBARCOLOR, BGR amber
  SendMessage $1 0x2001 0 0x004C4540 ; PBM_SETBKCOLOR
FunctionEnd

Function LF_Done
  !insertmacro LF_Frame 4 "LoneForge is ready" "Choose what Setup should do when you finish." "Finish"
  GetDlgItem $0 $HWNDPARENT 2
  ShowWindow $0 ${SW_HIDE}
  ${NSD_CreateCheckbox} 108u 78u 11u 14u "Create a desktop shortcut"
  Pop $LFDesktop
  SendMessage $LFDesktop ${WM_SETFONT} $LFBody 1
  SetCtlColors $LFDesktop "${LF_FG}" "${LF_BG}"
  !insertmacro LF_ClickableLabel 78u "Create a desktop shortcut" LF_ClickDesktop
  ${NSD_CreateCheckbox} 108u 100u 11u 14u "Pin to Start"
  Pop $LFPin
  SendMessage $LFPin ${WM_SETFONT} $LFBody 1
  SetCtlColors $LFPin "${LF_FG}" "${LF_BG}"
  !insertmacro LF_ClickableLabel 100u "Pin to Start" LF_ClickPin
  ${NSD_CreateCheckbox} 108u 122u 11u 14u "Launch LoneForge Engine"
  Pop $LFLaunch
  SendMessage $LFLaunch ${WM_SETFONT} $LFBody 1
  SetCtlColors $LFLaunch "${LF_FG}" "${LF_BG}"
  !insertmacro LF_ClickableLabel 122u "Launch LoneForge Engine" LF_ClickLaunch
  ${NSD_Check} $LFLaunch
  !insertmacro LF_Text 108u 149u 200u 19u "Setup will show the Windows steps for pinning." "${LF_MUTED}" "${LF_BG}" ""
  !insertmacro LF_Show
FunctionEnd

Function LF_LeaveDone
  ${NSD_GetState} $LFDesktop $0
  ${If} $0 == ${BST_CHECKED}
  ${AndIfNot} ${FileExists} "$newDesktopLink"
    ClearErrors
    CreateShortCut "$newDesktopLink" "$appExe" "" "$INSTDIR\resources\branding\loneforge-start-menu-v2.ico" 0
    ${If} ${Errors}
      MessageBox MB_ICONEXCLAMATION "LoneForge was installed, but Setup could not create the desktop shortcut."
    ${Else}
      WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
    ${EndIf}
  ${EndIf}
  ${NSD_GetState} $LFPin $0
  ${If} $0 == ${BST_CHECKED}
    ; The current unpackaged Win32 build has no supported automatic Start pin
    ; integration. Do not touch Start policy, layout, or undocumented shell verbs.
    MessageBox MB_OK|MB_ICONINFORMATION "Open Windows Start, search for LoneForge Engine, right-click the result, and select Pin to Start.$\r$\n$\r$\nWindows may hide this option on managed PCs."
  ${EndIf}
  ${NSD_GetState} $LFLaunch $0
  ${If} $0 == ${BST_CHECKED}
    ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" ""
  ${EndIf}
FunctionEnd
