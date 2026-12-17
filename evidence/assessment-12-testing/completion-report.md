# 12 · Regression suite for CRM invariants, unhappy paths and recovery

**Core verified · 95/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 29 / 23 / 13 / 15 / 15.

## Objective

Test duplicate contacts, relationship integrity, team access, pipeline transitions, automation retries, concurrent edits, and import failures. 

## Handbook checklist
 
-  Create the required implementation in the project repository using clear module boundaries and readable naming. 
-  Consider concurrency, duplicate requests/events, transaction boundaries, and safe retry behavior where relevant. 
-  Validate inputs and handle expected failures; do not expose stack traces, credentials, or sensitive data to end users. 
-  Add automated tests for the main success path, invalid input, authorization or boundary cases, and at least one failure path. 
-  Record setup/configuration steps and explain important design decisions in the project documentation. 

## Acceptance criteria
 
-  The feature can be run and demonstrated from the documented setup instructions. 
-  The expected business behavior is enforced by the backend/service, not just simulated in the interface. 
-  Relevant automated tests pass and test results are included in the submission. 
-  The implementation handles invalid input and foreseeable failure conditions with useful, safe errors. 
-  The learner can explain the design, demonstrate the feature, and make a small requested change during review.

## Implementation and verification

[tests/api.mjs](../../tests/api.mjs) · [tests/extended.mjs](../../tests/extended.mjs) · [tests/incidents.mjs](../../tests/incidents.mjs) · [tests/login.test.tsx](../../tests/login.test.tsx) · [tests/sandbox.mjs](../../tests/sandbox.mjs) · [tests/governance.mjs](../../tests/governance.mjs) · [tests/accessibility.mjs](../../tests/accessibility.mjs) · [tests/load.mjs](../../tests/load.mjs) · [tests/browsers.mjs](../../tests/browsers.mjs) · [tests/keyboard.mjs](../../tests/keyboard.mjs) · [tests/recovery.mjs](../../tests/recovery.mjs)

Run test.bat with local services. Concurrent versions, duplicate contacts, team scope, invalid links and stages, retry recovery, bad imports and a simulated intelligence outage passed. The coverage run repeated 56 Node tests. Eight clients exercised two tenants with 20,110 leads for two minutes. All three browser engines passed. The extended run covered five minutes. Real service interruption tests verified worker catch-up, a 503 during intelligence downtime, and authenticated recovery after API restart.

[api.log](../api.log) · [extended.log](../extended.log) · [incidents.log](../incidents.log) · [frontend.log](../frontend.log) · [sandbox.log](../sandbox.log) · [backend-coverage.log](../backend-coverage.log) · [python-coverage.json](../python-coverage.json) · [accessibility.json](../accessibility.json) · [governance.log](../governance.log) · [load.json](../load.json) · [load-baseline.json](../load-baseline.json) · [browsers.json](../browsers.json) · [endurance.json](../endurance.json) · [keyboard.json](../keyboard.json) · [recovery.log](../recovery.log)

[chromium-dashboard](screenshots/chromium-dashboard.png) · [chromium-pipeline](screenshots/chromium-pipeline.png) · [chromium-preview](screenshots/chromium-preview.png) · [chromium-relationships](screenshots/chromium-relationships.png) · [firefox-dashboard](screenshots/firefox-dashboard.png) · [firefox-pipeline](screenshots/firefox-pipeline.png) · [firefox-preview](screenshots/firefox-preview.png) · [firefox-relationships](screenshots/firefox-relationships.png) · [tablet-Import-history](screenshots/tablet-Import-history.png) · [tablet-Import](screenshots/tablet-Import.png) · [tablet-Leads](screenshots/tablet-Leads.png) · [tablet-Login](screenshots/tablet-Login.png) · [tablet-Overview](screenshots/tablet-Overview.png) · [tablet-Pipeline](screenshots/tablet-Pipeline.png) · [tablet-Settings](screenshots/tablet-Settings.png) · [webkit-dashboard](screenshots/webkit-dashboard.png) · [webkit-pipeline](screenshots/webkit-pipeline.png) · [webkit-preview](screenshots/webkit-preview.png) · [webkit-relationships](screenshots/webkit-relationships.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

The endurance measurement uses PGlite and a live Python service. Service interruptions ran separately on PostgreSQL and Redis.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
