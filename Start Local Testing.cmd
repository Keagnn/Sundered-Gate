@echo off
cd /d "%~dp0"
where git >nul 2>&1 || (echo Install Git for Windows first.& pause & exit /b 1)
where node >nul 2>&1 || (echo Install Node.js 20 or newer first.& pause & exit /b 1)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\local-testing.ps1"
pause
