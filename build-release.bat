@echo off
echo ==========================================
echo   School Manager - Switch to RELEASE mode
echo ==========================================
echo.

REM Switch capacitor config to production
copy /Y "capacitor.config.prod.json" "capacitor.config.json" >nul
echo [1] Switched capacitor.config.json to PROD (no dev server, bundled assets)

REM Build the web app
echo [2] Building web assets...
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Build failed. Fix errors above and try again.
    pause
    exit /b 1
)

REM Sync into Android
echo [3] Syncing into Android...
npx cap sync android
if %errorlevel% neq 0 (
    echo [ERROR] cap sync failed.
    pause
    exit /b 1
)

echo.
echo ==========================================
echo  Ready for Release Build!
echo  Now open Android Studio and build the
echo  signed release APK / AAB from there.
echo.
echo  npx cap open android
echo ==========================================
echo.
pause
