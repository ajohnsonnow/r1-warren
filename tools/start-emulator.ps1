# tools/start-emulator.ps1
# One-shot launcher: Ollama (GPU-pinned) + emulator server + browser.
#
# Usage:
#   .\tools\start-emulator.ps1
#   .\tools\start-emulator.ps1 -Port 9000 -Model llama3.2:latest
#
# Env overrides (same as server.mjs):
#   $env:EMULATOR_LLM_MODEL   — model for text completions  (default qwen3:14b)
#   $env:EMULATOR_VISION_MODEL — model for image requests   (default same)

param(
  [int]    $Port          = 8787,
  [string] $OllamaHost    = "127.0.0.1:11500",
  [string] $OllamaModels  = "E:\ollama-models",
  [string] $GpuIndex      = "2",
  [string] $Model         = ($env:EMULATOR_LLM_MODEL ?? "qwen3:14b"),
  [switch] $NoBrowser
)

$ErrorActionPreference = "Stop"

# ── helpers ────────────────────────────────────────────────────────────────

function Write-Step([string]$msg) { Write-Host "  $msg" -ForegroundColor Cyan }
function Write-Ok([string]$msg)   { Write-Host "  OK  $msg" -ForegroundColor Green }
function Write-Warn([string]$msg) { Write-Host "  !!  $msg" -ForegroundColor Yellow }

function Wait-Port([int]$port, [int]$timeoutSec = 30, [string]$label = "service") {
  $elapsed = 0
  while ($elapsed -lt $timeoutSec) {
    try {
      $tcp = [System.Net.Sockets.TcpClient]::new("127.0.0.1", $port)
      $tcp.Close()
      return $true
    } catch {}
    Start-Sleep -Milliseconds 500
    $elapsed += 1
    if ($elapsed % 5 -eq 0) { Write-Step "waiting for $label… ($elapsed s)" }
  }
  return $false
}

function Test-Port([int]$port) {
  try { $t = [System.Net.Sockets.TcpClient]::new("127.0.0.1", $port); $t.Close(); return $true }
  catch { return $false }
}

# ── 1. Ollama ──────────────────────────────────────────────────────────────

$ollamaPort = [int]$OllamaHost.Split(":")[-1]

Write-Host ""
Write-Host "rabbit-r1 emulator launcher" -ForegroundColor Magenta
Write-Host ""

if (Test-Port $ollamaPort) {
  Write-Ok "Ollama already running on :$ollamaPort"
} else {
  Write-Step "Starting Ollama pinned to GPU $GpuIndex on :$ollamaPort …"

  # Set env vars on this process — Start-Process inherits them
  $env:CUDA_VISIBLE_DEVICES = $GpuIndex
  $env:OLLAMA_VULKAN        = "0"          # Vulkan ignores CUDA_VISIBLE_DEVICES; must disable
  $env:OLLAMA_MODELS        = $OllamaModels
  $env:OLLAMA_HOST          = $OllamaHost

  Start-Process -FilePath "ollama" -ArgumentList "serve" -WindowStyle Minimized

  if (-not (Wait-Port $ollamaPort 30 "Ollama")) {
    Write-Error "Ollama didn't start within 30 s. Run manually to see errors:"
    Write-Error "  `$env:CUDA_VISIBLE_DEVICES='$GpuIndex'; `$env:OLLAMA_VULKAN='0'; `$env:OLLAMA_MODELS='$OllamaModels'; `$env:OLLAMA_HOST='$OllamaHost'; ollama serve"
    exit 1
  }
  Write-Ok "Ollama started on :$ollamaPort"
}

# ── 2. Ensure model is available ───────────────────────────────────────────

$env:OLLAMA_HOST   = $OllamaHost
$env:OLLAMA_MODELS = $OllamaModels

Write-Step "Checking model $Model …"
$tags = $null
for ($i = 0; $i -lt 8; $i++) {
  try {
    $tags = (Invoke-RestMethod -Uri "http://$OllamaHost/api/tags" -TimeoutSec 5).models.name
    break
  } catch { Start-Sleep -Seconds 2 }
}
if ($null -eq $tags) {
  Write-Warn "Ollama HTTP API not responding yet — skipping model check (continuing)"
} elseif ($tags | Where-Object { $_ -like "$Model*" }) {
  Write-Ok "$Model ready"
} else {
  Write-Warn "$Model not in store — pulling (first run may take a while) …"
  ollama pull $Model
  Write-Ok "$Model pulled"
}

# ── 3. Emulator server ─────────────────────────────────────────────────────

if (Test-Port $Port) {
  Write-Ok "Emulator server already running on :$Port"
} else {
  Write-Step "Starting emulator server on :$Port …"

  $repoRoot  = Split-Path -Parent $PSScriptRoot
  $serverMjs = Join-Path $repoRoot "tools\r1-emulator\server.mjs"

  if (-not (Test-Path $serverMjs)) {
    Write-Error "server.mjs not found at $serverMjs"
    exit 1
  }

  # Pass LLM URL through so the server picks up the right Ollama port
  $env:EMULATOR_LLM_URL   = "http://$OllamaHost/v1"
  $env:EMULATOR_LLM_MODEL = $Model

  Start-Process -FilePath "node" -ArgumentList "`"$serverMjs`"" `
    -WorkingDirectory $repoRoot -WindowStyle Minimized

  if (-not (Wait-Port $Port 15 "emulator server")) {
    Write-Error "Emulator server didn't start within 15 s."
    exit 1
  }
  Write-Ok "Emulator server started on :$Port"
}

# ── 4. Open browser ────────────────────────────────────────────────────────

$url = "http://localhost:$Port"
if ($NoBrowser) {
  Write-Host ""
  Write-Host "Ready: $url" -ForegroundColor Green
} else {
  Write-Host ""
  Write-Host "Opening $url" -ForegroundColor Green
  Start-Process $url
}
Write-Host ""
Write-Host "  LLM endpoint : http://$OllamaHost/v1  (model: $Model)" -ForegroundColor DarkGray
Write-Host "  Emulator     : $url" -ForegroundColor DarkGray
Write-Host "  Set mode → 'live LLM' in the emulator to use real AI responses." -ForegroundColor DarkGray
Write-Host ""
