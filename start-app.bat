@echo off
setlocal
set "ROOT=%~dp0"

echo Starting Smart Student Companion...

set "SYS_PY=python"
where python >nul 2>nul
if errorlevel 1 (
    where py >nul 2>nul
    if not errorlevel 1 (
        set "SYS_PY=py -3"
    )
)

if not exist "%ROOT%backend\venv\Scripts\python.exe" (
    echo Creating Python virtual environment...
    %SYS_PY% -m venv "%ROOT%backend\venv"
)

"%ROOT%backend\venv\Scripts\python.exe" -c "import flask, flask_cors, jwt, dotenv" >nul 2>nul
if errorlevel 1 (
    echo Installing backend dependencies...
    "%ROOT%backend\venv\Scripts\python.exe" -m pip install -r "%ROOT%backend\requirements.txt"
)

if not exist "%ROOT%frontend\node_modules" (
    echo Installing frontend dependencies...
    pushd "%ROOT%frontend"
    call npm install
    popd
)

start "SSC Backend (Flask :5000)" /D "%ROOT%backend" cmd /k venv\Scripts\python.exe app.py
start "SSC Frontend (Vite :5173)" /D "%ROOT%frontend" cmd /k npm run dev

echo Both servers are starting in separate windows.
echo Open http://localhost:5173 in your browser once ready.
endlocal
