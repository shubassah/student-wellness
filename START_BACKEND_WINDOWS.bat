@echo off
setlocal
cd /d "%~dp0"
echo Starting Student Mental Wellness API on http://127.0.0.1:2200
where py >nul 2>nul
if %errorlevel%==0 (
  py -m uvicorn main:app --host 127.0.0.1 --port 2200
) else (
  python -m uvicorn main:app --host 127.0.0.1 --port 2200
)
pause
