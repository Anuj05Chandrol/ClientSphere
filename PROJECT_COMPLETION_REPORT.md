# ClientSphere · Local assessment report

**62 automated tests passed. 109 Playwright screenshots. Estimated 1304/1500.** All 15 areas have local evidence. Independent grading remains open. The score is a self-assessment. See [scorecard](evidence/assessment-scorecard.md), [test results](evidence/test-execution-summary.md), [screenshots](evidence/all-screenshots.md) and [remaining gaps](evidence/known-limitations.md).

Run start.bat, open http://127.0.0.1:3000 and sign in as admin@atlas1.test with LocalSphere!26. Run quality.bat while services are running. See [README](README.md) for all roles, setup, checks and screenshot regeneration. The capture script adds synthetic organizations for isolated import and callback exercises.

Users can manage contacts, leads and deals, link activities, move opportunities between stages, preview CSV imports, review duplicates and explore forecasts. Administrators can configure team access, channel consent, scoring and automation rules. Signed provider callbacks run locally.

The [load exercise](evidence/load.json) completed 4,588 requests with 0 failures and p95 latency of 60 ms. [Browser scenarios](evidence/browsers.json) passed on three engines. [API tests](evidence/collection.log) covered 22 collection scenarios. See the [evidence directory](evidence/master-evidence-index.md) for all 15 assessment reports.

Next.js, React, TypeScript, Tailwind and TanStack Query serve the CRM. Express and Zod enforce scoped SQL operations. Windows uses embedded PostgreSQL with direct job polling. FastAPI calculates forecasts, priorities and CSV previews. The [offline stack](docs/offline-stack.md) ran Next, Express, FastAPI, PostgreSQL 16, Redis 7 and BullMQ. A test record persisted across restart. The nginx TLS and Prometheus overlay returned verified readings. Migrations add memberships, role policies, custom fields, contact and deal relationships, import history, stages, audit and execution records. See [service flows](docs/flows.md).

|Area|Verification|Estimate /100|
|---|---|---:|
|01 frontend|Core verified|91|
|02 backend|Core verified|89|
|03 database|Core verified|90|
|04 access-control|Core verified|85|
|05 python-processing|Core verified|89|
|06 sales-intelligence|Core verified|81|
|07 automation|Core verified|90|
|08 integrations|Local simulation|86|
|09 docker|Core verified|95|
|10 git-collaboration|Local simulation|70|
|11 cicd|Local simulation|87|
|12 testing|Core verified|95|
|13 api-documentation|Core verified|90|
|14 deployment|Local simulation|82|
|15 incidents|Local simulation|84|

The app is for trusted local synthetic data. Session tokens live in browser storage and demo credentials are shared. Migration 004 adds team grants, resource permissions, import replay and channel consent. Avoid real data. Migration 005 retires replay keys and binds callback IDs to payloads. Offline OSV checks covered npm and Python packages. The [five-minute run](evidence/endurance.json) completed 11,330 requests with zero failures and p95 of 63 ms. Both standalone images passed [six-service checks](evidence/proof-status.log) and [fault recovery](evidence/recovery.log). [Keyboard checks](evidence/keyboard.json) covered the record editor in three engines. OS packages, longer endurance and assistive technology user studies fall outside these measurements. See the [35-second tour](evidence/demo-recordings/walkthrough.mp4). No remote Git operation, publication or production deployment was performed.
