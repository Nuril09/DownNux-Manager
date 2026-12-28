; Daemon tetap hidup setelah jendela ditutup, jadi hentikan dulu supaya filenya bisa diganti atau dihapus.
!macro STOP_DAEMON
  ${If} ${FileExists} "$INSTDIR\bin\downnuxd.exe"
    nsExec::Exec '"$INSTDIR\bin\downnuxd.exe" shutdown'
    Pop $0
    Sleep 3000
  ${EndIf}
!macroend

!macro NSIS_HOOK_PREINSTALL
  !insertmacro STOP_DAEMON
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  !insertmacro STOP_DAEMON
!macroend
