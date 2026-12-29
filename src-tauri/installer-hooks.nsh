; Daemon tetap hidup setelah jendela ditutup, jadi hentikan dulu supaya filenya bisa diganti atau dihapus.
; Aplikasi ditutup lebih dulu: selama terbuka, ia langsung menyalakan daemon lagi dan filenya terkunci.
; Langkah terakhir menutup sisa proses downnuxd, misalnya penghubung browser.
!macro STOP_DAEMON
  !insertmacro CheckIfAppIsRunning "$INSTDIR\${MAINBINARYNAME}.exe" "${PRODUCTNAME}"
  ${If} ${FileExists} "$INSTDIR\bin\downnuxd.exe"
    nsExec::Exec '"$INSTDIR\bin\downnuxd.exe" shutdown'
    Pop $0
    Sleep 3000
    !insertmacro CheckIfAppIsRunning "$INSTDIR\bin\downnuxd.exe" "${PRODUCTNAME}"
  ${EndIf}
!macroend

!macro NSIS_HOOK_PREINSTALL
  !insertmacro STOP_DAEMON
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  !insertmacro STOP_DAEMON
!macroend
