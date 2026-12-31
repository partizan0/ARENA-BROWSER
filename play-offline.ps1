$ErrorActionPreference = 'Stop'
$game = Join-Path $PSScriptRoot 'Skybreak-Offline.html'
if (-not (Test-Path -LiteralPath $game)) {
  throw 'Falta Skybreak-Offline.html. Ejecuta npm run build:offline en el proyecto.'
}
Start-Process -FilePath $game
