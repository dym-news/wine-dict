@echo off
chcp 65001 >nul
title Wine Update
node "%~dp0src\upload.js"
echo.
pause
