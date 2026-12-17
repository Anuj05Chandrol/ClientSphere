import { responseModel, errorResponse } from "./responses";
import { contract } from "./contracts";
import swagger from "swagger-ui-express";
import { writeFileSync } from "node:fs";
const paths = {},
  item = [];
const example = {
  kind: "Leads",
  name: "June Roy",
  email: "june@example.test",
  stage: "Open",
  version: 1,
};
for (let [verb, path, summary, body] of [
  [
    "post",
    "settings",
    "Admin updates organization, member, policy, scoring or duplicate review",
    { action: "score", points: 25 },
  ],
  [
    "post",
    "simulate",
    "Admin sends sandbox callback after consent",
    { event: "sandbox-1", kind: "Calls", name: "Demo call" },
  ],
  ["get", "imports", "Manager lists import batches, 25 per page"],
  ["get", "imports/{id}", "Read batch metadata and all row decisions"],
  [
    "patch",
    "imports/{id}",
    "Rename a batch at its current version",
    { title: "Reviewed leads", version: 1 },
  ],
  [
    "delete",
    "imports/{id}",
    "Admin deletes history, preserving imported leads",
    { version: 2 },
  ],
  ["get", "health", "Check PostgreSQL and Python"],
  [
    "post",
    "login",
    "Issue session",
    { email: "admin@atlas1.test", password: "LocalSphere!26" },
  ],
  [
    "post",
    "register",
    "Create organization",
    { email: "user@new.test", password: "SampleOnly123" },
  ],
  ["post", "refresh", "Rotate token"],
  ["post", "logout", "Revoke token"],
  ["get", "workspace", "Visible items, team, links, audit and forecast"],
  ["get", "items/{kind}", "Visible records by kind, 25 per page"],
  ["post", "items", "Create record and trigger rules", example],
  [
    "put",
    "items/{id}",
    "Replace owned or shared record with matching version",
    example,
  ],
  ["delete", "items/{id}", "Remove record", { version: 1 }],
  [
    "post",
    "relationships",
    "Manager links contact to company or shares deal",
    { a: 27, b: 4, share: false, remove: false },
  ],
  [
    "post",
    "preview",
    "Manager validates CSV",
    { content: "name,email\nA,a@example.test" },
  ],
  [
    "post",
    "import",
    "Manager imports ready rows",
    { content: "name,email\nA,a@example.test" },
  ],
  ["post", "retry", "Manager recovers failed job", { id: 1, action: "Tasks" }],
  ["post", "consent", "Admin sandbox consent", { enabled: true }],
  [
    "post",
    "events",
    "Admin signed sandbox delivery",
    { event: "call-01", kind: "Calls", name: "Inbound call" },
  ],
] as any[]) {
  const parameters = path.includes("{kind}")
    ? [
        {
          name: "kind",
          in: "path",
          required: true,
          schema: { type: "string", example: "Leads" },
        },
        ...["page", "q", "sort"].map((name) => ({
          name,
          in: "query",
          schema: { type: name === "page" ? "integer" : "string" },
        })),
      ]
    : path.includes("{id}")
      ? [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ]
      : path === "events"
        ? [
            {
              name: "X-Signature",
              in: "header",
              required: true,
              schema: { type: "string" },
            },
          ]
        : [];
  const result = responseModel(path, verb);
  const json = (schema) => ({ "application/json": { schema } });
  if (path === "items")
    parameters.push({
      name: "Idempotency-Key",
      in: "header",
      required: false,
      schema: { type: "string" },
    } as any);
  paths["/" + path] ??= {};
  paths["/" + path][verb] = {
    summary,
    parameters,
    security: ["login", "register", "health"].includes(path)
      ? []
      : [{ session: [] }],
    requestBody: body
      ? {
          content: {
            "application/json": { schema: contract(path, verb), example: body },
          },
        }
      : undefined,
    responses: {
      200: { description: "JSON result", content: json(result) },
      default: {
        description: "Rejected request",
        content: json(errorResponse),
      },
      401: { description: "Invalid session" },
      403: { description: "Forbidden" },
      409: { description: "Duplicate or version conflict" },
      422: { description: "Invalid input" },
    },
  };
  const op = paths["/" + path][verb];
  if (body) op.requestBody.required = true;
  op.description =
    {
      settings:
        "CRM administrator. Team and field policies are applied on the next request.",
      relationships:
        "Administrator or manager with write access to the affected record types.",
      simulate:
        "Administrator with channel and global consent and a local signing key.",
      events:
        "Administrator with consent. Sign the compact parsed JSON with HMAC-SHA256 using WEBHOOK_KEY, sent as lowercase hexadecimal.",
      imports: "Manager or administrator with sensitive-field access.",
      "imports/{id}":
        verb === "delete"
          ? "Administrator. Deletes history only."
          : "Manager or administrator. Changes require the latest version.",
      import:
        "Manager or administrator with lead write access and visible contact fields.",
      preview: "Manager or administrator with visible contact fields.",
      retry: "Manager or administrator with rule and target write permission.",
      consent: "Administrator. Omit kind to change global consent.",
    }[path] ||
    (!op.security.length
      ? "Public."
      : "Authenticated. Visibility and updates are restricted by organization, role, resource permissions, ownership and team grants.");
  op.responses[200].headers = {
    "X-Request-ID": { schema: { type: "string", format: "uuid" } },
  };
  if (path === "imports")
    op.parameters.push({
      name: "page",
      in: "query",
      schema: { type: "integer", minimum: 1 },
    });
  if (path === "import")
    op.parameters.push({
      name: "Idempotency-Key",
      in: "header",
      schema: { type: "string" },
    });
  for (const code of [401, 403, 404, 409, 422, 429, 503])
    paths["/" + path][verb].responses[code] = {
      description: {
        401: "Expired session",
        403: "Forbidden",
        404: "Missing record",
        429: "Rate limited",
        409: "Conflict",
        422: "Invalid input",
        503: "Dependency unavailable",
      }[code],
      content: json(errorResponse),
    };
  item.push({
    name: summary,
    request: {
      method: verb.toUpperCase(),
      url:
        "{{base}}/" +
        path
          .replace(
            "{id}",
            path.startsWith("imports") ? "{{batchId}}" : "{{itemId}}",
          )
          .replace("{kind}", "Contacts"),
      header: [
        { key: "Authorization", value: "Bearer {{token}}" },
        { key: "Content-Type", value: "application/json" },
      ],
      body: body ? { mode: "raw", raw: JSON.stringify(body) } : undefined,
    },
  });
}
export const spec = {
  openapi: "3.0.3",
  info: { title: "ClientSphere", version: "1.0" },
  servers: [{ url: "/api/v1" }],
  components: {
    securitySchemes: { session: { type: "http", scheme: "bearer" } },
  },
  paths,
};
export function documentation(app) {
  app.use(
    "/docs",
    swagger.serve,
    swagger.setup(spec, { swaggerOptions: { validatorUrl: null } }),
  );
}
if (process.argv.includes("--export")) {
  writeFileSync("evidence/openapi.json", JSON.stringify(spec, null, 2));
  writeFileSync(
    "evidence/postman.json",
    JSON.stringify(
      {
        info: {
          name: "ClientSphere",
          schema:
            "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
        },
        variable: [
          { key: "base", value: "http://127.0.0.1:4100/api/v1" },
          { key: "token", value: "" },
          { key: "itemId", value: "" },
          { key: "batchId", value: "" },
        ],
        item,
      },
      null,
      2,
    ),
  );
}
