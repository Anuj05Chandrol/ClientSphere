# 11 · Local lint, types, tests, security, build configuration and rollback

**Local simulation · 87/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 27 / 20 / 12 / 14 / 14.

## Objective

Automate linting, type checks, Node/Python tests, integration tests, security scanning, image publishing, staging, and rollback. 

## Handbook checklist
 
-  Create the required implementation in the project repository using clear module boundaries and readable naming. 
-  Demonstrate reproducible configuration across local, staging, and production-like environments without committing secrets. 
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

[quality.bat](../../quality.bat) · [test.bat](../../test.bat) · [rollback.mjs](../../rollback.mjs) · [.github/workflows/local.yml](../../.github/workflows/local.yml) · [generate-evidence.bat](../../generate-evidence.bat) · [advisories.py](../../advisories.py) · [local-tools.py](../../local-tools.py) · [verify-extended.bat](../../verify-extended.bat)

ESLint, Prettier, TypeScript, Bandit, Compose validation and all test stages passed. A disposable migration and data regression recovered the previous fixture. ESLint security rules scanned the TypeScript and test set. Python and aggregated backend coverage reports were generated. Offline OSV comparison after tooling updates found zero matches across 37 Python and 514 npm package versions. Independent local Docker builds passed for Node and Python.

[quality.log](../quality.log) · [security.txt](../security.txt) · [rollback.log](../rollback.log) · [security-js.json](../security-js.json) · [backend-coverage.log](../backend-coverage.log) · [scan.log](../scan.log) · [dependency-scan.json](../dependency-scan.json) · [advisories-before.json](../advisories-before.json) · [quality-final.log](../quality-final.log) · [build-final.log](../build-final.log) · [build-python.log](../build-python.log)

Log-based verification. No separate visual capture was made for this assessment.

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

Public feed snapshots can lag disclosures. The scan excludes OS packages. No hosted workflow or image publication.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
