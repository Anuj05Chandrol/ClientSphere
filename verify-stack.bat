@echo off
cd /d "%~dp0"
call prepare-linux.bat || exit /b 1
docker compose -f compose.offline.yml up --pull never --no-build --wait --wait-timeout 360 -d || exit /b 1
node stack-check.mjs --write > evidence\docker-before.log 2>&1 || exit /b 1
docker compose -f compose.offline.yml stop || exit /b 1
docker compose -f compose.offline.yml up --pull never --no-build --wait --wait-timeout 360 -d || exit /b 1
node stack-check.mjs --verify > evidence\docker-after.log 2>&1 || exit /b 1
node verify-postgres.mjs > evidence\postgres-recovery.log 2>&1 || exit /b 1
node verify-operations.mjs --setup || exit /b 1
docker compose -f compose.offline.yml -f infrastructure/observe.yml up --pull never --no-build -d --force-recreate --no-deps proxy monitor || exit /b 1
docker compose -f compose.offline.yml -f infrastructure/observe.yml ps --format "{{.Service}} {{.Status}}" > evidence\compose-status.log
node verify-operations.mjs > evidence\observability.log 2>&1 || exit /b 1
node docker-browser.mjs > evidence\docker-browser.log 2>&1 || exit /b 1
