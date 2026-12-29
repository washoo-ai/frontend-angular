@echo off
title System Lux - Frontend
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [ERROR] No se encontro Node.js. Instala la version LTS 20 o superior:
  echo         https://nodejs.org
  echo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Instalando dependencias ^(solo la primera vez, necesita internet^)...
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERROR] Fallo npm install.
    pause
    exit /b 1
  )
)

echo ============================================================
echo  System Lux - Frontend  (http://localhost:4200)
echo  Se abrira el navegador cuando termine de compilar.
echo  Requiere el backend iniciado en http://localhost:8080
echo ============================================================
echo.

call npm start -- --open

echo.
echo El frontend se detuvo.
pause
