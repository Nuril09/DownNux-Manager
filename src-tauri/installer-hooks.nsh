; Daemon tetap hidup setelah jendela ditutup, jadi hentikan dulu supaya filenya bisa diganti atau dihapus.
; Aplikasi ditutup lebih dulu: selama terbuka, ia langsung menyalakan daemon lagi dan filenya terkunci.
; Setelah itu tutup sisa proses downnuxd, misalnya penghubung browser.
; Versi 0.0.8 ke bawah memakai node.exe sebagai daemon, jadi semua program di folder bin ikut dihentikan.
!macro STOP_DAEMON
  !insertmacro CheckIfAppIsRunning "$INSTDIR\${MAINBINARYNAME}.exe" "${PRODUCTNAME}"
  ${If} ${FileExists} "$INSTDIR\bin\downnuxd.exe"
    nsExec::Exec '"$INSTDIR\bin\downnuxd.exe" shutdown'
    Pop $0
    Sleep 3000
    !insertmacro CheckIfAppIsRunning "$INSTDIR\bin\downnuxd.exe" "${PRODUCTNAME}"
  ${EndIf}
  System::Call 'kernel32::SetEnvironmentVariable(t "DOWNNUX_OLD_BIN", t "$INSTDIR\bin\")'
  nsExec::Exec `powershell -NoProfile -NonInteractive -Command "$$mine = { Get-CimInstance Win32_Process | Where-Object { $$_.ExecutablePath -and $$_.ExecutablePath.StartsWith($$env:DOWNNUX_OLD_BIN, 'OrdinalIgnoreCase') } }; if (& $$mine) { try { Invoke-RestMethod http://127.0.0.1:44990/api/rpc -Method Post -ContentType application/json -TimeoutSec 5 -Body (ConvertTo-Json @{method='daemon.shutdown'}) } catch {}; Start-Sleep 3; & $$mine | ForEach-Object { Stop-Process -Id $$_.ProcessId -Force } }"`
  Pop $0
  Sleep 500
!macroend

!macro NSIS_HOOK_PREINSTALL
  !insertmacro STOP_DAEMON
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  !insertmacro STOP_DAEMON
!macroend
