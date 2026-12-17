# 04 · Organization roles, team scope, field controls and sensitive reads

**Core verified · 85/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 26 / 21 / 11 / 14 / 13.

## Objective

Implement organization/team roles, record ownership, sharing rules, field restrictions, and audit access to sensitive customer data. 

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

[backend/settings.ts](../../backend/settings.ts) · [backend/api.ts](../../backend/api.ts) · [app/controls.tsx](../../app/controls.tsx) · [tests/governance.mjs](../../tests/governance.mjs)

Change a member team in Settings. Tests verified revocation, role denial, isolation, share visibility, audit entries, masking and account throttling. Extra-team view, edit and removal passed along with resource write denial, manager link denial and masked directory tests.

[api.log](../api.log) · [extended.log](../extended.log) · [incident-browser.log](../incident-browser.log) · [governance.log](../governance.log)

[admin-dashboard](screenshots/admin-dashboard.png) · [Audit](screenshots/Audit.png) · [manager-dashboard](screenshots/manager-dashboard.png) · [marketing-dashboard](screenshots/marketing-dashboard.png) · [sales-dashboard](screenshots/sales-dashboard.png) · [Settings](screenshots/Settings.png) · [support-dashboard](screenshots/support-dashboard.png) · [Team](screenshots/Team.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

Role visibility is predefined. The additional team editor can edit shared records but cannot delete another owner’s records.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
