; A token.txt next to the installer is kept for the app. Updates don't have one, so they leave it alone.
!macro NSIS_HOOK_POSTINSTALL
  IfFileExists "$EXEDIR\token.txt" 0 +3
    CreateDirectory "$APPDATA\sh.cmf.music"
    CopyFiles /SILENT "$EXEDIR\token.txt" "$APPDATA\sh.cmf.music\token.txt"
  ; The private Marble style works the same way.
  IfFileExists "$EXEDIR\marble\marble.css" 0 +3
    CreateDirectory "$APPDATA\sh.cmf.music"
    CopyFiles /SILENT "$EXEDIR\marble" "$APPDATA\sh.cmf.music"
!macroend
