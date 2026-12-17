# 10 · Local-only branch protection, review and migration workflow

**Local simulation · 70/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 22 / 16 / 10 / 10 / 12.

## Objective

Use feature branches, PR reviews, protected branches, code ownership, test requirements, and reviewed migrations. 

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

[review.mjs](../../review.mjs) · [docs/review.md](../../docs/review.md) · [.github/CODEOWNERS](../../.github/CODEOWNERS) · [.github/pull_request_template.md](../../.github/pull_request_template.md)

Run node review.mjs. It rejected direct main, missing database review and failed tests, and accepted the complete synthetic review.

[review.log](../review.log) · [authorization-regression.log](../authorization-regression.log)

Log-based verification. No separate visual capture was made for this assessment.

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

Simulated roles only. No actual independent reviewer, hosted branch controls, commits or remote activity.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
