Unicode true
RequestExecutionLevel user
SetCompressor /SOLID lzma

!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "WinVer.nsh"
!include "x64.nsh"

!define APP_NAME "Intelligile Work Log"
!define APP_EXE "${APP_NAME}.exe"
!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\IntelligileWorkLog"

Name "${APP_NAME}"
OutFile "${INSTALLER_PATH}"
InstallDir "$LOCALAPPDATA\Programs\${APP_NAME}"
VIProductVersion "${FILE_VERSION}"
VIAddVersionKey "ProductName" "${APP_NAME}"
VIAddVersionKey "ProductVersion" "${APP_VERSION}"
VIAddVersionKey "FileDescription" "${APP_NAME} Setup"
VIAddVersionKey "FileVersion" "${APP_VERSION}"
VIAddVersionKey "CompanyName" "Intelligile"
VIAddVersionKey "LegalCopyright" "Intelligile"

!define MUI_ICON "${APP_ICON}"
!define MUI_UNICON "${APP_ICON}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\app\${APP_EXE}"
!define MUI_FINISHPAGE_RUN_NOTCHECKED
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

!macro StopSetup message
  MessageBox MB_OK|MB_ICONSTOP "${message}" /SD IDOK
  SetErrorLevel 1
  Abort
!macroend

!macro LockSetup
  System::Call 'kernel32::SetLastError(i 0)'
  System::Call 'kernel32::CreateMutexW(p 0, i 0, w "Local\IntelligileWorkLogSetup") p.r0 ?e'
  Pop $1
  ${If} $0 == 0
  ${OrIf} $1 == 183
    !insertmacro StopSetup "Close the other Intelligile Work Log installer before continuing."
  ${EndIf}
!macroend

!macro RequireClosed
  ; Only check upgrades and removal. An exclusive write handle detects a program file still in use.
  ${If} ${FileExists} "$INSTDIR\app\${APP_EXE}"
    System::Call 'kernel32::CreateFileW(w "$INSTDIR\app\${APP_EXE}", i 0x40000000, i 0, p 0, i 3, i 0x80, p 0) p.r0'
    ${If} $0 P= -1
      !insertmacro StopSetup "Setup could not open the installed program files. Close ${APP_NAME} and try again."
    ${EndIf}
    System::Call 'kernel32::CloseHandle(p r0)'
  ${EndIf}
!macroend

Function .onInit
  SetShellVarContext current
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\${APP_NAME}"
  ${IfNot} ${AtLeastWin10}
    !insertmacro StopSetup "${APP_NAME} requires Windows 10 or later."
  ${EndIf}
  !if "${TARGET_ARCH}" == "arm64"
    ${IfNot} ${IsNativeARM64}
      !insertmacro StopSetup "This installer is for Windows on ARM64. Use the x64 installer on Intel and AMD PCs."
    ${EndIf}
  !else
    ${IfNot} ${IsNativeAMD64}
      ${IfNot} ${IsNativeARM64}
        !insertmacro StopSetup "This installer needs an x64 Windows device or a Windows 11 ARM64 device."
      ${EndIf}
      ${IfNot} ${AtLeastWin11}
        !insertmacro StopSetup "Use the ARM64 installer on Windows 10 on Arm."
      ${EndIf}
    ${EndIf}
  !endif
  SetRegView 64
  !insertmacro LockSetup
  !insertmacro RequireClosed
FunctionEnd

Section "Install"
  SetOutPath "$INSTDIR"

  ; Recover the last usable build after an interrupted upgrade.
  ${If} ${FileExists} "$INSTDIR\previous\${APP_EXE}"
    ${If} ${FileExists} "$INSTDIR\app\${APP_EXE}"
      RMDir /r "$INSTDIR\previous"
    ${Else}
      ClearErrors
      Rename "$INSTDIR\previous" "$INSTDIR\app"
      IfErrors failed
    ${EndIf}
  ${EndIf}

  RMDir /r "$INSTDIR\staging"
  SetOutPath "$INSTDIR\staging"
  ClearErrors
  File /r "${APP_DIRECTORY}\*.*"
  IfErrors failed

  !insertmacro RequireClosed
  SetOutPath "$INSTDIR"
  ${If} ${FileExists} "$INSTDIR\app\${APP_EXE}"
    ClearErrors
    Rename "$INSTDIR\app" "$INSTDIR\previous"
    IfErrors failed
  ${EndIf}

  ClearErrors
  Rename "$INSTDIR\staging" "$INSTDIR\app"
  IfErrors restore
  ClearErrors
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  IfErrors restore
  CreateShortcut "$SMPROGRAMS\${APP_NAME}.lnk" "$INSTDIR\app\${APP_EXE}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayName" "${APP_NAME}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayVersion" "${APP_VERSION}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "Publisher" "Intelligile"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" "$INSTDIR\app\${APP_EXE}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoRepair" 1
  RMDir /r "$INSTDIR\previous"
  Goto done

restore:
  ${If} ${FileExists} "$INSTDIR\previous\${APP_EXE}"
    RMDir /r "$INSTDIR\app"
    Rename "$INSTDIR\previous" "$INSTDIR\app"
  ${EndIf}

failed:
  SetOutPath "$TEMP"
  RMDir /r "$INSTDIR\staging"
  !insertmacro StopSetup "Setup could not install ${APP_NAME}. Close the app and try again."

done:
SectionEnd

Function un.onInit
  SetShellVarContext current
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\${APP_NAME}"
  SetRegView 64
  !insertmacro LockSetup
  !insertmacro RequireClosed
FunctionEnd

Section "Uninstall"
  ; The workspace lives in Electron's user data folder, outside these program files.
  SetOutPath "$TEMP"
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\previous"
  RMDir /r "$INSTDIR\staging"
  Delete "$SMPROGRAMS\${APP_NAME}.lnk"
  DeleteRegKey HKCU "${UNINSTALL_KEY}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
