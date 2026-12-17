# Learner checklist
Each report maps the handbook objective and learner requirements to local verification. Manual evaluation and remote publishing are excluded.

## [01 frontend](assessment-01-frontend/completion-report.md)
- [x] Inspect [app/page.tsx](../app/page.tsx) · [app/features.tsx](../app/features.tsx) · [app/insights.tsx](../app/insights.tsx) · [app/controls.tsx](../app/controls.tsx) · [tests/accessibility.mjs](../tests/accessibility.mjs) · [tests/browsers.mjs](../tests/browsers.mjs) · [tests/keyboard.mjs](../tests/keyboard.mjs) · [app/style.css](../app/style.css)
- [x] Review [browser.log](browser.log) · [frontend.log](frontend.log) · [incident-browser.log](incident-browser.log) · [axe.log](axe.log) · [recording.log](recording.log) · [cross-engine.log](cross-engine.log) · [browsers.json](browsers.json) · [browser-index.md](browser-index.md) · [keyboard.json](keyboard.json) · [accessibility.json](accessibility.json)
- Scope boundary. Checks cover the tested screens and keyboard interactions. No screen-reader user study was performed.

## [02 backend](assessment-02-backend/completion-report.md)
- [x] Inspect [backend/api.ts](../backend/api.ts) · [backend/settings.ts](../backend/settings.ts) · [backend/imports.ts](../backend/imports.ts) · [backend/contracts.ts](../backend/contracts.ts) · [backend/responses.ts](../backend/responses.ts)
- [x] Review [api.log](api.log) · [extended.log](extended.log) · [collection.log](collection.log) · [governance.log](governance.log) · [load.json](load.json)
- Scope boundary. Deleted entities retire their replay keys. Other writes use versions or relationship constraints.

## [03 database](assessment-03-database/completion-report.md)
- [x] Inspect [database/001.sql](../database/001.sql) · [database/002.sql](../database/002.sql) · [database/003.sql](../database/003.sql) · [backend/db.ts](../backend/db.ts) · [database/004.sql](../database/004.sql) · [database/005.sql](../database/005.sql)
- [x] Review [services.log](services.log) · [extended.log](extended.log) · [incident-browser.log](incident-browser.log) · [docker-before.log](docker-before.log) · [docker-after.log](docker-after.log) · [postgres-recovery.log](postgres-recovery.log)
- Scope boundary. Global stages and a shared item table remain design trade-offs. The migration was tested on synthetic scale.

## [04 access-control](assessment-04-access-control/completion-report.md)
- [x] Inspect [backend/settings.ts](../backend/settings.ts) · [backend/api.ts](../backend/api.ts) · [app/controls.tsx](../app/controls.tsx) · [tests/governance.mjs](../tests/governance.mjs)
- [x] Review [api.log](api.log) · [extended.log](extended.log) · [incident-browser.log](incident-browser.log) · [governance.log](governance.log)
- Scope boundary. Role visibility is predefined. The additional team editor can edit shared records but cannot delete another owner’s records.

## [05 python-processing](assessment-05-python-processing/completion-report.md)
- [x] Inspect [intelligence.py](../intelligence.py) · [sample.csv](../sample.csv) · [test_intelligence.py](../test_intelligence.py) · [backend/settings.ts](../backend/settings.ts) · [app/features.tsx](../app/features.tsx)
- [x] Review [python.log](python.log) · [preview.json](preview.json) · [extended.log](extended.log) · [python-coverage.json](python-coverage.json) · [governance.log](governance.log) · [incident-browser.log](incident-browser.log)
- Scope boundary. Exact phone or email matching can miss near duplicates. Multiple candidates require manual review.

## [06 sales-intelligence](assessment-06-sales-intelligence/completion-report.md)
- [x] Inspect [intelligence.py](../intelligence.py) · [app/insights.tsx](../app/insights.tsx)
- [x] Review [forecast.json](forecast.json) · [python.log](python.log) · [incidents.log](incidents.log) · [extended.log](extended.log) · [recording.log](recording.log)
- Scope boundary. Probabilities are fixed assumptions. Historical seed closures are approximate.

## [07 automation](assessment-07-automation/completion-report.md)
- [x] Inspect [backend/jobs.ts](../backend/jobs.ts) · [backend/worker.ts](../backend/worker.ts) · [backend/api.ts](../backend/api.ts) · [tests/recovery.mjs](../tests/recovery.mjs)
- [x] Review [api.log](api.log) · [sandbox.log](sandbox.log) · [services.log](services.log) · [incident-browser.log](incident-browser.log) · [compose-status.log](compose-status.log) · [recovery.log](recovery.log)
- Scope boundary. The test interrupted the worker in a separate Compose project. Thresholds use numeric comparisons.

## [08 integrations](assessment-08-integrations/completion-report.md)
- [x] Inspect [backend/sandbox.ts](../backend/sandbox.ts) · [tests/sandbox.mjs](../tests/sandbox.mjs)
- [x] Review [sandbox.log](sandbox.log) · [api.log](api.log) · [browser.log](browser.log) · [governance.log](governance.log)
- Scope boundary. The four requested local simulations share a signing key. No third-party service is connected.

## [09 docker](assessment-09-docker/completion-report.md)
- [x] Inspect [docker-compose.yml](../docker-compose.yml) · [Dockerfile](../Dockerfile) · [Python.Dockerfile](../Python.Dockerfile) · [tests/services.mjs](../tests/services.mjs) · [compose.offline.yml](../compose.offline.yml) · [docs/offline-stack.md](../docs/offline-stack.md) · [stack-check.mjs](../stack-check.mjs) · [compose.proof.yml](../compose.proof.yml) · [verify-extended.bat](../verify-extended.bat)
- [x] Review [quality.log](quality.log) · [services.log](services.log) · [worker-failure.log](worker-failure.log) · [compose-status.log](compose-status.log) · [docker-before.log](docker-before.log) · [docker-after.log](docker-after.log) · [docker-browser.log](docker-browser.log) · [build-final.log](build-final.log) · [build-python.log](build-python.log) · [proof-start.log](proof-start.log) · [proof-status.log](proof-status.log) · [proof-mounts.log](proof-mounts.log) · [recovery.log](recovery.log)
- Scope boundary. Requires prepared Linux x64 dependencies and cached base images. The isolated proof database uses temporary storage.

## [10 git-collaboration](assessment-10-git-collaboration/completion-report.md)
- [x] Inspect [review.mjs](../review.mjs) · [docs/review.md](../docs/review.md) · [.github/CODEOWNERS](../.github/CODEOWNERS) · [.github/pull_request_template.md](../.github/pull_request_template.md)
- [x] Review [review.log](review.log) · [authorization-regression.log](authorization-regression.log)
- Scope boundary. Simulated roles only. No actual independent reviewer, hosted branch controls, commits or remote activity.

## [11 cicd](assessment-11-cicd/completion-report.md)
- [x] Inspect [quality.bat](../quality.bat) · [test.bat](../test.bat) · [rollback.mjs](../rollback.mjs) · [.github/workflows/local.yml](../.github/workflows/local.yml) · [generate-evidence.bat](../generate-evidence.bat) · [advisories.py](../advisories.py) · [local-tools.py](../local-tools.py) · [verify-extended.bat](../verify-extended.bat)
- [x] Review [quality.log](quality.log) · [security.txt](security.txt) · [rollback.log](rollback.log) · [security-js.json](security-js.json) · [backend-coverage.log](backend-coverage.log) · [scan.log](scan.log) · [dependency-scan.json](dependency-scan.json) · [advisories-before.json](advisories-before.json) · [quality-final.log](quality-final.log) · [build-final.log](build-final.log) · [build-python.log](build-python.log)
- Scope boundary. Public feed snapshots can lag disclosures. The scan excludes OS packages. No hosted workflow or image publication.

## [12 testing](assessment-12-testing/completion-report.md)
- [x] Inspect [tests/api.mjs](../tests/api.mjs) · [tests/extended.mjs](../tests/extended.mjs) · [tests/incidents.mjs](../tests/incidents.mjs) · [tests/login.test.tsx](../tests/login.test.tsx) · [tests/sandbox.mjs](../tests/sandbox.mjs) · [tests/governance.mjs](../tests/governance.mjs) · [tests/accessibility.mjs](../tests/accessibility.mjs) · [tests/load.mjs](../tests/load.mjs) · [tests/browsers.mjs](../tests/browsers.mjs) · [tests/keyboard.mjs](../tests/keyboard.mjs) · [tests/recovery.mjs](../tests/recovery.mjs)
- [x] Review [api.log](api.log) · [extended.log](extended.log) · [incidents.log](incidents.log) · [frontend.log](frontend.log) · [sandbox.log](sandbox.log) · [backend-coverage.log](backend-coverage.log) · [python-coverage.json](python-coverage.json) · [accessibility.json](accessibility.json) · [governance.log](governance.log) · [load.json](load.json) · [load-baseline.json](load-baseline.json) · [browsers.json](browsers.json) · [endurance.json](endurance.json) · [keyboard.json](keyboard.json) · [recovery.log](recovery.log)
- Scope boundary. The endurance measurement uses PGlite and a live Python service. Service interruptions ran separately on PostgreSQL and Redis.

## [13 api-documentation](assessment-13-api-documentation/completion-report.md)
- [x] Inspect [backend/spec.ts](../backend/spec.ts) · [tests/collection.mjs](../tests/collection.mjs) · [docs/flows.md](../docs/flows.md) · [backend/contracts.ts](../backend/contracts.ts) · [backend/responses.ts](../backend/responses.ts)
- [x] Review [openapi.json](openapi.json) · [postman.json](postman.json) · [collection.log](collection.log) · [browser-api.log](browser-api.log) · [governance.log](governance.log)
- Scope boundary. The harness injects signatures and runtime variables. Postman desktop execution and every possible error variant remain unverified.

## [14 deployment](assessment-14-deployment/completion-report.md)
- [x] Inspect [backup.mjs](../backup.mjs) · [rollback.mjs](../rollback.mjs) · [tests/tls.mjs](../tests/tls.mjs) · [infrastructure/nginx.conf](../infrastructure/nginx.conf) · [infrastructure/prometheus.yml](../infrastructure/prometheus.yml) · [infrastructure/observe.yml](../infrastructure/observe.yml) · [verify-operations.mjs](../verify-operations.mjs)
- [x] Review [restore-v3.log](restore-v3.log) · [tls.log](tls.log) · [health.json](health.json) · [metrics.txt](metrics.txt) · [rollback.log](rollback.log) · [observability.log](observability.log) · [compose-status.log](compose-status.log) · [docker-browser.log](docker-browser.log) · [postgres-recovery.log](postgres-recovery.log)
- Scope boundary. The local certificate, ephemeral monitoring store and desktop credentials are for simulation only. No external availability or long-term recovery claim.

## [15 incidents](assessment-15-incidents/completion-report.md)
- [x] Inspect [tests/incidents.mjs](../tests/incidents.mjs) · [tests/api.mjs](../tests/api.mjs) · [incident-browser.mjs](../incident-browser.mjs) · [evidence/assessment-15-incidents/root-cause-analysis/findings.md](../evidence/assessment-15-incidents/root-cause-analysis/findings.md)
- [x] Review [incidents.log](incidents.log) · [incident-browser.log](incident-browser.log) · [api.log](api.log) · [query-comparison.json](query-comparison.json)
- Scope boundary. The isolated comparison demonstrates query behavior. Some before states use controlled fixtures.
