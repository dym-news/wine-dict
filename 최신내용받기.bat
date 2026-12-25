@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 최신 내용을 받는 중입니다.
git pull --ff-only
pause
