$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$python = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
if (-not (Test-Path $python)) {
    Write-Host 'Creating the local Python environment...'
    py -3 -m venv .venv
}

if (-not (Test-Path $python)) {
    throw 'Python 3 was not found. Install Python 3.10 or newer, then run this script again.'
}

& $python -c "import sys; raise SystemExit(0 if sys.version_info >= (3, 10) else 1)"
if ($LASTEXITCODE -ne 0) {
    throw 'J.A.R.V.I.S. requires Python 3.10 or newer.'
}

& $python -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw 'Could not update pip.' }
& $python -m pip install -r requirements.txt
if ($LASTEXITCODE -ne 0) { throw 'Could not install backend dependencies.' }

Write-Host 'Backend setup complete. Start it with .\start_backend.ps1'
