@echo off
cd /d "%~dp0"

where python >nul 2>&1
if errorlevel 1 (set PY=py) else (set PY=python)

%PY% --version >nul 2>&1
if errorlevel 1 (
    echo Python not found. Please install Python 3.x and add it to PATH.
    pause
    exit /b 1
)

start "ZhiKeLab" cmd /k "%PY% -m http.server 8931"
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:8931
exit
