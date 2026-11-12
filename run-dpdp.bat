@echo off
echo ========================================================
echo   DPDP Compliance Management System - Unified Launcher
echo ========================================================
echo.
echo Checking and freeing ports 3000 and 4000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":4000 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
echo Ports ready.
echo.
echo [1/2] Starting NestJS Backend API (Port 4000)...
cd backend
start "DPDP NestJS Backend (Port 4000)" cmd /k "npm run start:prod || npm run start:dev"
cd ..
echo       -> Backend API: http://localhost:4000/api/v1
echo       -> Interactive Swagger: http://localhost:4000/api/docs
echo.
echo [2/2] Starting Next.js Frontend (Port 3000)...
cd web
start "DPDP Next.js Frontend (Port 3000)" cmd /k "npm run dev"
cd ..
echo       -> Frontend UI: http://localhost:3000
echo.
echo ========================================================
echo   Services Launched Successfully!
echo ========================================================
echo.
echo To start the Customer-Side Data Connector Daemon, in another terminal run:
echo   cd connector ^&^& npm start
echo.
pause
