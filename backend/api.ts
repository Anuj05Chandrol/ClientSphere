import { gzip } from "node:zlib";
import { promisify } from "node:util";
const compress = promisify(gzip);
import express from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { rows, db, stages, password, hash } from "./db";
export const app = express(),
  api = express.Router();
let count = 0;
app.get("/metrics", (_, res) =>
  res
    .type("text/plain")
    .send(
      "crm_requests_total " +
        count +
        "\ncrm_uptime_seconds " +
        process.uptime() +
        "\n",
    ),
);
app.use("/api/v1", api);
api.use(
  (req, res, next) => {
    count++;
    let id = randomUUID();
    res.set("X-Request-ID", id);
    res.on("finish", () =>
      console.log(
        JSON.stringify({ id, path: req.path, status: res.statusCode }),
      ),
    );
    next();
  },
  express.json({ limit: "1mb" }),
);
const fail = (status = 403): never => {
  throw { status };
};
const auth = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(10).max(128),
});
async function python(path: string, body: any) {
  let r = await fetch(
    (process.env.INTELLIGENCE || "http://127.0.0.1:8100/") + path,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    },
  ).catch(() => fail(503));
  if (!r.ok) fail(422);
  return r.json();
}
api.get("/health", async (_, res) => {
  await rows("select 1");
  await python("forecast", []);
  res.json({
    postgres: "ready",
    intelligence: "ready",
    uptime: process.uptime(),
    requests: count,
  });
});
const attempts = new Map<string, { start: number; count: number }>();
api.post(["/login", "/register"], async (req, res) => {
  const { email, password: pw } = auth.parse(req.body);
  const bucket = req.path === "/register" ? "registration" : email;
  const now = Date.now();
  for (const [k, v] of attempts) if (now - v.start > 60000) attempts.delete(k);
  const entry = attempts.get(bucket) || { start: now, count: 0 };
  attempts.set(bucket, entry);
  if (++entry.count > 10) fail(429);
  if (req.path === "/register")
    await db.transaction(async (t) => {
      let [org] = await rows(
        "insert into org(name) values($1) returning id",
        [email.split("@")[1]],
        t,
      );
      await t.query(
        "insert into member(tenant,email,password,role,team) values($1,$2,$3,'admin','East')",
        [org.id, email, password(pw)],
      );
    });
  const [u] = await rows("select * from member where email=$1", [email]);
  if (!u || password(pw, u.password.split(".")[0]) !== u.password) fail(401);
  attempts.delete(email);
  let token = randomUUID();
  await rows("insert into session values($1,$2,now()+interval '8 hours')", [
    hash(token),
    u.id,
  ]);
  res.json({ token });
});
api.use(async (req, res, next) => {
  let key = hash(req.get("Authorization")?.replace(/^Bearer /, "") || "");
  let [u] = await rows(
    "select id,email,role,tenant,team,(role='support' or exists(select 1 from policy p where p.tenant=member.tenant and p.role=member.role and hide_email)) as hidden from member join session on uid=id where token=$1 and expires>now()",
    [key],
  );
  if (!u) fail(401);
  if (req.path === "/logout") {
    await rows("delete from session where token=$1", [key]);
    return res.json(true);
  }
  if (req.path === "/refresh") {
    let token = randomUUID();
    if (
      !(
        await rows("update session set token=$1 where token=$2 returning uid", [
          hash(token),
          key,
        ])
      ).length
    )
      fail(401);
    return res.json({ token });
  }
  u.readOnly = (
    await rows(
      "select resource from permission where tenant=$1 and role=$2 and not can_write",
      [u.tenant, u.role],
    )
  ).map((r) => r.resource);
  res.set("Cache-Control", "private, no-store");
  res.locals.u = u;
  next();
});
const kinds =
  "Leads Contacts Companies Opportunities Activities Tasks Calls Emails Pipelines Rules Notifications Calendar".split(
    " ",
  );
import { configure, metadata, extend } from "./settings";
api.post("/settings", configure);
function scope(u: any) {
  const manager = ["admin", "manager"].includes(u.role);
  const allowed = manager
    ? kinds
    : u.role === "marketing"
      ? ["Leads", "Contacts", "Companies"]
      : u.role === "support"
        ? ["Contacts", "Companies", "Activities", "Tasks", "Calls", "Emails"]
        : kinds.filter((x) => !["Rules", "Pipelines"].includes(x));
  return {
    manager,
    allowed,
    where:
      "tenant=" +
      Number(u.tenant) +
      " and kind in (" +
      allowed.map((k) => "'" + k + "'").join(",") +
      ")" +
      (manager
        ? ""
        : " and (owner in(select uid from membership where tenant=" +
          Number(u.tenant) +
          " and team=(select team from member where id=" +
          Number(u.id) +
          ") or (tenant=" +
          Number(u.tenant) +
          " and team in(select team from team_access where uid=" +
          Number(u.id) +
          "))) or id in(select a from collaborator where uid=" +
          Number(u.id) +
          "))"),
  };
}
api.get("/workspace", async (req, res) => {
  let u = res.locals.u,
    { manager, allowed, where } = scope(u);
  let jobs = manager
    ? await rows(
        "select * from job where tenant=$1 order by id desc limit 100",
        [u.tenant],
      )
    : [];
  let consent = !!(
    await rows("select enabled from consent where uid=$1", [u.id])
  )[0]?.enabled;
  let items = await rows(
    "select * from item where " + where + " order by id desc",
  );
  if (u.hidden)
    items.forEach((i) => {
      i.email = null;
      i.phone = null;
      i.note = "";
    });
  else await log(db, u, "Read workspace including sensitive fields");
  let members = await rows(
    "select id,email,role,team from member where tenant=$1",
    [u.tenant],
  );
  if (u.hidden)
    members.forEach((m) => {
      if (m.id !== u.id) m.email = "Member #" + m.id;
    });
  let links = await rows(
    "select * from link where a in(select id from item where " +
      where +
      ") and b in(select id from item where " +
      where +
      ")",
  );
  let shares = await rows(
    "select * from collaborator where a in(select id from item where " +
      where +
      ")",
  );
  let audit = manager
    ? await rows(
        "select * from audit where tenant=$1 order by id desc limit 100",
        [u.tenant],
      )
    : [];
  let forecast = await python(
    "forecast",
    items
      .filter((i: any) => i.kind === "Opportunities")
      .map((i: any) => ({
        amount: i.amount,
        stage: i.stage,
        days: Math.max(
          1,
          ((i.closed ? Date.parse(i.closed) : Date.now()) -
            Date.parse(i.created)) /
            86400000,
        ),
      })),
  );
  const extra = await metadata(u, manager && !u.hidden, where);
  const workspace = {
    ...extra,
    executions: manager
      ? await rows(
          "select * from execution where tenant=$1 order by created desc limit 100",
          [u.tenant],
        )
      : [],
    priority: await python(
      "priority",
      items
        .filter((i) => i.kind === "Leads")
        .map((i) => ({
          id: i.id,
          email: !!i.email,
          phone: !!i.phone,
          points: extra.points,
        })),
    ),
    jobs,
    disabledChannels: (
      await rows(
        "select kind from integration_consent where uid=$1 and not enabled",
        [u.id],
      )
    ).map((x) => x.kind),
    configured: !!process.env.WEBHOOK_KEY,
    consent,
    u,
    items,
    members,
    links,
    shares,
    audit,
    forecast,
    allowed,
    manager,
  };
  res.vary("Accept-Encoding");
  if (req.acceptsEncodings("gzip", "identity") === "gzip") {
    const raw = Buffer.from(JSON.stringify(workspace));
    res
      .type("json")
      .set("Content-Encoding", "gzip")
      .send(await compress(raw, { level: 4 }));
    return;
  }
  res.json(workspace);
});
api.get("/items/:kind", async (req, res) => {
  let { where } = scope(res.locals.u);
  if (!res.locals.u.hidden)
    await log(db, res.locals.u, "List sensitive fields");
  let { page, q, sort } = z
    .object({
      page: z.coerce.number().int().positive().default(1),
      q: z.string().default(""),
      sort: z.enum(["name", "id", "amount"]).default("id"),
    })
    .parse(req.query);
  res.json(
    await rows(
      "select " +
        (res.locals.u.hidden ? "id,name,stage,kind" : "*") +
        " from item where " +
        where +
        " and kind=$1 and name ilike $2 order by " +
        sort +
        " limit 25 offset $3",
      [req.params.kind, "%" + q + "%", 25 * (page - 1)],
    ),
  );
});
function validateRule(d) {
  if (d.kind !== "Rules") return;
  let [action, delay, ...rest] = d.note.split(":");
  if (
    rest.length ||
    !["", "Tasks", "Emails", "Calendar", "Notifications", "Assign"].includes(
      action,
    ) ||
    (delay !== undefined && !/^\d{1,5}$/.test(delay)) ||
    (action === "Assign" && (delay || !d.stage.startsWith("Leads"))) ||
    !kinds.includes(d.stage.replace(/ changed$/, ""))
  )
    fail(422);
}
const record = z.object({
  kind: z.enum(kinds),
  name: z.string().trim().min(1).max(120),
  email: z.union([z.email().toLowerCase(), z.literal("")]).nullish(),
  stage: z.string().max(50).default("Open"),
  amount: z.coerce.number().min(0).default(0),
  note: z.string().max(2000).default(""),
  version: z.number().optional(),
  owner: z.number().optional(),
});
async function log(t: any, u: any, event: string) {
  await t.query("insert into audit(tenant,uid,event) values($1,$2,$3)", [
    u.tenant,
    u.id,
    event,
  ]);
}
async function create(t: any, u: any, input: any) {
  let d = record.parse(input),
    { allowed, manager } = scope(u);
  if (
    u.readOnly.includes(d.kind) ||
    !allowed.includes(d.kind) ||
    (u.hidden && d.email)
  )
    fail();
  validateRule(d);
  if (d.kind === "Opportunities" && !stages.includes(d.stage)) fail(422);
  let [row] = await rows(
    "insert into item(tenant,owner,kind,name,email,stage,amount,note) values($1,$2,$3,$4,$5,$6,$7,$8) returning *",
    [
      u.tenant,
      (manager && d.owner) || u.id,
      d.kind,
      d.name,
      d.email || null,
      d.stage,
      d.amount,
      d.note,
    ],
    t,
  );
  await extend(t, u, row.id, d.kind, input, scope(u).where);
  await log(t, u, "Created " + d.kind + " #" + row.id);
  await trigger(t, u, row, d.kind);
  if (input.pipeline !== undefined) row.pipeline = input.pipeline;
  if (u.hidden) {
    row.email = null;
    row.phone = null;
    row.note = "";
  }
  return row;
}
async function trigger(t, u, row, event) {
  for (let rule of await rows(
    "select * from item where tenant=$1 and kind='Rules' and stage=$2 and amount<=$3",
    [u.tenant, event, row.amount],
    t,
  )) {
    let [action, delay] = rule.note.split(":");
    action = action || "Tasks";
    if (
      !(
        await rows(
          "insert into execution(tenant,source,rule,version,action) values($1,$2,$3,$4,$5) on conflict do nothing returning source",
          [u.tenant, row.id, rule.id, row.version, action],
          t,
        )
      ).length
    )
      continue;
    if (action === "Assign" && row.kind === "Leads") {
      await t.query("update item set owner=$1 where id=$2", [
        rule.owner,
        row.id,
      ]);
      row.owner = rule.owner;
      await log(t, u, "Assigned #" + row.id + " to " + rule.owner);
      continue;
    }
    if (
      delay ||
      !["Tasks", "Emails", "Notifications", "Calendar"].includes(action)
    ) {
      await t.query(
        "insert into job(tenant,source,rule,owner,action,title,due,source_version) values($1,$2,$3,$4,$5,$6,now()+$7::int*interval '1 minute',$8) on conflict(source,rule,source_version) do nothing",
        [
          u.tenant,
          row.id,
          rule.id,
          row.owner,
          action,
          rule.name,
          Number(delay) || 0,
          row.version,
        ],
      );
      continue;
    }
    await t.query(
      "insert into item(tenant,owner,kind,name,stage,note) values($1,$2,$3,$4,'Pending',$5)",
      [u.tenant, row.owner, action, rule.name, "Source #" + row.id],
    );
    await log(
      t,
      u,
      "Rule #" + rule.id + " created " + action + " for #" + row.id,
    );
  }
}
import { createHmac, timingSafeEqual } from "node:crypto";
api.post("/consent", async (req, res) => {
  const u = res.locals.u;
  if (u.role !== "admin") fail();
  if (req.body.kind) {
    let channel = z
      .enum(["Calls", "Calendar", "Emails", "Leads"])
      .parse(req.body.kind);
    await rows(
      "insert into integration_consent values($1,$2,$3) on conflict(uid,kind) do update set enabled=excluded.enabled",
      [u.id, channel, z.boolean().parse(req.body.enabled)],
    );
    await log(db, u, "Consent " + channel + " " + req.body.enabled);
    return res.json(true);
  }
  await rows(
    "insert into consent values($1,$2) on conflict(uid) do update set enabled=excluded.enabled",
    [u.id, z.boolean().parse(req.body.enabled)],
  );
  res.json(true);
});
import { deliver, sandboxEvent } from "./sandbox";
api.post("/simulate", async (req, res) => {
  const u = res.locals.u;
  if (u.role !== "admin" || !process.env.WEBHOOK_KEY) fail();
  const event = sandboxEvent.parse(req.body);
  const result = await deliver(
    "http://127.0.0.1:" + req.socket.localPort,
    req.get("Authorization"),
    process.env.WEBHOOK_KEY,
    event,
  );
  await log(db, u, "Sandbox " + event.kind + " attempts " + result.attempt);
  res.json(result);
});
api.post("/events", async (req, res) => {
  let u = res.locals.u,
    key = process.env.WEBHOOK_KEY;
  if (
    !key ||
    u.role !== "admin" ||
    !(await rows("select uid from consent where uid=$1 and enabled", [u.id]))
      .length
  )
    fail();
  let sig = Buffer.from(req.get("X-Signature") || "", "hex");
  if (
    sig.length !== 32 ||
    !timingSafeEqual(
      sig,
      createHmac("sha256", key).update(JSON.stringify(req.body)).digest(),
    )
  )
    fail();
  let { event, kind } = z
    .object({
      event: z.string().min(1).max(120),
      kind: z.enum(["Calls", "Leads", "Emails", "Calendar"]),
    })
    .parse(req.body);
  if (
    (
      await rows(
        "select kind from integration_consent where uid=$1 and kind=$2 and not enabled",
        [u.id, kind],
      )
    ).length
  )
    fail();
  res.json(
    await db.transaction(async (t) => {
      if (
        !(
          await rows(
            "insert into receipt(tenant,event,fingerprint) values($1,$2,$3) on conflict do nothing returning event",
            [u.tenant, event, hash(JSON.stringify(req.body))],
            t,
          )
        ).length
      ) {
        const [seen] = await rows(
          "select fingerprint from receipt where tenant=$1 and event=$2",
          [u.tenant, event],
          t,
        );
        if (seen.fingerprint !== hash(JSON.stringify(req.body))) fail(409);
        return { duplicate: true };
      }
      return create(t, u, { ...req.body, owner: u.id, kind });
    }),
  );
});
api.post("/retry", async (req, res) => {
  let u = res.locals.u;
  if (
    !scope(u).manager ||
    u.readOnly.includes("Rules") ||
    u.readOnly.includes(req.body.action)
  )
    fail();
  if (
    !(
      await rows(
        "update job set status='Pending',attempts=0,due=now(),action=$3 where tenant=$1 and id=$2 and status='Failed' returning id",
        [
          u.tenant,
          req.body.id,
          z
            .enum(["Tasks", "Notifications", "Emails", "Calendar"])
            .parse(req.body.action),
        ],
      )
    ).length
  )
    fail(409);
  res.json(true);
});
api.post("/items", async (req, res) =>
  res.json(
    await db.transaction(async (t) => {
      let key = req.get("Idempotency-Key"),
        u = res.locals.u;
      if (!key) return create(t, u, req.body);
      z.string().max(128).parse(key);
      let digest = hash(JSON.stringify(req.body));
      await t.query("select id from member where id=$1 for update", [u.id]);
      let [existing] = await rows(
        "select * from replay where uid=$1 and key=$2",
        [u.id, key],
        t,
      );
      if (existing) {
        if (existing.payload !== digest) fail(409);
        let [row] = await rows(
          "select * from item where " + scope(u).where + " and id=$1",
          [existing.id],
          t,
        );
        if (!row) fail();
        if (u.hidden) {
          row.email = null;
          row.phone = null;
          row.note = "";
        }
        return row;
      }
      if (
        (
          await rows(
            "select key from retired_key where uid=$1 and operation='create' and key=$2",
            [u.id, key],
            t,
          )
        ).length
      )
        fail(409);
      let result = await create(t, u, req.body);
      await t.query("insert into replay values($1,$2,$3,$4)", [
        u.id,
        key,
        digest,
        result.id,
      ]);
      return result;
    }),
  ),
);
api.route("/items/:id").put(change).delete(change);
async function change(req: express.Request, res: express.Response) {
  let u = res.locals.u,
    { where, manager } = scope(u),
    id = Number(req.params.id);
  await db.transaction(async (t) => {
    let [old] = await rows(
      "select * from item where " + where + " and id=$1 for update",
      [id],
      t,
    );
    if (!old) fail(404);
    if (u.readOnly.includes(old.kind)) fail();
    if (
      !manager &&
      old.owner !== u.id &&
      !(
        await rows(
          "select 1 from team_access a join membership m on a.tenant=m.tenant and a.team=m.team where a.uid=$1 and m.uid=$2 and a.access='editor'",
          [u.id, old.owner],
          t,
        )
      ).length &&
      !(
        await rows(
          "select a from collaborator where uid=$1 and a=$2",
          [u.id, id],
          t,
        )
      ).length
    )
      fail();
    if (req.body?.version !== old.version) fail(409);
    if (req.method === "DELETE" && !manager && old.owner !== u.id) fail();
    if (req.method === "DELETE")
      await t.query("delete from item where id=$1", [id]);
    else {
      let d = record.parse(req.body);
      validateRule(d);
      if (
        d.kind !== old.kind ||
        (d.kind === "Opportunities" && !stages.includes(d.stage))
      )
        fail(422);
      await t.query(
        "update item set name=$1,email=$2,stage=$3,amount=$4,note=$5,owner=$6,version=version+1 where id=$7",
        [
          d.name,
          u.hidden ? old.email : d.email || null,
          d.stage,
          d.amount,
          u.hidden ? old.note : d.note,
          (manager && d.owner) || old.owner,
          id,
        ],
      );
    }
    if (req.method === "PUT") {
      await extend(t, u, id, old.kind, req.body, where);
      if (old.stage !== req.body.stage && old.kind !== "Rules") {
        const [updated] = await rows("select * from item where id=$1", [id], t);
        await trigger(t, u, updated, old.kind + " changed");
      }
    }
    await log(t, u, req.method + " " + old.kind + " #" + id);
  });
  res.json(true);
}
api.post("/relationships", async (req, res) => {
  let u = res.locals.u,
    { manager } = scope(u);
  if (!manager) fail();
  let { a, b, share, remove } = z
    .object({
      a: z.number(),
      b: z.number(),
      share: z.boolean(),
      remove: z.boolean(),
    })
    .parse(req.body);
  await db.transaction(async (t) => {
    if (
      (share ? ["Opportunities"] : ["Contacts", "Companies"]).some((k) =>
        u.readOnly.includes(k),
      )
    )
      fail();
    for (const [id, k] of share
      ? [[a, "Opportunities"]]
      : [
          [a, "Contacts"],
          [b, "Companies"],
        ])
      if (
        !(
          await rows(
            "select id from item where id=$1 and kind=$2 and tenant=$3",
            [id, k, u.tenant],
            t,
          )
        ).length
      )
        fail(422);
    let table = share ? "collaborator" : "link";
    await t.query(
      remove
        ? "delete from " +
            table +
            " where tenant=$1 and a=$2 and " +
            (share ? "uid" : "b") +
            "=$3"
        : "insert into " + table + " values($1,$2,$3)",
      [u.tenant, a, b],
    );
    await log(t, u, (remove ? "Unlinked " : "Linked ") + a + " / " + b);
  });
  res.json(true);
});
import { batches, replayBatch } from "./imports";
api.get("/imports", batches);
api.route("/imports/:id").get(batches).patch(batches).delete(batches);
api.post(["/preview", "/import"], async (req, res) => {
  let u = res.locals.u;
  if (!scope(u).manager || u.hidden) fail();
  let report = await python("preview", {
    ...req.body,
    phone_points:
      req.body.phone_points ??
      (await rows("select points from scoring where tenant=$1", [u.tenant]))[0]
        ?.points ??
      25,
    phones: (
      await rows(
        "select phone from item where tenant=$1 and kind='Leads' and phone is not null",
        [u.tenant],
      )
    ).map((i) => i.phone),
    existing: (
      await rows(
        "select email from item where tenant=$1 and kind='Leads' and email is not null",
        [u.tenant],
      )
    ).map((r: any) => r.email),
  });
  if (req.path === "/import") {
    if (u.readOnly.includes("Leads")) fail();
    await db.transaction(async (t) => {
      const key = req.get("Idempotency-Key") || null,
        digest = hash(JSON.stringify(req.body));
      const existing = await replayBatch(t, u, key, digest);
      if (existing) {
        report = existing;
        return;
      }
      const [batch] = await rows(
        "insert into import_job(tenant,uid,request_key,fingerprint) values($1,$2,$3,$4) returning id",
        [u.tenant, u.id, key, digest],
        t,
      );
      for (let r of report) {
        await t.query(
          "insert into import_record(batch,details) values($1,$2)",
          [batch.id, JSON.stringify(r)],
        );
        if (r.state === "Ready") {
          let lead = await create(t, u, {
            ...r,
            kind: "Leads",
            note: "Score " + r.score,
          });
          if (r.phone.length >= 7)
            await t.query("update item set phone=$1 where id=$2", [
              r.phone,
              lead.id,
            ]);
        }
      }
      await log(t, u, "Import #" + batch.id + " rows " + report.length);
    });
  }
  res.json(report);
});
api.use((err: any, req: any, res: any, next: any) => {
  let status =
    err.status ||
    (["23505", "23503", "23514"].includes(err.code)
      ? 409
      : err instanceof z.ZodError
        ? 422
        : 500);
  res.status(status).json({
    error:
      (
        {
          401: "Sign in again",
          403: "Access denied",
          404: "Record unavailable",
          409: "Duplicate, invalid relationship or stale version",
          429: "Too many attempts. Retry in one minute",
          422: "Check input fields",
          503: "Intelligence unavailable",
        } as any
      )[status] || "Request failed",
    requestId: res.get("X-Request-ID"),
  });
});
