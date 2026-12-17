@echo off
cd /d "%~dp0"
call node_modules\.bin\eslint.cmd app backend tests -f json -o evidence\security-js.json || exit /b 1
call node_modules\.bin\prettier.cmd --check app backend tests *.mjs || exit /b 1
docker compose --env-file .env.example config --quiet || exit /b 1
.venv\Scripts\python -m bandit intelligence.py -f txt -o evidence\security.txt || exit /b 1
call test.bat || exit /b 1
echo Quality checks passed
