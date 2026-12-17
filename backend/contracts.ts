import { z } from "zod";
export const name = z.string().trim().min(1).max(60);
const role = z.enum(["manager", "sales", "support", "marketing"]);
export const command = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("member"),
    id: z.number().int(),
    role,
    team: name,
  }),
  z.object({
    action: z.literal("invite"),
    email: z.email().toLowerCase(),
    password: z.string().min(10).max(128),
    role,
    team: name,
  }),
  z.object({
    action: z.literal("access"),
    id: z.number().int(),
    team: name,
    access: z.enum(["reader", "editor", "remove"]),
  }),
  z.object({
    action: z.literal("permission"),
    role,
    resource: name,
    write: z.boolean(),
  }),
  z.object({ action: z.literal("policy"), role, hide: z.boolean() }),
  z.object({ action: z.literal("organization"), name }),
  z.object({
    action: z.literal("score"),
    points: z.number().int().min(0).max(50),
  }),
  z.object({
    action: z.literal("merge"),
    id: z.number().int(),
    lead: z.number().int(),
    version: z.number().int(),
    fields: z
      .array(z.enum(["name", "phone", "email"]))
      .min(1)
      .max(3),
  }),
  z.object({ action: z.literal("resolve"), id: z.number().int() }),
]);
const id = z.number().int().min(1);
const version = z.object({ version: id });
const common = {
  name: z.string().min(1).max(120),
  email: z.union([z.email(), z.literal("")]).nullish(),
  owner: id.optional(),
  amount: z
    .union([z.number().nonnegative(), z.string().regex(/^\d+$|^\d+\.\d+$/)])
    .optional(),
  note: z.string().max(2000).optional(),
  stage: z.string().max(50).optional(),
  custom: z.object({ label: name, value: z.string().max(500) }).optional(),
};
const entity = z.discriminatedUnion("kind", [
  z.object({
    ...common,
    kind: z.literal("Opportunities"),
    pipeline: id.nullish(),
    stage: z.enum([
      "Discovery",
      "Qualified",
      "Proposal",
      "Negotiation",
      "Won",
      "Lost",
    ]),
  }),
  z.object({
    ...common,
    kind: z.literal("Rules"),
    stage: z.string().describe("Record kind, optionally followed by changed"),
    note: z
      .union([
        z.enum(["", "Assign", "Tasks", "Emails", "Calendar", "Notifications"]),
        z.string().regex(/^(Tasks|Emails|Calendar|Notifications):[0-9]{1,5}$/),
      ])
      .optional(),
  }),
  z.object({
    ...common,
    kind: z.enum(["Calls", "Emails", "Activities", "Tasks", "Calendar"]),
    parent: id.nullish(),
  }),
  z.object({
    ...common,
    kind: z.enum([
      "Companies",
      "Contacts",
      "Leads",
      "Pipelines",
      "Notifications",
    ]),
  }),
]);
const csv = z.object({
  content: z.string().max(500000),
  name: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  phone_points: z.union([z.number().min(0).max(50), z.string()]).optional(),
});
const login = z.object({
  email: z.email(),
  password: z.string().min(10).max(128),
});
const event = z.object({
  event: z.string().min(1).max(120),
  kind: z.enum(["Leads", "Emails", "Calendar", "Calls"]),
  name: z.string().min(1).max(100),
});
const models = {
  settings: command,
  login,
  register: login,
  import: csv,
  preview: csv,
  items: entity,
  "items/{id}": z.intersection(entity, version),
  "imports/{id}": version.extend({ title: z.string().min(1).max(80) }),
  relationships: z.object({
    a: id,
    b: id,
    share: z.boolean(),
    remove: z.boolean(),
  }),
  consent: z.object({
    enabled: z.boolean(),
    kind: z.enum(["Calls", "Emails", "Calendar", "Leads"]).optional(),
  }),
  simulate: event,
  events: event.extend({
    email: z.email().optional(),
    note: z.string().optional(),
  }),
  retry: z.object({
    id,
    action: z.enum(["Tasks", "Notifications", "Emails", "Calendar"]),
  }),
};
export function contract(path, verb) {
  const def = verb === "delete" ? version : models[path];
  const schema = z.toJSONSchema(def, {
    target: "openapi-3.0",
    io: "input",
    unrepresentable: "any",
  });
  delete schema.$schema;
  return schema;
}
