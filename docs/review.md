# Local change review · feature/edge-integrity

Scope includes database/003.sql, backend/api.ts and the worker retry tests. This is a single-author exercise using synthetic reviewer identities. It creates no Git objects and contacts no server.

1. Propose feature/edge-integrity against main and reference the invalid contact-company link test.
2. Inspect the migration in a restored workspace. It adds triggers to reject wrong endpoint kinds and prevents changing an item's kind. Existing corrupt edges would still need a separate data check. Dropping the prior job uniqueness constraint takes a table lock. Schedule this before workers start and avoid writes during transition.
3. Review handling of a duplicate submission, forbidden sales-role access and stale versions. The initial gate failed when rule validation preceded authorization. See evidence/authorization-regression.log. The corrected order passes evidence/api.log.
4. Require generic, security and database reviewer roles for this change. Block self-approval in an actual shared project. Use the checklist in .github/pull_request_template.md and reject if the gate fails, migration coverage is missing or secrets are present.
5. Run node review.mjs after quality.bat. Its fixtures model a direct main update, omitted migration reviewer, failing checks and a complete review. The simulation checks the local ownership mapping and the latest recorded gate. It cannot attest human approval.

Decision for the exercise is conditional acceptance of the tested local migration. Require a live rehearsal on the target dataset before use outside the assessment. Run node rollback.mjs for a disposable baseline recovery and node backup.mjs with the app stopped to verify a copy of the Windows database.
