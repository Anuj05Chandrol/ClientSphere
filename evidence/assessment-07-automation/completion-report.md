# 07 · Conditional rules, scheduling, recovery, assignment and loop prevention

**Core verified · 90/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 27 / 23 / 12 / 15 / 13.

## Objective

Implement configurable triggers, conditions, actions, delayed follow-ups, retries, execution history, and safeguards against infinite automation loops. 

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

[backend/jobs.ts](../../backend/jobs.ts) · [backend/worker.ts](../../backend/worker.ts) · [backend/api.ts](../../backend/api.ts) · [tests/recovery.mjs](../../tests/recovery.mjs)

Create a Calls rule with Tasks and a delay. Tests covered stage changes, invalid actions, three failed attempts, manual recovery and one task after four BullMQ ticks. Generated actions bypass recursive dispatch. The Compose worker heartbeat passed. Execution records identify rule, source and version. Retries wait five and ten seconds before the final attempt. A real worker outage left the action pending. Recovery produced one matching task and preserved it across an API restart.

[api.log](../api.log) · [sandbox.log](../sandbox.log) · [services.log](../services.log) · [incident-browser.log](../incident-browser.log) · [compose-status.log](../compose-status.log) · [recovery.log](../recovery.log)

[Active-rules](screenshots/Active-rules.png) · [Builder](screenshots/Builder.png) · [Executions](screenshots/Executions.png) · [Pending-action](screenshots/Pending-action.png) · [Recovered-task](screenshots/Recovered-task.png) · [Rules](screenshots/Rules.png) · [Workflow-audit](screenshots/Workflow-audit.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

The test interrupted the worker in a separate Compose project. Thresholds use numeric comparisons.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
