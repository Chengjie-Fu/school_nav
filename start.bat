@echo off
setlocal EnableExtensions

cd /d "%~dp0"

set "PROJECT_DIR=%~dp0"
set "FRONTEND_DIR=%PROJECT_DIR%"
set "BACKEND_DIR=%PROJECT_DIR%BackEnd"
set "DB_FILE=%BACKEND_DIR%\campus.db"

echo ========================================
echo   Campus Tour Quick Start
echo ========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js 18+ first.
    echo.
    pause
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm is not available.
    echo Please reinstall Node.js.
    echo.
    pause
    exit /b 1
)

if not exist "%FRONTEND_DIR%package.json" (
    echo [ERROR] Frontend package.json was not found:
    echo   %FRONTEND_DIR%package.json
    echo.
    pause
    exit /b 1
)

if not exist "%BACKEND_DIR%\package.json" (
    echo [ERROR] Backend package.json was not found:
    echo   %BACKEND_DIR%\package.json
    echo.
    pause
    exit /b 1
)

if not exist "%BACKEND_DIR%\server.js" (
    echo [ERROR] Backend entry file was not found:
    echo   %BACKEND_DIR%\server.js
    echo.
    pause
    exit /b 1
)

if not exist "%FRONTEND_DIR%node_modules" (
    echo [SETUP] Installing frontend dependencies...
    pushd "%FRONTEND_DIR%"
    call npm install
    if errorlevel 1 (
        popd
        echo [ERROR] Frontend dependency installation failed.
        echo.
        pause
        exit /b 1
    )
    popd
) else (
    echo [OK] Frontend dependencies already installed.
)

if not exist "%BACKEND_DIR%\node_modules" (
    echo [SETUP] Installing backend dependencies...
    pushd "%BACKEND_DIR%"
    call npm install
    if errorlevel 1 (
        popd
        echo [ERROR] Backend dependency installation failed.
        echo.
        pause
        exit /b 1
    )
    popd
) else (
    echo [OK] Backend dependencies already installed.
)

if not exist "%BACKEND_DIR%\uploads" (
    mkdir "%BACKEND_DIR%\uploads" >nul 2>nul
)

if not exist "%DB_FILE%" (
    echo [SETUP] Database file not found. Initializing database...
    pushd "%BACKEND_DIR%"
    call npm run init-db
    if errorlevel 1 (
        popd
        echo [ERROR] Database initialization failed.
        echo.
        pause
        exit /b 1
    )
    popd
) else (
    echo [OK] Database file already exists.
)

echo.
echo [1/2] Starting backend in watch mode...
start "Campus Tour Backend" cmd /k "cd /d ""%BACKEND_DIR%"" && npm run dev"

timeout /t 2 /nobreak >nul

echo [2/2] Starting frontend dev server...
start "Campus Tour Frontend" cmd /k "cd /d ""%FRONTEND_DIR%"" && npm run dev"

echo.
echo Launch complete.
echo Frontend: http://localhost:5173
echo Admin:    http://localhost:5173/admin
echo Backend:  http://localhost:3000
echo.
echo If port 5173 is busy, Vite will automatically use another port.
echo Close the opened terminal windows to stop the services.
echo.
pause
