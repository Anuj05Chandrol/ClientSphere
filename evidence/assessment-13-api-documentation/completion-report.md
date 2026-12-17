# 13 · OpenAPI, interactive Swagger and Postman examples

**Core verified · 90/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 28 / 22 / 12 / 14 / 14.

## Objective

Document lead, contact, company, opportunity, activity, import, automation, and webhook APIs including pagination and errors. 

## Handbook checklist
 
-  Create the required implementation in the project repository using clear module boundaries and readable naming. 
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

[backend/spec.ts](../../backend/spec.ts) · [tests/collection.mjs](../../tests/collection.mjs) · [docs/flows.md](../../docs/flows.md) · [backend/contracts.ts](../../backend/contracts.ts) · [backend/responses.ts](../../backend/responses.ts)

Swagger runs on port 4100. The harness validated requests and responses for 22 scenarios including the callback simulator, four batch methods and rejection of an unavailable retry. Zod models inputs and closed response schemas cover nested data and reduced views.

[openapi.json](../openapi.json) · [postman.json](../postman.json) · [collection.log](../collection.log) · [browser-api.log](../browser-api.log) · [governance.log](../governance.log)

[Swagger-events](screenshots/Swagger-events.png) · [Swagger-import](screenshots/Swagger-import.png) · [Swagger-items](screenshots/Swagger-items.png) · [Swagger-login](screenshots/Swagger-login.png) · [Swagger-relationships](screenshots/Swagger-relationships.png) · [Swagger](screenshots/Swagger.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

The harness injects signatures and runtime variables. Postman desktop execution and every possible error variant remain unverified.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
