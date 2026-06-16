# Keep ComfyUI alive on the 5060 Ti (:8190). HiDream-Full is memory-tight on a 16GB card
# and OOM-crashes under sustained batch load; this relaunches it within ~5s of any exit.
# generate.py's workers requeue (not fail) jobs while the endpoint is down, so the batch
# survives each crash. Reserve 3GB so ComfyUI offloads more of the ~16GB UNet and OOMs less.
$ErrorActionPreference = "Continue"
$py   = "E:\ComfyUI_Files\.venv\Scripts\python.exe"
$main = "E:\ComfyUI\resources\ComfyUI\main.py"
$log  = "e:\VS_Studio\rabbit-r1-skillz\tools\icon-gen\comfy-8190.log"
$env:CUDA_DEVICE_ORDER = "PCI_BUS_ID"
$env:CUDA_VISIBLE_DEVICES = "2"
$n = 0
while ($true) {
  $n++
  Write-Output "[keepalive] starting 8190 (launch #$n) at $(Get-Date -Format HH:mm:ss)"
  & $py $main --base-directory "E:\ComfyUI_Files" --port 8190 --listen 127.0.0.1 --disable-auto-launch --reserve-vram 3 *>> $log
  Write-Output "[keepalive] 8190 EXITED (code $LASTEXITCODE) at $(Get-Date -Format HH:mm:ss) — restart in 5s"
  Start-Sleep -Seconds 5
}
