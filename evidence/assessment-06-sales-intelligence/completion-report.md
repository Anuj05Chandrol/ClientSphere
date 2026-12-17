# 06 · Conversion, weighted forecast, velocity and priority analysis

**Core verified · 81/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 25 / 19 / 11 / 13 / 13.

## Objective

Provide pipeline conversion, sales velocity, forecast, and lead-priority analytics with documented assumptions and reproducible calculations. 

## Handbook checklist
 
-  Create the required implementation in the project repository using clear module boundaries and readable naming. 
-  Include sample input/output, data validation, error handling, and a small performance or correctness benchmark. 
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

[intelligence.py](../../intelligence.py) · [app/insights.tsx](../../app/insights.tsx)

Compare Reports and Forecast. Python verified a 620 projection on the two-deal fixture. The seeded comparison reduced gross 781600 to 347130. Priority tests verified a configured score of 90. Browser evidence covers pipeline selection and chart drill-down.

[forecast.json](../forecast.json) · [python.log](../python.log) · [incidents.log](../incidents.log) · [extended.log](../extended.log) · [recording.log](../recording.log)

[Forecast](screenshots/Forecast.png) · [Pipeline-report](screenshots/Pipeline-report.png) · [Priorities](screenshots/Priorities.png) · [Reports](screenshots/Reports.png) · [Stage-drilldown](screenshots/Stage-drilldown.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

Probabilities are fixed assumptions. Historical seed closures are approximate.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
