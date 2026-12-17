# 09 · Six service definitions, persistent storage, health and dependency ordering

**Core verified · 95/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 29 / 23 / 13 / 15 / 15.

## Objective

Containerize UI, API, intelligence service, PostgreSQL, Redis, and automation workers with health checks and persistent data. 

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

[docker-compose.yml](../../docker-compose.yml) · [Dockerfile](../../Dockerfile) · [Python.Dockerfile](../../Python.Dockerfile) · [tests/services.mjs](../../tests/services.mjs) · [compose.offline.yml](../../compose.offline.yml) · [docs/offline-stack.md](../../docs/offline-stack.md) · [stack-check.mjs](../../stack-check.mjs) · [compose.proof.yml](../../compose.proof.yml) · [verify-extended.bat](../../verify-extended.bat)

Compose configuration validated. Cached PostgreSQL and Redis images ran on loopback with temporary storage. A missing ioredis dependency was fixed and the host worker completed four cycles. The offline manifest started six healthy services. After a stop and restart, an authenticated request found the original activity. Import and the Docker UI also passed. Both standalone images built with networking disabled for build steps. The separate six-service stack served the login screen and passed authenticated recovery checks without application bind mounts.

[quality.log](../quality.log) · [services.log](../services.log) · [worker-failure.log](../worker-failure.log) · [compose-status.log](../compose-status.log) · [docker-before.log](../docker-before.log) · [docker-after.log](../docker-after.log) · [docker-browser.log](../docker-browser.log) · [build-final.log](../build-final.log) · [build-python.log](../build-python.log) · [proof-start.log](../proof-start.log) · [proof-status.log](../proof-status.log) · [proof-mounts.log](../proof-mounts.log) · [recovery.log](../recovery.log)

[Container-health](screenshots/Container-health.png) · [Container-import](screenshots/Container-import.png) · [Container-monitor](screenshots/Container-monitor.png) · [Container-overview](screenshots/Container-overview.png) · [Container-policy](screenshots/Container-policy.png) · [Persistent-record](screenshots/Persistent-record.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

Requires prepared Linux x64 dependencies and cached base images. The isolated proof database uses temporary storage.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
