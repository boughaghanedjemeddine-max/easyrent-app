@echo off
echo ============================================================
echo  EasyRent - Build Windows Installer (NSIS)
echo ============================================================
echo.

cd /d "%~dp0"

echo [1/3] Clearing winCodeSign cache and old build output...
rmdir /s /q "%LOCALAPPDATA%\electron-builder\Cache\winCodeSign" 2>nul
rmdir /s /q "release-build\win-unpacked" 2>nul
echo.

echo [2/3] Building renderer + electron (no code signing)...
echo.
set WIN_CSC_LINK=
set CSC_LINK=
set CSC_IDENTITY_AUTO_DISCOVERY=false
npm run dist:win

echo.
if %ERRORLEVEL% EQU 0 (
    echo [3/3] Build SUCCESSFUL!
    echo.
    echo Output files:
    dir /b "release-build\*.exe" 2>nul
    echo.
    echo Full path: %~dp0release-build\
) else (
    echo [3/3] Build FAILED.
    echo.
    echo Try running this file as Administrator:
    echo   Right-click ^> Run as administrator
)

echo.
pause
