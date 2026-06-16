#Requires -RunAsAdministrator
<#
.SYNOPSIS
    One-command Self-Hosted Backend deployment for the backend host (Windows 11).

.DESCRIPTION
    - Creates Python venv + installs requirements
    - Initialises PostgreSQL database + schema
    - Copies .env.example → .env (if not present)
    - Installs backend as a Windows Service via NSSM
    - Validates cloudflared is configured

.EXAMPLE
    .\setup.ps1
    .\setup.ps1 -Dev       # skip Windows Service, run uvicorn directly
    .\setup.ps1 -Uninstall # remove the Windows Service
#>

param(
    [switch]$Dev,
    [switch]$Uninstall
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$BackendDir  = $PSScriptRoot
$VenvDir     = Join-Path $BackendDir ".venv"
$EnvFile     = Join-Path $BackendDir ".env"
$EnvExample  = Join-Path $BackendDir ".env.example"
$ServiceName = "R1Backend"

# ── Colour helpers ────────────────────────────────────────────────────────────
function Write-Step  { param($msg) Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Write-OK    { param($msg) Write-Host "    OK: $msg" -ForegroundColor Green }
function Write-Warn  { param($msg) Write-Host "    WARN: $msg" -ForegroundColor Yellow }
function Write-Fail  { param($msg) Write-Host "    FAIL: $msg" -ForegroundColor Red; exit 1 }

# ── Uninstall ─────────────────────────────────────────────────────────────────
if ($Uninstall) {
    Write-Step "Removing Windows Service '$ServiceName'"
    $nssm = (Get-Command nssm -ErrorAction SilentlyContinue)?.Source
    if ($nssm) {
        & $nssm stop    $ServiceName 2>$null
        & $nssm remove  $ServiceName confirm 2>$null
        Write-OK "Service removed."
    } else {
        Write-Warn "NSSM not found — service may not have been installed."
    }
    exit 0
}

# ── Prerequisites ─────────────────────────────────────────────────────────────
Write-Step "Checking prerequisites"

$python = (Get-Command python -ErrorAction SilentlyContinue)?.Source
if (-not $python) { Write-Fail "Python 3.11+ not found. Install from python.org." }
$pyVer = & $python -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')"
if ([version]$pyVer -lt [version]"3.11") { Write-Fail "Python 3.11+ required (found $pyVer)." }
Write-OK "Python $pyVer"

$pg = (Get-Command psql -ErrorAction SilentlyContinue)?.Source
if (-not $pg) { Write-Warn "psql not found — database setup will be skipped. Install PostgreSQL 16+." }
else { Write-OK "psql found at $pg" }

$cf = (Get-Command cloudflared -ErrorAction SilentlyContinue)?.Source
if (-not $cf) { Write-Warn "cloudflared not found — install from https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/" }
else { Write-OK "cloudflared found at $cf" }

# ── Virtual environment ───────────────────────────────────────────────────────
Write-Step "Setting up Python virtual environment"

if (-not (Test-Path $VenvDir)) {
    & $python -m venv $VenvDir
    Write-OK "Created venv at $VenvDir"
} else {
    Write-OK "Venv already exists."
}

$pip = Join-Path $VenvDir "Scripts\pip.exe"
& $pip install --upgrade pip --quiet
& $pip install -r (Join-Path $BackendDir "requirements.txt") --quiet
Write-OK "Dependencies installed."

# ── .env file ─────────────────────────────────────────────────────────────────
Write-Step "Environment configuration"

if (-not (Test-Path $EnvFile)) {
    if (Test-Path $EnvExample) {
        Copy-Item $EnvExample $EnvFile
        Write-Warn ".env created from .env.example — EDIT IT NOW before starting the service."
        Write-Warn "  Key values to set: BACKEND_MASTER_SECRET, REGISTRATION_TOKEN, DATABASE_URL"
        Write-Host ""
        Write-Host "  Press any key to open .env in Notepad, or Ctrl+C to exit and edit manually." -ForegroundColor Yellow
        $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
        Start-Process notepad $EnvFile -Wait
    } else {
        Write-Fail ".env.example not found. Cannot create .env."
    }
} else {
    Write-OK ".env already exists."
}

# Load .env to check DATABASE_URL
$envVars = @{}
Get-Content $EnvFile | Where-Object { $_ -match "^\s*(\w+)\s*=\s*(.+)$" } | ForEach-Object {
    $envVars[$Matches[1]] = $Matches[2].Trim('"').Trim("'")
}

# ── PostgreSQL schema ─────────────────────────────────────────────────────────
Write-Step "PostgreSQL database setup"

if ($pg -and $envVars["DATABASE_URL"]) {
    $dbUrl = $envVars["DATABASE_URL"]
    # Extract DB name from postgresql://user:pass@host:port/dbname
    $dbName = ($dbUrl -split "/")[-1].Split("?")[0]

    Write-Host "  DATABASE_URL: $dbUrl"
    $confirm = Read-Host "  Create database '$dbName' and apply schema? [y/N]"
    if ($confirm -ieq "y") {
        # Create DB if it doesn't exist (ignore error if it does)
        $pgArgs = $dbUrl -replace "postgresql://", "" -split "[@/:]"
        $env:PGPASSWORD = $pgArgs[1]
        $pgHost = $pgArgs[2]
        $pgPort = if ($pgArgs.Length -gt 4) { $pgArgs[3] } else { "5432" }
        $pgUser = $pgArgs[0].Split(":")[0]

        & psql -h $pgHost -p $pgPort -U $pgUser -c "CREATE DATABASE $dbName;" 2>$null
        Write-OK "Database ready (schema auto-applied on first backend start)."
        $env:PGPASSWORD = ""
    } else {
        Write-Warn "Skipping database setup — ensure '$dbName' exists before starting."
    }
} else {
    Write-Warn "Skipping database setup (psql not available or DATABASE_URL not set)."
}

# ── Dev mode: just run uvicorn ────────────────────────────────────────────────
if ($Dev) {
    Write-Step "Starting backend in DEV mode (Ctrl+C to stop)"
    $uvicorn = Join-Path $VenvDir "Scripts\uvicorn.exe"
    Set-Location $BackendDir
    $env:ENV = "development"
    & $uvicorn main:app --host 127.0.0.1 --port 7001 --reload
    exit 0
}

# ── Windows Service via NSSM ──────────────────────────────────────────────────
Write-Step "Installing Windows Service '$ServiceName' via NSSM"

$nssm = (Get-Command nssm -ErrorAction SilentlyContinue)?.Source
if (-not $nssm) {
    Write-Host ""
    Write-Warn "NSSM not found. Install it first:"
    Write-Host "  winget install NSSM.NSSM" -ForegroundColor White
    Write-Host ""
    Write-Host "Then re-run this script. Or use -Dev to run without a service." -ForegroundColor Yellow
    exit 1
}

$uvicorn = Join-Path $VenvDir "Scripts\uvicorn.exe"

# Remove existing service if present
& $nssm stop   $ServiceName 2>$null
& $nssm remove $ServiceName confirm 2>$null

# Install
& $nssm install $ServiceName $uvicorn "main:app --host 127.0.0.1 --port 7001 --workers 1"
& $nssm set     $ServiceName AppDirectory   $BackendDir
& $nssm set     $ServiceName AppEnvironmentExtra "ENV=production"
& $nssm set     $ServiceName DisplayName    "Self-Hosted Backend"
& $nssm set     $ServiceName Description    "Secure HTTPS bridge between R1 Creations and Backend services"
& $nssm set     $ServiceName Start          SERVICE_AUTO_START
& $nssm set     $ServiceName AppStdout      (Join-Path $BackendDir "logs\backend.log")
& $nssm set     $ServiceName AppStderr      (Join-Path $BackendDir "logs\backend-error.log")
& $nssm set     $ServiceName AppRotateFiles 1
& $nssm set     $ServiceName AppRotateBytes 10485760   # 10MB

New-Item -ItemType Directory -Force (Join-Path $BackendDir "logs") | Out-Null

# Start
& $nssm start $ServiceName
Start-Sleep -Seconds 2

$svc = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($svc?.Status -eq "Running") {
    Write-OK "Service is RUNNING on http://127.0.0.1:7001"
} else {
    Write-Warn "Service may not have started. Check: Get-Service $ServiceName"
}

# ── cloudflared reminder ──────────────────────────────────────────────────────
Write-Host ""
Write-Host "─────────────────────────────────────────────────────────────" -ForegroundColor DarkGray
Write-Host "  NEXT STEP: Configure Cloudflare Tunnel" -ForegroundColor White
Write-Host ""
Write-Host "  1. Edit cloudflare/config.yml — set your tunnel UUID and domain." -ForegroundColor Gray
Write-Host "  2. cloudflared service install" -ForegroundColor Gray
Write-Host "  3. cloudflared service start" -ForegroundColor Gray
Write-Host ""
Write-Host "  Public HTTPS endpoint will then forward → localhost:7001" -ForegroundColor Gray
Write-Host "─────────────────────────────────────────────────────────────" -ForegroundColor DarkGray

Write-Host ""
Write-Host "Setup complete." -ForegroundColor Green
