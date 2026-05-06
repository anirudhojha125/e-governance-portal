@echo off
echo ==========================================
echo E-Governance Database Setup
echo ==========================================
echo.

REM Check if MySQL is running
echo Checking MySQL status...
"C:\xampp\mysql\bin\mysql.exe" -u root -e "SELECT 1;" >nul 2>&1
if errorlevel 1 (
    echo ERROR: MySQL is not running or not accessible!
    echo Please start MySQL from XAMPP Control Panel.
    pause
    exit /b 1
)

echo MySQL is running!
echo.

REM Create database
echo Creating database 'egovernance_db'...
"C:\xampp\mysql\bin\mysql.exe" -u root -e "CREATE DATABASE IF NOT EXISTS egovernance_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
if errorlevel 1 (
    echo ERROR: Failed to create database!
    pause
    exit /b 1
)

echo Database created successfully!
echo.

REM Import schema
echo Importing database schema...
"C:\xampp\mysql\bin\mysql.exe" -u root egovernance_db < schema.sql
if errorlevel 1 (
    echo ERROR: Failed to import schema!
    pause
    exit /b 1
)

echo.
echo ==========================================
echo Database setup completed successfully!
echo ==========================================
echo.
echo Database: egovernance_db
echo Tables created: users, admins, complaints, alerts, notifications
echo.
echo Default Admin Accounts:
echo   - admin_municipal / admin123
echo   - admin_traffic / admin123
echo   - admin_crime / admin123
echo.
pause
