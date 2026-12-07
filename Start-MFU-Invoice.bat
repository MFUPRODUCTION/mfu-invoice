@echo off
cd /d "%~dp0"
echo Starting MFU PRODUCTION Invoice & Order System...
start http://localhost:5178
npm.cmd run dev
