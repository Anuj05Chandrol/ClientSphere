# Runtime and verification boundaries

```mermaid
sequenceDiagram
 participant Browser
 participant API
 participant DB
 participant Python
 Browser->>API: Login or register
 API->>DB: Check scrypt verifier and persist token hash
 API-->>Browser: Bearer session
 Browser->>API: Workspace with bearer
 API->>DB: Resolve member, organization and policy
 API->>DB: Filter kinds and ownership, team or deal membership
 API->>DB: Audit sensitive read
 API->>Python: Forecast and priorities for visible records
 API-->>Browser: Scoped records, scores and links
 Browser->>API: Refresh
 API->>DB: Atomically replace active hash
 Browser->>API: Logout
 API->>DB: Delete session
```

```mermaid
flowchart TD
 CSV --> Mapping --> Preview
 Preview --> Normalize --> Validate
 Validate -->|invalid| Report
 Validate -->|email or phone exists| Duplicate
 Validate -->|ready| Score
 Score --> Confirmation
 Confirmation --> Recheck
 Recheck --> Transaction
 Transaction --> BatchRows
 Transaction --> Lead
 Lead --> Rule
 StageChange --> Rule
 Rule -->|matches threshold| ExecutionKey
 ExecutionKey --> Immediate
 ExecutionKey --> Scheduled
 Scheduled --> Lock --> Savepoint
 Savepoint --> Success
 Savepoint --> Retry --> Failed
 Failed --> ManagerRecovery
```

```mermaid
flowchart LR
 Browser -->|loopback 3000| Next
 Next --> Express
 Express --> FastAPI
 Express --> DB
 Worker --> DB
 Redis --> Worker
 DB --> Data
```

Compose describes the final diagram. Windows runs the API poller instead of the separate BullMQ worker and stores embedded PostgreSQL under data/. The container test uses a host Node worker and two temporary Docker services. The TLS test uses an ephemeral self-signed certificate trusted only by the test client. Neither test establishes public availability.

## Additional REST contracts

GET /api/v1/imports?page=1 lists up to 25 batches. GET /api/v1/imports/{id} returns metadata and row decisions. PATCH accepts title and version. DELETE needs version and administrator privileges, and keeps leads intact. POST /api/v1/import accepts an optional Idempotency-Key. A retained batch with matching payload returns the stored row decisions. A changed payload with that key produces 409. Migration 005 retires the key after deletion. Reusing it cannot recreate the batch or its leads. Signed callback IDs also bind to payload fingerprints. A different payload under the same ID returns 409.

POST /api/v1/settings accepts administrator commands. Use action member with id, team and role, invite with email, password, team and role, organization with name, score with points from 0 through 50, policy with role and hide, or resolve with a duplicate row id. A successful command returns true. Additional actions include access with id, team and access (reader, editor or remove), and permission with role, resource and write. POST /api/v1/consent optionally accepts kind alongside enabled to override an individual channel. Global consent is required first. Support masking is mandatory. The default team name is an authorization boundary.

POST /api/v1/items accepts optional custom with label and value, activity parent id, or opportunity pipeline id. A repeated Idempotency-Key on this endpoint returns the existing visible row for an identical request and conflicts when the payload changes while that row exists. An opportunity requires one of the six named stages. Use the version returned by GET for updates. Rule stage contains the record kind or the kind followed by a space and changed. The note encodes the action and optional delay in minutes separated by a colon.

GET /api/v1/workspace supplies the latest 500 import rows and 100 audit, job and execution entries, subject to role. For the Postman collection set base, token and itemId. Replace the DELETE version after PUT. Signed events require consent and a computed signature. The local collection harness resolves these values independently. POST /api/v1/simulate uses admin consent, a configured key and the fixed loopback callback. GET /metrics is on Express outside the versioned router. FastAPI POST /priority accepts an array of id, email and phone presence flags and points. See intelligence.py for the input models.
