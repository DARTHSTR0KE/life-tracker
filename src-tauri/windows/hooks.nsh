; Added to Tauri's installer (tauri.conf.json > bundle > windows > nsis > installerHooks).
;
; Windows remembers icons by file name, also after an uninstall. A shortcut that points at the
; exe can therefore keep showing an icon from an older version. So the desktop and Start menu
; shortcuts get their icon from a copy of icons/icon.ico whose name changes with the picture.
; The name is written by "npm run icons:art" here and in tauri.conf.json (bundle > resources).

!define LT_ICON "ro-face-2cb805bc.ico"

; Point one shortcut at our icon file, if it exists and opens this app. Everything else in the
; shortcut stays as it is.
!macro LtShortcutIcon shortcut
  ${If} ${FileExists} "${shortcut}"
    !insertmacro IsShortcutTarget "${shortcut}" "$INSTDIR\${MAINBINARYNAME}.exe"
    Pop $ShortcutTargetMatches
    ${If} $ShortcutTargetMatches = 1
      !insertmacro ComHlpr_CreateInProcInstance ${CLSID_ShellLink} ${IID_IShellLink} r0 ""
      ${If} $0 P<> 0
        ${IUnknown::QueryInterface} $0 '("${IID_IPersistFile}",.r1)'
        ${If} $1 P<> 0
          Push "${shortcut}"
          ${IPersistFile::Load} $1 '(s, ${STGM_READWRITE})'
          Push "$INSTDIR\${LT_ICON}"
          ${IShellLink::SetIconLocation} $0 '(s, 0)'
          Push "${shortcut}"
          ${IPersistFile::Save} $1 '(s,1)'
          ${IUnknown::Release} $1 ""
        ${EndIf}
        ${IUnknown::Release} $0 ""
      ${EndIf}
      ; SHCNE_UPDATEITEM, SHCNF_PATHW: this shortcut changed.
      Push "${shortcut}"
      System::Call 'shell32::SHChangeNotify(i 0x2000, i 0x0005, ws, p 0)'
    ${EndIf}
  ${EndIf}
!macroend

; What he pinned to the taskbar can have another name than the app: all of them, and LtShortcutIcon
; leaves the ones of other programs alone.
Var LtFind
Var LtFile
!macro LtPinnedIcons
  FindFirst $LtFind $LtFile "$APPDATA\Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\*.lnk"
  ${DoWhile} $LtFile != ""
    !insertmacro LtShortcutIcon "$APPDATA\Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\$LtFile"
    FindNext $LtFind $LtFile
  ${Loop}
  FindClose $LtFind
!macroend

; SHCNE_ASSOCCHANGED, and Windows' own tool for the same: draw every icon again.
!macro LtRefreshIcons
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0x1000, p 0, p 0)'
  ${DisableX64FSRedirection}
  nsExec::Exec '"$SYSDIR\ie4uinit.exe" -show'
  Pop $0
  ${EnableX64FSRedirection}
!macroend

; Icon files of older versions (the new one is copied after this).
!macro NSIS_HOOK_PREINSTALL
  Delete "$INSTDIR\ro-face-*.ico"
!macroend

!macro NSIS_HOOK_POSTINSTALL
  !insertmacro LtShortcutIcon "$SMPROGRAMS\${PRODUCTNAME}.lnk"
  !insertmacro LtShortcutIcon "$DESKTOP\${PRODUCTNAME}.lnk"
  !insertmacro LtPinnedIcons
  WriteRegStr SHCTX "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\${LT_ICON}"
  !insertmacro LtRefreshIcons
!macroend

; The desktop shortcut is made by the last page, after the hook above, so that page calls this.
!macro NSIS_HOOK_PREFINISHPAGE
  !undef MUI_FINISHPAGE_SHOWREADME_FUNCTION
  !define MUI_FINISHPAGE_SHOWREADME_FUNCTION LtDesktopShortcut
  Function LtDesktopShortcut
    Call CreateOrUpdateDesktopShortcut
    !insertmacro LtShortcutIcon "$DESKTOP\${PRODUCTNAME}.lnk"
    !insertmacro LtRefreshIcons
  FunctionEnd
!macroend
