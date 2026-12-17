@cd /d "%~dp0"
call quality.bat > evidence\quality.log 2>&1 || exit /b 1
node --experimental-test-coverage --test-coverage-include=backend/** --import tsx --test --test-concurrency=2 tests/api.mjs tests/incidents.mjs tests/extended.mjs tests/sandbox.mjs tests/collection.mjs tests/governance.mjs tests/tls.mjs > evidence\backend-coverage.log 2>&1 || exit /b 1
.venv\Scripts\python advisories.py > evidence\scan.log 2>&1 || exit /b 1
node tests/browsers.mjs > evidence\cross-engine.log 2>&1 || exit /b 1
node --import tsx tests/load.mjs > evidence\load.log 2>&1 || exit /b 1
node tests/accessibility.mjs > evidence\axe.log 2>&1 || exit /b 1
node record-demo.mjs > evidence\recording.log 2>&1 || exit /b 1
node review.mjs > evidence\review.log 2>&1 || exit /b 1
node rollback.mjs > evidence\rollback.log 2>&1 || exit /b 1
node capture.mjs > evidence\browser.log 2>&1 || exit /b 1
node evidence-api.mjs > evidence\browser-api.log 2>&1 || exit /b 1
node --import tsx incident-browser.mjs > evidence\incident-browser.log 2>&1 || exit /b 1
.venv\Scripts\python reports.py || exit /b 1
echo Evidence refreshed
