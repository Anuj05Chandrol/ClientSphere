# Implementation guide

```mermaid
flowchart LR
 Browser --> Next
 Next -->|rewrite| Express
 Express -->|session hash and scope| PostgreSQL
 Express -->|preview or forecast| FastAPI
 Express -->|mutation plus audit and jobs| PostgreSQL
 Worker -->|locked due rows| PostgreSQL
 Redis -->|Compose scheduler only| Worker
```

The Next App Router client uses React Query to reload the authorized workspace after mutations. It filters that snapshot locally. This keeps the demo consistent after edits but does not scale to large tenants. A paginated REST list also exists. Express validates with Zod, derives tenant and team from the session, applies kind and ownership predicates and calls Python with a five second timeout. The health check includes both dependencies. A failed forecast prevents workspace loading.

```mermaid
erDiagram
 org ||--o{ member : contains
 member ||--o{ session : holds
 member ||--o{ item : owns
 item ||--o{ link : contact
 item ||--o{ link : company
 item ||--o{ collaborator : deal
 member ||--o{ collaborator : shares
 member ||--o{ job : receives
 org ||--o{ audit : records
```

database/001.sql is a repeatable baseline executed before the seed. backend/db.ts records later migrations in migrations in the same transaction as their SQL. Migration 002 adds memberships, activity links, scoring, import history, pipeline constraints, custom fields and replay keys. Migration 004 adds team_access for cross-team grants, permission for scoped write restrictions, integration_consent for channel overrides and batch versions and replay keys. Migration 003 adds business roles, execution uniqueness by source version, immutable record kinds and typed edge guards. The query layer uses parameterized PostgreSQL SQL with PGlite locally and pg in Compose. Composite foreign keys enforce matching tenants for owners and links. Record kinds share item, so endpoint validation enforces the types at link ends. Unique tenant/kind/email rejects normalized duplicates. Version checks under row locks reject stale updates with 409. Links cascade on deletion. Seed generation runs once if org is empty. Add future migrations as ordered scripts with explicit startup calls and validate on a restored copy first.

CSV flows through Express to Python with existing addresses. A valid email and nonempty name yield 50 points, and seven or more phone digits add 25 by default. Preview is recalculated on commit. A transaction inserts Ready rows and each matching rule runs once on creation. Generated actions bypass rule dispatch. Rules also accept stage change events. Scheduled jobs are unique by source, version and rule. Polling locks due jobs, uses a savepoint and retries failures at five second intervals. Only failed jobs can be reset. Immediate rule actions and delayed jobs have separate audit messages.

Forecast is the sum of amount times stage likelihood. Discovery, Qualified, Proposal, Negotiation, Won and Lost use 10%, 30%, 60%, 80%, 100% and 0%. Win rate is won count divided by all deals, including open deals. Daily won revenue is won value divided by total creation-to-close duration of won deals in days, minimum one day per deal. The migration sets an estimated close time for previously closed seed records. Conversion uses all visible deals. Priorities use the saved organization weight and the presence of visible contact fields. Preview can override the phone weight for that batch. No currency conversions or time horizon are applied.
