# Local Compose verification

The tested manifest is compose.offline.yml. It binds Next to 127.0.0.1 port 33106. The Windows runner remains independent on 3000. The two databases contain separate synthetic tenants. The stack was exercised with Docker Desktop Linux containers and these previously cached images.

|Image|Use|
|---|---|
|postgres:17-bookworm|Debian userspace only for Next, Express, BullMQ and Python. Replacing the entrypoint prevents PostgreSQL starting in those four services.|
|postgres:16-alpine|PostgreSQL database in .linux/pg|
|redis:7-alpine|Redis scheduler with temporary data. Durable jobs reside in PostgreSQL.|
|nginx:alpine|Local TLS reverse proxy on 34443|
|prom/prometheus:latest|Temporary scraper on 39090|

Run setup.bat on a fresh copy, prepare a private .env with random alphanumeric DB_PASSWORD and WEBHOOK_KEY values, then run verify-stack.bat. Keep the database password stable once initialized. Docker must already have those tags and permission to bind this project directory. No pull, build or publication is performed. The standalone build procedure below runs separately.

prepare-linux.bat uses .linux/node_modules for Linux Node and native binaries. npm force bypasses Windows package platform checks only in this isolated install. Dependency scripts are disabled. It downloads a checksum-verified standalone CPython archive and Linux wheels if absent. The archive executes from a container memory mount. The Python service installs wheels offline into a separate virtual environment bound to .linux/venv. Windows dependencies stay in .venv and node_modules. Source staging copies only application files. Docker manages normal container metadata and networking. No host trust store is changed.

The verification script creates a synthetic activity, stops all six CRM services, checks its ID and name after restart, imports one lead and validates the batch list. It also starts the optional observability overlay, verifies TLS with only the generated local certificate, waits for a Prometheus sample and captures browser evidence. The overlay is bound to localhost. The TLS certificate is exclusively for testing. Repeated runs add test activities and batch history. Use stop-stack.bat to stop only this Compose project. No cleanup of PostgreSQL data is performed.

Initial troubleshooting revealed that the Python archive needed an executable temporary mount and that Next dev connections on the mapped port required explicit loopback permission. Prometheus may take more than one interval to expose a sample. The verification probe now retries while this happens. Browser logs may include optional favicon 404s from direct JSON pages. Application request status, readiness and screenshot files are recorded separately.

For a code refresh, stop the stack before staging and restarting. Check database migrations before using an older checkout. Do not copy the embedded Windows database into PostgreSQL server storage. For the separate in-memory scheduler verification use node --import tsx tests/services.mjs. That test never connects to the persistent stack.

## Standalone images and recovery

Run prepare-linux.bat before the first build. This populates the local Linux x64 Node modules, Python runtime and wheels. Keep the cached bookworm and Alpine images listed above. Run [verify-extended.bat](../verify-extended.bat) with the Windows runner and local browser tools available. The Dockerfiles use the cached Debian userspace, clear its database entrypoint and copy in the application runtimes. Build steps run without networking. Docker Desktop manages image layers and build cache. Source files, prepared dependencies and evidence stay under the project root.

The proof override selects the two local images without pulling, uses temporary database and Redis storage and exposes only 127.0.0.1 port 33206. The test checks the rendered login page and all six health states. It stops the worker, queues a call, verifies pending work, resumes the worker, checks one task, interrupts intelligence and restarts the API. The same authenticated session must still see exactly one matching task. This changes only synthetic proof data. Use the following command after verification to stop this temporary stack. Its in-memory data expires when stopped.

    docker compose -p clientsphere-proof -f docker-compose.yml -f compose.proof.yml stop

Use verify-stack.bat for persistent storage and restore tests. Run generate-evidence.bat after both verification scripts to rebuild all reports.
