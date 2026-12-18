@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  start "Memzatak Local" cmd /k py -3 local_server.py
  timeout /t 2 >nul
  start "" http://127.0.0.1:8000
) else (
  where python >nul 2>nul
  if %errorlevel%==0 (
    start "Memzatak Local" cmd /k python local_server.py
    timeout /t 2 >nul
    start "" http://127.0.0.1:8000
  ) else (
    echo Python 3 is required to run the offline preview.
    pause
  )
)
