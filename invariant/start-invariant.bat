@echo off
rem Starts the Invariant API and dashboard in two windows, then opens the browser.
cd /d "%~dp0"
start "Invariant API" cmd /k "cd backend && npm start"
start "Invariant dashboard" cmd /k "cd frontend && npm run dev"
timeout /t 6 /nobreak >nul
start "" http://localhost:3000
