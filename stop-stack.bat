@echo off
cd /d "%~dp0"
docker compose -f compose.offline.yml -f infrastructure/observe.yml stop
