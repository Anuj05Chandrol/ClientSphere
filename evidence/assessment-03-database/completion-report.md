# 03 · Tenant-safe relationships, pipeline stages, custom attributes and transactions

**Core verified · 90/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 28 / 23 / 12 / 14 / 13.

## Objective

Model many-to-many contacts/companies, opportunity teams, ownership, activities, custom fields, deduplication keys, and audit history. 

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

[database/001.sql](../../database/001.sql) · [database/002.sql](../../database/002.sql) · [database/003.sql](../../database/003.sql) · [backend/db.ts](../../backend/db.ts) · [database/004.sql](../../database/004.sql) · [database/005.sql](../../database/005.sql)

Migrations through 005 ran on PostgreSQL 16 and PGlite. Wrong endpoint types failed direct SQL checks. The browser exercise persisted an attribute, deal share and call parent. Version checks protected simultaneous edits. PostgreSQL preserved the marker activity across the six-service restart. Migration 004 added tenant-scoped grants and batch constraints. Migration 005 protects deleted keys and records callback fingerprints.

[services.log](../services.log) · [extended.log](../extended.log) · [incident-browser.log](../incident-browser.log) · [docker-before.log](../docker-before.log) · [docker-after.log](../docker-after.log) · [postgres-recovery.log](../postgres-recovery.log)

[Deal-value](screenshots/Deal-value.png) · [Multiple-companies](screenshots/Multiple-companies.png) · [Opportunity-pipeline](screenshots/Opportunity-pipeline.png) · [Related-call](screenshots/Related-call.png) · [Team-and-field](screenshots/Team-and-field.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

Global stages and a shared item table remain design trade-offs. The migration was tested on synthetic scale.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
