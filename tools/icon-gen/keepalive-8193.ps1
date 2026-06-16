# Keep ComfyUI alive on the 4080 SUPER (:8193), GPU index 0. Dedicated instance, reserve-vram 3,
# restart within ~5s of any exit. Drop on user request if they need the 4080 for their own work.
$ErrorActionPreference = "Continue"
$py   = "E:\ComfyUI_Files\.venv\Scripts\python.exe"
$main = "E:\ComfyUI\resources\ComfyUI\main.py"
$log  = "e:\VS_Studio\rabbit-r1-skillz\tools\icon-gen\comfy-8193.log"
$env:CUDA_DEVICE_ORDER = "PCI_BUS_ID"
$env:CUDA_VISIBLE_DEVICES = "0"
$n = 0
while ($true) {
  $n++
  Write-Output "[keepalive] starting 8193 (launch #$n) at $(Get-Date -Format HH:mm:ss)"
  & $py $main --base-directory "E:\ComfyUI_Files" --port 8193 --listen 127.0.0.1 --disable-auto-launch --reserve-vram 3 *>> $log
  Write-Output "[keepalive] 8193 EXITED (code $LASTEXITCODE) at $(Get-Date -Format HH:mm:ss) — restart in 5s"
  Start-Sleep -Seconds 5
}
