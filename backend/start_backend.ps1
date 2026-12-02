$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$python = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
if (-not (Test-Path $python)) {
    throw 'Backend environment is missing. Run .\setup_backend.ps1 first.'
}

Write-Host 'J.A.R.V.I.S. is listening on http://127.0.0.1:8000'
Write-Host 'Keep this window open while using the HUD. Press Ctrl+C to stop.'
& $python -m uvicorn jarvis_server:app --host 127.0.0.1 --port 8000
