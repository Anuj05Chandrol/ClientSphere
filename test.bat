@echo off
cd /d "%~dp0"
call node_modules\.bin\tsc.cmd --noEmit || exit /b 1
.venv\Scripts\python -m pytest --cov=intelligence --cov-report=term-missing --cov-report=json:evidence/python-coverage.json -s test_intelligence.py > evidence\python.log 2>&1 || exit /b 1
node --experimental-test-coverage --test-coverage-include=backend/** --import tsx --test tests/api.mjs > evidence\api.log 2>&1 || exit /b 1
node --import tsx --test tests/incidents.mjs > evidence\incidents.log 2>&1 || exit /b 1
call node_modules\.bin\vitest.cmd run tests/login.test.tsx > evidence\frontend.log 2>&1 || exit /b 1
node --import tsx --test tests/extended.mjs > evidence\extended.log 2>&1 || exit /b 1
node --import tsx --test tests/sandbox.mjs > evidence\sandbox.log 2>&1 || exit /b 1
node --import tsx backend/spec.ts --export || exit /b 1
node --import tsx --test tests/collection.mjs > evidence\collection.log 2>&1 || exit /b 1
node --test tests/tls.mjs > evidence\tls.log 2>&1 || exit /b 1
node --import tsx --test tests/governance.mjs > evidence\governance.log 2>&1 || exit /b 1
echo Tests passed
