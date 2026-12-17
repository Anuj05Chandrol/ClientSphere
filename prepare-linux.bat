@echo off
cd /d "%~dp0"
if not exist .linux mkdir .linux
if not exist .linux\package.json copy package.json .linux\package.json >nul
if not exist .linux\package-lock.json copy package-lock.json .linux\package-lock.json >nul
if not exist .linux\node_modules\node-linux-x64\bin\node (
 call npm.cmd install --prefix .linux --force --cache .npm --no-audit --no-fund --ignore-scripts node-linux-x64@24.18.1 @esbuild/linux-x64@0.28.2 @next/swc-linux-x64-gnu@16.5.2 || exit /b 1
)
if not exist .linux\python.tar.gz (
 .venv\Scripts\python -m pip install --disable-pip-version-check --no-cache-dir pbs-installer==2026.12.15 || exit /b 1
 .venv\Scripts\python linux-runtime.py || exit /b 1
)
if not exist .linux\wheels\fastapi-0.168.1-py3-none-any.whl (
 .venv\Scripts\python -m pip download --disable-pip-version-check --no-cache-dir --platform manylinux2014_x86_64 --platform manylinux_2_28_x86_64 --only-binary=:all: --dest .linux/wheels fastapi==0.168.1 uvicorn==0.58.0 || exit /b 1
)
if not exist .linux\wheels\setuptools-84.2.1-py3-none-any.whl .venv\Scripts\python -m pip download --disable-pip-version-check --no-cache-dir --only-binary=:all: --dest .linux/wheels setuptools==84.2.1 || exit /b 1
node stage-linux.mjs
