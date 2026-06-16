# Keep ComfyUI alive on the 4070 Ti SUPER (:8192), GPU index 1 — a DEDICATED instance (separate
# from the user's own 8189) so the user's work stays isolated. Same OOM-survival pattern as the
# other cards: --reserve-vram 3 + restart within ~5s of any exit. generate.py requeues while down.
$ErrorActionPreference = "Continue"
$py   = "E:\ComfyUI_Files\.venv\Scripts\python.exe"
$main = "E:\ComfyUI\resources\ComfyUI\main.py"
$log  = "e:\VS_Studio\rabbit-r1-skillz\tools\icon-gen\comfy-8192.log"
$env:CUDA_DEVICE_ORDER = "PCI_BUS_ID"
$env:CUDA_VISIBLE_DEVICES = "1"
$n = 0
while ($true) {
  $n++
  Write-Output "[keepalive] starting 8192 (launch #$n) at $(Get-Date -Format HH:mm:ss)"
  & $py $main --base-directory "E:\ComfyUI_Files" --port 8192 --listen 127.0.0.1 --disable-auto-launch --reserve-vram 3 *>> $log
  Write-Output "[keepalive] 8192 EXITED (code $LASTEXITCODE) at $(Get-Date -Format HH:mm:ss) — restart in 5s"
  Start-Sleep -Seconds 5
}
