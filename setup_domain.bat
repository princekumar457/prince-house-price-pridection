@echo off
:: Check for administrative rights
net session >nul 2>&1
if %errorLevel% == 0 (
    echo Administrative permissions confirmed.
    echo Adding 'prince.pvt' mapping to your Windows hosts file...
    
    :: Append domain to hosts
    echo. >> C:\Windows\System32\drivers\etc\hosts
    echo 127.0.0.1  prince.pvt >> C:\Windows\System32\drivers\etc\hosts
    
    echo.
    echo SUCCESS: 'prince.pvt' mapped to 127.0.0.1 successfully!
    echo You can now access your website at: http://prince.pvt
    echo.
    pause
) else (
    echo.
    echo ========================================================
    echo ERROR: This script must be run as Administrator!
    echo ========================================================
    echo Please right-click 'setup_domain.bat' in File Explorer
    echo and select 'Run as Administrator'.
    echo.
    pause
)
