@echo off
echo ==========================================
echo   School Manager - Switch to DEV mode
echo ==========================================
echo.

REM Switch capacitor config to dev
copy /Y "capacitor.config.dev.json" "capacitor.config.json" >nul
echo [1] Switched capacitor.config.json to DEV (localhost:5173)

REM Sync into Android project
echo [2] Syncing into Android...
npx cap sync android
echo.

REM Check ADB
where adb >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARN] adb not found in PATH.
    echo        Add Android SDK platform-tools to PATH and re-run.
    pause
    exit /b 1
)

echo [3] Connected devices:
adb devices
echo.

echo [4] Setting up reverse tunnel (phone localhost:5173 -^> PC port 5173)...
adb reverse tcp:5173 tcp:5173
if %errorlevel% neq 0 (
    echo [ERROR] adb reverse failed. Phone not connected?
    echo.
    echo HOW TO CONNECT YOUR PHONE WIRELESSLY:
    echo   1. Phone: Settings -^> Developer Options -^> Wireless Debugging -^> ON
    echo   2. Tap "Pair device with pairing code"
    echo   3. Run: adb pair ^<IP:port^>  then enter the 6-digit code
    echo   4. Run: adb connect ^<IP:port^>  (main wireless debugging IP:port)
    echo   5. Run this script again
    pause
    exit /b 1
)

echo.
echo ==========================================
echo  Tunnel active! Now:
echo    1. Run "npm run dev" in a new terminal
echo    2. Open School Manager app on phone
echo    3. Live updates work automatically
echo ==========================================
echo.
pause
