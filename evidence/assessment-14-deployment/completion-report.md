# 14 · Local production-readiness simulation, TLS, private data, metrics and restoration

**Local simulation · 82/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 25 / 20 / 11 / 13 / 13.

## Objective

Deploy multi-tenant CRM with secure domains, HTTPS, private database, backups, logs, metrics, and configurable integrations. 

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

[backup.mjs](../../backup.mjs) · [rollback.mjs](../../rollback.mjs) · [tests/tls.mjs](../../tests/tls.mjs) · [infrastructure/nginx.conf](../../infrastructure/nginx.conf) · [infrastructure/prometheus.yml](../../infrastructure/prometheus.yml) · [infrastructure/observe.yml](../../infrastructure/observe.yml) · [verify-operations.mjs](../../verify-operations.mjs)

The test proxy verified TLS 1.3 with HTTP 200. Backup verification compared all public table digest and count pairs. The staging rollback recovered a pre-migration snapshot. The running nginx proxy verified TLS 1.3 with a local certificate and Prometheus returned a live request count. A pg_dump and pg_restore round trip matched all public table counts and digests.

[restore-v3.log](../restore-v3.log) · [tls.log](../tls.log) · [health.json](../health.json) · [metrics.txt](../metrics.txt) · [rollback.log](../rollback.log) · [observability.log](../observability.log) · [compose-status.log](../compose-status.log) · [docker-browser.log](../docker-browser.log) · [postgres-recovery.log](../postgres-recovery.log)

[Monitoring](screenshots/Monitoring.png) · [Requests](screenshots/Requests.png) · [Service-readiness](screenshots/Service-readiness.png) · [Targets](screenshots/Targets.png) · [Uptime](screenshots/Uptime.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

The local certificate, ephemeral monitoring store and desktop credentials are for simulation only. No external availability or long-term recovery claim.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
