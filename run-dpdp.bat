@echo off
echo ========================================================
echo   DPDP Compliance Management System - Quick Launcher
echo ========================================================
echo.
echo Starting Web Platform on http://localhost:3000...
cd web
start cmd /k "npm start"
cd ..
echo Web platform launched in new terminal.
echo.
echo To start the Customer-Side Data Connector Daemon, in another terminal run:
echo   cd connector ^&^& npm start
echo.
pause
