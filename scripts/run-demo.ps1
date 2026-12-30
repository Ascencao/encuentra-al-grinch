param(
  [switch]$CheckOnly,
  [int]$Port = 3000
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $RepoRoot

try {
  Write-Host "=== [1/4] Ejecutando pruebas automatizadas (Vitest) ===" -ForegroundColor Cyan
  & npm.cmd test
  if ($LASTEXITCODE -ne 0) {
    throw "Fallaron las pruebas automatizadas."
  }

  Write-Host "=== [2/4] Compilando cliente y servidor ===" -ForegroundColor Cyan
  & npm.cmd run build
  if ($LASTEXITCODE -ne 0) {
    throw "Falló la compilación del proyecto."
  }

  Write-Host "=== [3/4] Validando arranque local y /api/health en puerto $Port ===" -ForegroundColor Cyan
  $env:PORT = "$Port"
  $proc = Start-Process -FilePath "node" -ArgumentList "server/dist/server/src/index.js" -WorkingDirectory $RepoRoot -PassThru -WindowStyle Hidden

  $healthy = $false
  $healthPayload = $null
  for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Milliseconds 500
    if ($proc.HasExited) {
      throw "El servidor terminó inesperadamente con código $($proc.ExitCode)."
    }
    try {
      $resp = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/api/health" -UseBasicParsing -TimeoutSec 2
      if ($resp.StatusCode -eq 200) {
        $healthy = $true
        $healthPayload = $resp.Content
        break
      }
    } catch {
      # Waiting for server startup
    }
  }

  if (-not $healthy) {
    if (-not $proc.HasExited) { Stop-Process -Id $proc.Id -Force }
    throw "El endpoint http://127.0.0.1:$Port/api/health no respondió HTTP 200."
  }

  Write-Host "Health OK: $healthPayload" -ForegroundColor Green

  if ($CheckOnly) {
    Write-Host "=== [4/4] Modo CheckOnly: deteniendo servidor de verificación ===" -ForegroundColor Cyan
    if (-not $proc.HasExited) { Stop-Process -Id $proc.Id -Force }
    Write-Host "DEMO CHECK COMPLETADO EN VERDE. Rama actual:" -ForegroundColor Green
    & git branch --show-current
  } else {
    Write-Host "=== [4/4] Demo local activa ===" -ForegroundColor Green
    Write-Host "URL local: http://localhost:$Port" -ForegroundColor Yellow
    Write-Host "PID servidor: $($proc.Id). Presiona Ctrl+C o ejecuta 'Stop-Process -Id $($proc.Id)' para detener." -ForegroundColor Yellow
    Wait-Process -Id $proc.Id
  }
} finally {
  Pop-Location
}
