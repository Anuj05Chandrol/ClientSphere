# Local verification · 62 automated tests passed

|Suite|Passed|What was checked|
|---|---:|---|
|[API](api.log)|7|Sessions, tenant isolation, relationships, stale writes, import replay and recovery|
|[Extended](extended.log)|8|Revocation, policies, audit, replay keys, constraints, scoring, throttling and dependency outage|
|[Governance](governance.log)|8|Additional team roles, write denial, batch lifecycle, masked directory, edge denial concurrent reads, retired keys and atomic selective merge|
|[Python](python.log)|5|CSV, forecast, malformed data, priorities and 5000-row benchmark|
|[Incidents](incidents.log)|3|Assignment, query count and forecast controls|
|[React](frontend.log)|1|Registration and authentication error|
|[Sandbox](sandbox.log)|7|Four callbacks, conflicting callback IDs, channel consent and workflow validation|
|[Postman templates](collection.log)|22|Supertest harness with dynamic token, version and signature values|
|[TLS](tls.log)|1|Local certificate verification and health forwarding|

The [quality gate](quality.log) passed. [Aggregate Node coverage](backend-coverage.log) reran 56 of these tests, counted once. It measured 97.17% lines, 91.59% branches and 90.14% functions in the seven loaded backend files. It excludes the process entry points and frontend. [Python coverage](python-coverage.json) measured 53 of 53 statements in intelligence.py. The Starlette HTTPX TestClient warning remains. The [two-minute load test](load.json) ran eight concurrent clients against 20,110 leads in two isolated tenants. Across 4,588 requests there were zero failures. Median latency was 38 ms and p95 was 60 ms. Four snapshots took 286–365 ms and transferred 120,628–124,031 bytes each with gzip. See the [earlier run](load-baseline.json) for comparison. Synthetic data may compress better than actual customer records.

The [three-engine run](browsers.json) passed in Edge, Firefox and WebKit. The [query comparison](query-comparison.json) returned identical relationships in one query versus 51. [Offline OSV checks](dependency-scan.json) found no matches or unresolved comparisons for 37 Python and 514 npm package versions after [initial findings](advisories-before.json). This excludes OS packages and disclosures missing from the snapshots. The [first report run](v5-run.log) failed because the browser index was omitted. The corrected generator validates all 109 screenshot references.

## Separate evidence

- [PostgreSQL recovery](postgres-recovery.log) matched a fresh restored copy to the running container database. The first verifier compared unordered SQL results and [failed](restore-order-failure.log). Explicit ordering fixed the comparison. This test leaves its local archive and recovery database intact.

- [Browser](browser.log), [API](browser-api.log), [incidents](incident-browser.log), [tablet](accessibility.json), [Docker](docker-browser.log) and [recorded walkthrough](recording.log) are separate from the test count. The [inventory](all-screenshots.md) links every screenshot. The seven tablet states had zero reported violations for the selected WCAG 2.0/2.1 A/AA rules. Manual checks remain necessary.
- [ESLint](security-js.json) and [Bandit](security.txt) found no issues under configured rules. No dependency inventory was uploaded to a scanner.
- [Six services](compose-status.log) ran with cached bases. Compare [before](docker-before.log) and [after](docker-after.log). [nginx and Prometheus](observability.log) served a verified request and sample. [Review](review.log), [rollback](rollback.log) and [offline restore](restore-v3.log) have separate logs.
- The [initial tablet audit](axe-initial.json) found missing title and low contrast. The [initial security lint](lint-initial.log) flagged nested schema regexes. Fixes used explicit metadata, higher contrast and simpler alternatives. An [unavailable process](governance-unavailable.log) returned 503 before service restart. [Docker origin failure](docker-origin-failure.log) was corrected with a loopback dev origin. Prometheus needed an initial scrape interval. Logs may show optional JSON-page favicon 404s. The required API requests succeeded.

## Extended checks outside the 62-test count

- The [latest quality gate](quality-final.log) passed. [Node](build-final.log) and [Python](build-python.log) built offline with project-local runtimes. The [six services](proof-status.log) ran using [image digests and mount inspection](proof-mounts.log). The [recovery test](recovery.log) queued work during downtime, recovered exactly one matching task, observed HTTP 503 during intelligence downtime and verified session continuity after the API restart.
- The [five-minute load run](endurance.json) recorded 11,320 paginated reads and ten full snapshots across eight clients and 20,110 synthetic leads. All 11,330 requests succeeded. Median page latency was 40 ms, p95 was 63 ms and p99 was 71 ms. This run used an isolated embedded database. The separate fault test used PostgreSQL, Redis and BullMQ.
- In the [Leads screenshot](assessment-12-testing/screenshots/tablet-Leads.png), the current navigation item has a visible yellow and white focus outline. The table headings, search controls and action button are visible at tablet width. The [first keyboard run](keyboard.log) exposed a reverse Tab escape. Explicit focus wrapping fixed it. [Three engines](keyboard.json) passed named dialog access, focus containment, Escape restoration, visible focus and the 320 CSS pixel document width check.
- The [seven-screen audit](accessibility.json) found zero violations. The initial automated contrast pass could not evaluate 29 scrolled sidebar targets. A follow-up scrolled each target into view, verified its center by hit testing and measured the computed foreground and background. Minimum contrast was 7.88 to 1. This covers those states and does not certify every interaction or screen reader.
