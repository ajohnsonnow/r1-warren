# Keep ComfyUI alive on the 4060 Ti (:8191), GPU index 3. Same OOM-survival pattern as the
# 5060 Ti keep-alive: relaunch within ~5s of any exit, reserve 3GB so the ~16GB HiDream-Full
# UNet offloads enough to avoid OOM. generate.py workers requeue jobs while it's down.
$ErrorActionPreference = "Continue"
$py   = "E:\ComfyUI_Files\.venv\Scripts\python.exe"
$main = "E:\ComfyUI\resources\ComfyUI\main.py"
$log  = "e:\VS_Studio\rabbit-r1-skillz\tools\icon-gen\comfy-8191.log"
$env:CUDA_DEVICE_ORDER = "PCI_BUS_ID"
$env:CUDA_VISIBLE_DEVICES = "3"
$n = 0
while ($true) {
  $n++
  Write-Output "[keepalive] starting 8191 (launch #$n) at $(Get-Date -Format HH:mm:ss)"
  & $py $main --base-directory "E:\ComfyUI_Files" --port 8191 --listen 127.0.0.1 --disable-auto-launch --reserve-vram 3 *>> $log
  Write-Output "[keepalive] 8191 EXITED (code $LASTEXITCODE) at $(Get-Date -Format HH:mm:ss) — restart in 5s"
  Start-Sleep -Seconds 5
}
