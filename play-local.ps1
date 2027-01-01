$ErrorActionPreference = 'Stop'

$project = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodeRoot = 'C:\Users\chris\Documents\Codex\2026-12-31\hal\work\node-v24.24.0-win-x64'
$npm = Join-Path $nodeRoot 'npm.cmd'
$env:Path = "$nodeRoot;$env:Path"

if (-not (Test-Path -LiteralPath $npm)) {
  Add-Type -AssemblyName PresentationFramework
  [System.Windows.MessageBox]::Show("No se encontró Node.js local en:`n$nodeRoot", 'Browser Arena') | Out-Null
  exit 1
}

 $serverCommand = "Set-Location -LiteralPath '$project'; & '$npm' run dev:server"
 $serverArguments = "-NoProfile -NoExit -ExecutionPolicy Bypass -Command `"$serverCommand`""
 Start-Process -FilePath 'powershell.exe' -ArgumentList $serverArguments -WorkingDirectory $project -WindowStyle Minimized

 $clientCommand = "Set-Location -LiteralPath '$project'; & '$npm' run dev:client"
 $clientArguments = "-NoProfile -NoExit -ExecutionPolicy Bypass -Command `"$clientCommand`""
 Start-Process -FilePath 'powershell.exe' -ArgumentList $clientArguments -WorkingDirectory $project -WindowStyle Minimized

 $url = 'http://localhost:5173/'
 for ($attempt = 0; $attempt -lt 20; $attempt++) {
   try {
     $probe = Invoke-WebRequest -Uri 'http://127.0.0.1:5173/' -UseBasicParsing -TimeoutSec 1
     if ($probe.StatusCode -eq 200) { break }
   } catch { Start-Sleep -Milliseconds 250 }
 }
 Start-Process -FilePath 'explorer.exe' -ArgumentList $url

