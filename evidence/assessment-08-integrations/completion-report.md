# 08 · Consented signed callbacks for local email, calendar, telephony and leads

**Local simulation · 86/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 27 / 21 / 11 / 14 / 13.

## Objective

Integrate email and calendar sandbox, telephony mock/webhook, and external lead-capture endpoint. Store consent and integration status appropriately. 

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

[backend/sandbox.ts](../../backend/sandbox.ts) · [tests/sandbox.mjs](../../tests/sandbox.mjs)

Enable consent and simulate each kind. The first email callback recovered from an injected 503. Replays returned duplicate. Unsigned and unconsented events were denied. A validly signed callback was denied after individual channel revocation and accepted after re-enabling consent. Reusing an event ID with a different signed payload returned 409.

[sandbox.log](../sandbox.log) · [api.log](../api.log) · [browser.log](../browser.log) · [governance.log](../governance.log)

[Delivery-log](screenshots/Delivery-log.png) · [Integrations](screenshots/Integrations.png) · [Sandbox-Calendar](screenshots/Sandbox-Calendar.png) · [Sandbox-Calls](screenshots/Sandbox-Calls.png) · [Sandbox-Emails](screenshots/Sandbox-Emails.png) · [Sandbox-Leads](screenshots/Sandbox-Leads.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

The four requested local simulations share a signing key. No third-party service is connected.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
