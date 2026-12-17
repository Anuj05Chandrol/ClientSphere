const str = { type: "string" },
  num = { type: "number" },
  int = { type: "integer" },
  bool = { type: "boolean" },
  time = { type: "string", format: "date-time" };
const optional = (field: object) => ({ ...field, nullable: true });
const list = (items: object) => ({ type: "array", items });
const obj = (properties: Record<string, object>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const reduced = { id: int, kind: str, name: str, stage: str };
const row = obj({
  ...reduced,
  tenant: int,
  owner: int,
  email: optional(str),
  phone: optional(str),
  amount: str,
  note: str,
  version: int,
  created: time,
  deal_stage: optional(str),
  closed: optional(time),
  pipeline: optional(int),
});
const person = { id: int, email: str, role: str, team: str };
const batch = { id: int, uid: int, title: str, version: int, created: time };
const score = { score: int, factors: obj({ email: int, phone: int }) };
const decision = obj({
  ...score,
  name: str,
  email: str,
  phone: str,
  state: { type: "string", enum: ["Ready", "Invalid", "Duplicate"] },
});
const record = { id: int, batch: int, resolved: bool, details: decision };
const stages = list(
  obj({ name: str, probability: num, amount: num, count: int }),
);
const workspace = obj({
  u: obj({ ...person, tenant: int, hidden: bool, readOnly: list(str) }),
  members: list(obj(person)),
  manager: bool,
  org: str,
  items: list(row),
  allowed: list(str),
  points: int,
  configured: bool,
  consent: bool,
  disabledChannels: list(str),
  grants: list(obj({ tenant: int, uid: int, team: str, access: str })),
  permissions: list(
    obj({ tenant: int, role: str, resource: str, can_write: bool }),
  ),
  policies: list(obj({ tenant: int, role: str, hide_email: bool })),
  audit: list(
    obj({ id: int, tenant: int, uid: int, event: str, created: time }),
  ),
  attributes: list(obj({ tenant: int, id: int, label: str, value: str })),
  activity: list(obj({ tenant: int, activity: int, parent: int })),
  links: list(obj({ tenant: int, a: int, b: int })),
  shares: list(obj({ tenant: int, a: int, uid: int })),
  batches: list(obj({ id: int, title: str, version: int, total: int })),
  history: list(obj({ ...record, created: time, uid: int })),
  priority: list(obj({ id: int, ...score })),
  forecast: obj({
    projection: num,
    conversion: num,
    dailyRevenue: num,
    stages,
  }),
  executions: list(
    obj({
      tenant: int,
      source: int,
      rule: int,
      version: int,
      action: str,
      created: time,
    }),
  ),
  jobs: list(
    obj({
      id: int,
      tenant: int,
      source: int,
      rule: int,
      owner: int,
      action: str,
      title: str,
      due: time,
      attempts: int,
      status: str,
      source_version: int,
    }),
  ),
});
const event = { oneOf: [row, obj({ duplicate: bool })] };
export function responseModel(path: string, method: string) {
  if (["login", "register", "refresh"].includes(path))
    return obj({ token: { type: "string", format: "uuid" } });
  if (path === "items") return row;
  if (path === "items/{kind}") return list({ oneOf: [row, obj(reduced)] });
  if (path === "health")
    return obj({
      requests: int,
      postgres: str,
      intelligence: str,
      uptime: num,
    });
  if (path === "events") return event;
  if (path === "simulate") return obj({ attempt: int, result: event });
  if (path === "workspace") return workspace;
  if (path === "imports") return list(obj({ ...batch, total: int }));
  if (path === "imports/{id}" && method === "get")
    return obj({ ...batch, records: list(obj(record)) });
  if (path === "preview" || path === "import") return list(decision);
  return bool;
}
export const errorResponse = obj({ error: str, requestId: str });
