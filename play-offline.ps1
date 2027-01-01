$ErrorActionPreference = 'Stop'
$game = Join-Path $PSScriptRoot 'Browser-Arena-Offline.html'
if (-not (Test-Path -LiteralPath $game)) {
  throw 'Falta Browser-Arena-Offline.html. Ejecuta npm run build:offline en el proyecto.'
}
Start-Process -FilePath $game

