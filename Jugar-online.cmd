@echo off
setlocal
cd /d "%~dp0"
if exist "..\..\work\node-v24.24.0-win-x64\node.exe" set "PATH=%CD%\..\..\work\node-v24.24.0-win-x64;%PATH%"
if not exist "dist\index.html" call npm.cmd run build
if not exist "dist\index.html" goto error
set "PORT=10000"
set "HOST=0.0.0.0"
echo Deja esta ventana abierta durante la partida. Ctrl+C para cerrar.
node --import tsx src/server/launch.ts
if not errorlevel 1 exit /b
:error
echo No se pudo iniciar el servidor. Comprueba Node y las dependencias.
pause
