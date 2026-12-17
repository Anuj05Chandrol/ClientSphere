# 05 · Mapped CSV validation, candidate review and explainable lead scores

**Core verified · 89/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 28 / 21 / 12 / 14 / 14.

## Objective

Build CSV import, normalization, duplicate candidate detection, validation reports, and configurable lead scoring with explainable factors. 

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

[intelligence.py](../../intelligence.py) · [sample.csv](../../sample.csv) · [test_intelligence.py](../../test_intelligence.py) · [backend/settings.ts](../../backend/settings.ts) · [app/features.tsx](../../app/features.tsx)

Load sample.csv and preview normalized phone and email. TestClient measured 5000 rows. Integration tests persisted the phone weight, detected matching phones and resolved duplicate rows. Priority, malformed input and invalid stages were covered. Client-side mapping and two score weights are captured. The admin review flow supports versioned name, phone and email selection for one matched lead.

[python.log](../python.log) · [preview.json](../preview.json) · [extended.log](../extended.log) · [python-coverage.json](../python-coverage.json) · [governance.log](../governance.log) · [incident-browser.log](../incident-browser.log)

[Adjusted-score](screenshots/Adjusted-score.png) · [Batch-results](screenshots/Batch-results.png) · [CSV-selected](screenshots/CSV-selected.png) · [Duplicate-and-score](screenshots/Duplicate-and-score.png) · [Field-selection](screenshots/Field-selection.png) · [Import](screenshots/Import.png) · [Match-review](screenshots/Match-review.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

Exact phone or email matching can miss near duplicates. Multiple candidates require manual review.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
