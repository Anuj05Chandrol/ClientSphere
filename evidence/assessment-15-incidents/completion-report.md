# 15 · Five controlled investigations and regression exercises

**Local simulation · 84/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 26 / 19 / 11 / 14 / 14.

## Objective

Investigate duplicate imports, wrong lead assignment, failed automation, inaccurate forecast, and slow reporting; submit RCA and regression tests. 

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

[tests/incidents.mjs](../../tests/incidents.mjs) · [tests/api.mjs](../../tests/api.mjs) · [incident-browser.mjs](../../incident-browser.mjs) · [evidence/assessment-15-incidents/root-cause-analysis/findings.md](../../evidence/assessment-15-incidents/root-cause-analysis/findings.md)

Reproduce with test.bat and the incident browser. Owner 6 changed to 3 for the next lead. Recovery created one task. Duplicate replay added no second lead. Forecast and query comparisons matched expected controls. The repeated query comparison logged 51 statements versus one with identical relationships. The browser captured both query counts and measured timings for 50 contacts.

[incidents.log](../incidents.log) · [incident-browser.log](../incident-browser.log) · [api.log](../api.log) · [query-comparison.json](../query-comparison.json)

[Gross-and-weighted](screenshots/Gross-and-weighted.png) · [Query-comparison](screenshots/Query-comparison.png) · [Recovered](screenshots/Recovered.png) · [Repeated-address](screenshots/Repeated-address.png) · [Retry-limit](screenshots/Retry-limit.png) · [Reviewed-duplicate](screenshots/Reviewed-duplicate.png) · [Routing-after](screenshots/Routing-after.png) · [Routing-before](screenshots/Routing-before.png) · [Weighted-stages](screenshots/Weighted-stages.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

The isolated comparison demonstrates query behavior. Some before states use controlled fixtures.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
