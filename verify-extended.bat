@echo off
cd /d "%~dp0"
docker build --network=none --progress=plain -f Python.Dockerfile -t clientsphere-proof-python:local . > evidence\build-python.log 2>&1 || exit /b 1
docker build --network=none --progress=plain -f Dockerfile -t clientsphere-proof-node:local . > evidence\build-final.log 2>&1 || exit /b 1
docker compose -p clientsphere-proof -f docker-compose.yml -f compose.proof.yml up -d --no-build --pull never --wait --wait-timeout 180 > evidence\proof-start.log 2>&1 || exit /b 1
node tests/recovery.mjs > evidence\recovery.log 2>&1 || exit /b 1
docker compose -p clientsphere-proof -f docker-compose.yml -f compose.proof.yml ps --format "{{.Service}} {{.Image}} {{.Health}}" > evidence\proof-status.log || exit /b 1
docker inspect clientsphere-proof-web-1 clientsphere-proof-api-1 clientsphere-proof-intelligence-1 clientsphere-proof-worker-1 --format "{{.Name}} {{.Image}} {{range .Mounts}}{{.Type}} {{.Destination}}{{end}}" > evidence\proof-mounts.log || exit /b 1
node tests/keyboard.mjs > evidence\keyboard-final.log 2>&1 || exit /b 1
node --import tsx tests/load.mjs --extended > evidence\endurance.log 2>&1 || exit /b 1
echo Extended checks passed
