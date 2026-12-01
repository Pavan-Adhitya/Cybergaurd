@echo off
setlocal EnableExtensions

set "ROOT_DIR=%~dp0"
set "BACKEND_DIR=%ROOT_DIR%backend"
set "FRONTEND_DIR=%ROOT_DIR%frontend"
set "VENV_DIR=%BACKEND_DIR%\.venv"
set "VENV_PYTHON=%VENV_DIR%\Scripts\python.exe"

echo ==================================================
echo   CyberGuard / PhishGuard - Starting Application
echo ==================================================
echo.

if not exist "%VENV_PYTHON%" (
    echo [1/4] Creating Python virtual environment in backend\.venv...
    set "BASE_PYTHON="

    python -c "import sys; assert sys.version_info >= (3, 10)" >nul 2>&1
    if not errorlevel 1 (
        for /f "delims=" %%I in ('python -c "import sys; print(sys.executable)" 2^>nul') do set "BASE_PYTHON=%%I"
    )

    if not defined BASE_PYTHON (
        py -3 -c "import sys; assert sys.version_info >= (3, 10)" >nul 2>&1
        if not errorlevel 1 (
            for /f "delims=" %%I in ('py -3 -c "import sys; print(sys.executable)" 2^>nul') do set "BASE_PYTHON=%%I"
        )
    )

    if not defined BASE_PYTHON (
        for %%P in (
            "%LOCALAPPDATA%\Programs\Python\Python313\python.exe"
            "%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
            "%LOCALAPPDATA%\Programs\Python\Python311\python.exe"
            "%LOCALAPPDATA%\Programs\Python\Python310\python.exe"
            "C:\Python313\python.exe"
            "C:\Python312\python.exe"
        ) do (
            if not defined BASE_PYTHON if exist "%%~P" (
                set "BASE_PYTHON=%%~P"
            )
        )
    )

    if not defined BASE_PYTHON (
        echo [ERROR] Python 3.10+ was not found on this machine.
        echo Please install Python 3.10+ from https://www.python.org/downloads/
        pause
        exit /b 1
    )

    "%BASE_PYTHON%" -m venv "%VENV_DIR%"
    if errorlevel 1 (
        echo [ERROR] Failed to create backend virtual environment.
        pause
        exit /b 1
    )
) else (
    echo [1/4] Using existing Python virtual environment: backend\.venv
)

echo [2/4] Checking backend Python dependencies...
"%VENV_PYTHON%" -c "import fastapi, uvicorn, sqlmodel" >nul 2>&1
if errorlevel 1 (
    echo Installing missing backend packages from backend\requirements.txt...
    "%VENV_PYTHON%" -m pip install --upgrade pip
    "%VENV_PYTHON%" -m pip install -r "%BACKEND_DIR%\requirements.txt"
    if errorlevel 1 (
        echo [ERROR] Failed to install backend Python dependencies.
        pause
        exit /b 1
    )
) else (
    echo Backend dependencies are already installed.
)

echo [3/4] Checking frontend Node dependencies...
where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm was not found. Please install Node.js LTS.
    pause
    exit /b 1
)

if not exist "%FRONTEND_DIR%\node_modules" (
    echo Installing frontend packages with npm install...
    pushd "%FRONTEND_DIR%"
    call npm install
    if errorlevel 1 (
        popd
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
    popd
) else (
    echo Frontend dependencies are already installed.
)

echo [4/4] Launching Backend and Frontend in separate terminals...
start "CyberGuard Backend (FastAPI :8000)" cmd /k "cd /d "%BACKEND_DIR%" && call ".venv\Scripts\activate.bat" && python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"
start "CyberGuard Frontend (Vite :5173)" cmd /k "cd /d "%FRONTEND_DIR%" && npm run dev"

echo.
echo Both services are starting in separate windows:
echo   - Backend API:    http://localhost:8000
echo   - Health Check:   http://localhost:8000/health
echo   - API Docs:       http://localhost:8000/docs
echo   - Frontend App:   http://localhost:5173
echo.

timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"

endlocal
