# ClientSphere | Local assessment build

Use synthetic data only. This is a local assessment build for a trusted Windows workstation. See [progress](PROJECT_PROGRESS.md) and [evidence](evidence/master-evidence-index.md).

## Verified paths

Use the Windows runner below for day-to-day testing. For the six-service version and the local nginx and Prometheus overlay, see [offline Compose instructions](docs/offline-stack.md). Both paths use isolated synthetic databases. See [the recorded walkthrough](evidence/demo-recordings/walkthrough.mp4), [full inventory](evidence/all-screenshots.md) and [quality results](evidence/test-execution-summary.md).

## Start

Tested with Node 24.18.1, Python 3.11 and Microsoft Edge. Dependencies already exist here. On a fresh copy omit generated folders, run setup.bat with registry access, then start.bat from the project root. Wait for Ready and open http://127.0.0.1:3000. Keep that window open. Run stop.bat from another window before restarting. If a previous terminal crashed, verify that ports 3000, 4100 and 8100 are free before clearing the stale marker with stop.bat. Never start two processes against data/.

Use **LocalSphere!26** for these development accounts.

|Account|Scope|
|---|---|
|admin@atlas1.test|All organization records, relationships, audit, rules and sandbox consent|
|manager@atlas1.test|Organization records, import, audit, rules and sharing|
|sales@atlas1.test|East team, shared opportunities and own records|
|sales2@atlas1.test|West team and explicitly shared opportunities|
|marketing@atlas1.test|Team leads, contacts and companies|
|support@atlas1.test|Team service records, contacts and companies with email field masked|
|admin@atlas2.test|Separate empty organization|

Other than managers and admins, edits require ownership or deal collaboration. Registration makes a separate organization. Sessions use a random bearer token, stored hashed for eight hours. Refresh replaces it without extending expiry. Sign out revokes it. The UI requires login again on expiry.

## Demonstration

1. Sign in as admin. Select a revenue bar to filter opportunities. Use Pipeline to change a deal stage and Forecast to check the totals.
2. In Contacts search for 27, open record #27 and expand Linked companies. The two initial relationships are independent. Click a company to toggle a link. Use Deal team in an opportunity for sharing.
3. Preview sample.csv under Import with default columns. Check normalized addresses, scores, repeated and invalid records. Importing changes the persistent dataset and affects subsequent screenshot expectations.
4. Under Rules create a rule named Review, select Calls, set minimum amount to 0, choose Tasks and enter a one-minute delay. Save a new call. Check Executions, refresh after a minute and inspect Tasks and Audit. Immediate actions use Tasks, Emails, Notifications or Calendar. Assign uses the rule owner for new leads. Invalid rule syntax is rejected. A job that fails three times can be retried as a task.
5. Enable Integrations consent for local sandbox events. For signed events put a random WEBHOOK_KEY in a project .env file before startup. This checkout has a generated signing key in .env. Do not share it. No external provider is contacted.
6. Use Settings to create a member, change role and team, mask CRM contact details or change phone points. Membership changes revoke that user's sessions. Import history retains row decisions. Duplicates lets administrators keep the existing record. Priorities displays score factors. Reports filters revenue by pipeline. Monitoring checks service readiness.
7. In an editable profile, enter a field label and value and save. Select an existing custom field and clear the value to remove it. Select Related record on a call to see its parent in Timeline.

8. In Settings use Additional teams to grant a member read or edit access outside the primary team. Changing the primary team revokes extra grants and sessions. Resource permissions restrict writes without expanding a role's visibility. Support sees masked notes, contact fields and member aliases.
9. Use Import history to rename a batch or remove its history as administrator. Removing history does not remove leads. Use Integrations to revoke an individual callback channel while keeping the other channels enabled.

## API and tests

Open http://127.0.0.1:4100/docs/ for Swagger and http://127.0.0.1:8100/docs for FastAPI. Use POST /api/v1/login, then send the returned token as Bearer. GET /api/v1/items/Leads?page=1&q=roy&sort=name returns up to 25 records. POST /api/v1/items with {"kind":"Leads","name":"Ava"} returns the inserted row. PUT and DELETE require its current version. Error objects include error and requestId. Sign POST /api/v1/events with X-Signature, hex HMAC-SHA256 over compact JSON.stringify of the parsed body. Example payload {"event":"sandbox-1","kind":"Calls","name":"Inbound"}. Reuse of the event ID returns {"duplicate":true}. See tests/api.mjs. Export docs with node --import tsx backend/spec.ts --export.

With services running, execute test.bat for TypeScript, pytest, Supertest, incident regressions and Vitest. quality.bat adds ESLint security rules, Prettier, Bandit and Docker Compose validation, requiring Docker CLI. generate-evidence.bat reruns tests and captures Edge screenshots using the original seed state. Each run also registers a new synthetic workspace in data/ for import and sandbox exercises. The incident browser routes real requests to a separate Express instance with disposable PGlite. Fresh copies need an ignored .env containing new random WEBHOOK_KEY and DB_PASSWORD values to exercise signed events. Run node --import tsx tests/services.mjs separately with Docker Desktop and locally cached postgres:16-alpine and redis:7-alpine. The check uses temporary memory-only containers. The API tests use disposable in-memory databases and live Python. Evidence logs are replaced on rerun. See [design](docs/design.md) and [operations](docs/operations.md).

## Extended verification

For a fresh evidence run, prepare the project runtimes described in the offline Compose instructions. Run .venv\Scripts\python local-tools.py to populate .checks with public OSV feeds and portable Firefox and WebKit builds. The comparison runs locally. With Docker Desktop available and the Windows app running, run verify-stack.bat, verify-extended.bat and then generate-evidence.bat. These scripts add synthetic examples, restart the local Compose services and replace generated evidence. Run .venv\Scripts\python reports.py to validate the resulting evidence and rebuild the scorecard without repeating the capture.
