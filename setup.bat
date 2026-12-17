@echo off
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe python -m venv .venv || exit /b 1
.venv\Scripts\python -m pip install --disable-pip-version-check --no-cache-dir pip==26.3.1 setuptools==84.2.1 semver==3.2.2 || exit /b 1
.venv\Scripts\python -m pip install --no-cache-dir -r requirements.txt || exit /b 1
call npm.cmd ci --cache .npm --no-audit --no-fund
