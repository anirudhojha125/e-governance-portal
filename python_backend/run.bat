@echo off
echo ==========================================
echo E-Governance Python Backend
echo ==========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH!
    echo Please install Python 3.8 or higher from https://python.org
    pause
    exit /b 1
)

echo Python version:
python --version
echo.

REM Create virtual environment if it doesn't exist
if not exist venv (
    echo Creating virtual environment...
    python -m venv venv
)

REM Activate virtual environment
echo Activating virtual environment...
call venv\Scripts\activate.bat

REM Install requirements
echo Installing requirements...
pip install -r requirements.txt
if errorlevel 1 (
    echo ERROR: Failed to install requirements!
    pause
    exit /b 1
)

echo.
echo ==========================================
echo Starting E-Governance Portal Server
echo ==========================================
echo.
echo Access URLs:
echo   Citizen Portal: http://localhost:5000
echo   Admin Dashboard: http://localhost:5000/admin
echo   API Base: http://localhost:5000/api
echo.
echo Press Ctrl+C to stop the server
echo.

REM Run the Flask app
python app.py

REM Deactivate virtual environment
call venv\Scripts\deactivate.bat

echo.
echo Server stopped.
pause
