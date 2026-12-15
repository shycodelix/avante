Unicode True
!ifndef VERSION
  !define VERSION "0.1.0"
!endif
!ifndef STAGE
  !error "STAGE define is required"
!endif
!ifndef APPEXE
  !error "APPEXE define is required"
!endif
!ifndef OUTFILE
  !error "OUTFILE define is required"
!endif
!ifndef ICON
  !define ICON "${STAGE}\icons\icon.ico"
!endif

Name "Ava Desktop"
Caption "Ava Desktop ${VERSION}"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Ava Desktop"
InstallDirRegKey HKCU "Software\AvaDesktop" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
Icon "${ICON}"
UninstallIcon "${ICON}"

!include "MUI2.nsh"
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "Ava Desktop" SEC01
  SetOutPath "$INSTDIR"
  File /oname=ava-desktop.exe "${APPEXE}"
  File /oname=THIRD_PARTY_NOTICES.md "${STAGE}\THIRD_PARTY_NOTICES.md"
  SetOutPath "$INSTDIR\resources"
  File /r "${STAGE}\*.*"
  WriteRegStr HKCU "Software\AvaDesktop" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AvaDesktop" "DisplayName" "Ava Desktop"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AvaDesktop" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AvaDesktop" "Publisher" "shycodelix"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AvaDesktop" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AvaDesktop" "UninstallString" "$\"$INSTDIR\uninstall.exe$\""
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AvaDesktop" "DisplayIcon" "$INSTDIR\resources\icons\icon.ico"
  WriteUninstaller "$INSTDIR\uninstall.exe"
  CreateDirectory "$SMPROGRAMS\Ava Desktop"
  CreateShortCut "$SMPROGRAMS\Ava Desktop\Ava Desktop.lnk" "$INSTDIR\ava-desktop.exe" "" "$INSTDIR\resources\icons\icon.ico"
  CreateShortCut "$DESKTOP\Ava Desktop.lnk" "$INSTDIR\ava-desktop.exe" "" "$INSTDIR\resources\icons\icon.ico"
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\Ava Desktop.lnk"
  Delete "$SMPROGRAMS\Ava Desktop\Ava Desktop.lnk"
  RMDir "$SMPROGRAMS\Ava Desktop"
  RMDir /r "$INSTDIR\resources"
  Delete "$INSTDIR\ava-desktop.exe"
  Delete "$INSTDIR\THIRD_PARTY_NOTICES.md"
  Delete "$INSTDIR\uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AvaDesktop"
  DeleteRegKey HKCU "Software\AvaDesktop"
SectionEnd
