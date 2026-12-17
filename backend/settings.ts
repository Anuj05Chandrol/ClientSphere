import { db, rows, password } from "./db";
import { z } from "zod";
import { command, name } from "./contracts";
export async function configure(req, res) {
  const u = res.locals.u;
  if (u.role !== "admin") throw { status: 403 };
  let c = command.parse(req.body),
    org = u.tenant;
  await db.transaction(async (t) => {
    switch (c.action) {
      case "access":
        if (
          !(
            await rows(
              "select id from member where tenant=$1 and id=$2 and role not in ('admin','manager')",
              [org, c.id],
              t,
            )
          ).length
        )
          throw { status: 404 };
        if (c.access === "remove")
          await t.query(
            "delete from team_access where tenant=$1 and uid=$2 and team=$3",
            [org, c.id, c.team],
          );
        else
          await t.query(
            "insert into team_access values($1,$2,$3,$4) on conflict(uid,team) do update set access=excluded.access",
            [org, c.id, c.team, c.access],
          );
        break;
      case "permission":
        await t.query(
          "insert into permission values($1,$2,$3,$4) on conflict(tenant,role,resource) do update set can_write=excluded.can_write",
          [org, c.role, c.resource, c.write],
        );
        break;
      case "member":
        if (
          !(
            await rows(
              "update member set team=$1,role=$2 where id=$3 and tenant=$4 and role<>'admin' returning id",
              [c.team, c.role, c.id, org],
              t,
            )
          ).length
        )
          throw { status: 404 };
        await t.query("delete from team_access where uid=$1", [c.id]);
        await t.query("delete from session where uid=$1", [c.id]);
        break;
      case "invite":
        await t.query(
          "insert into member(tenant,email,password,role,team) values($1,$2,$3,$4,$5)",
          [org, c.email, password(c.password), c.role, c.team],
        );
        break;
      case "organization":
        await t.query("update org set name=$1 where id=$2", [c.name, org]);
        break;
      case "policy":
        await t.query(
          "insert into policy values($1,$2,$3) on conflict(tenant,role) do update set hide_email=excluded.hide_email",
          [org, c.role, c.hide],
        );
        break;
      case "score":
        await t.query(
          "insert into scoring values($1,$2) on conflict(tenant) do update set points=excluded.points",
          [org, c.points],
        );
        break;
      case "merge": {
        const [candidate] = await rows(
          "select r.details from import_record r join import_job j on j.id=r.batch where j.tenant=$1 and r.id=$2 and not r.resolved and r.details->>'state'='Duplicate' for update of r",
          [org, c.id],
          t,
        );
        if (!candidate) throw { status: 404 };
        const { email, phone, name } = candidate.details;
        const matches = await rows(
          "select * from item where tenant=$1 and kind='Leads' and (email=$2 or phone=$3) for update",
          [org, email, phone.length >= 7 ? phone : null],
          t,
        );
        if (
          matches.length !== 1 ||
          matches[0].id !== c.lead ||
          matches[0].version !== c.version
        )
          throw { status: 409 };
        const row = matches[0];
        await t.query(
          "update item set name=$1,email=$2,phone=$3,version=version+1 where id=$4",
          [
            c.fields.includes("name")
              ? z.string().min(1).max(120).parse(name)
              : row.name,
            c.fields.includes("email") ? z.email().parse(email) : row.email,
            c.fields.includes("phone")
              ? z.string().min(7).parse(phone)
              : row.phone,
            row.id,
          ],
        );
        await t.query("update import_record set resolved=true where id=$1", [
          c.id,
        ]);
        await t.query("insert into audit(tenant,uid,event) values($1,$2,$3)", [
          org,
          u.id,
          "Merged " + c.fields.join(", ") + " into lead #" + row.id,
        ]);
        break;
      }
      case "resolve":
        if (
          !(
            await rows(
              "update import_record set resolved=true where id=$1 and details->>'state'='Duplicate' and batch in(select id from import_job where tenant=$2) returning id",
              [c.id, org],
              t,
            )
          ).length
        )
          throw { status: 404 };
    }
    await t.query("insert into audit(tenant,uid,event) values($1,$2,$3)", [
      org,
      u.id,
      "Settings " + c.action + ("id" in c ? " #" + c.id : ""),
    ]);
  });
  res.json(true);
}
export async function metadata(u, manager, where) {
  let key = [u.tenant];
  return {
    grants:
      u.role === "admin"
        ? await rows("select * from team_access where tenant=$1", key)
        : [],
    permissions:
      u.role === "admin"
        ? await rows("select * from permission where tenant=$1", key)
        : [],
    org: (await rows("select name from org where id=$1", key))[0].name,
    points:
      (await rows("select points from scoring where tenant=$1", key))[0]
        ?.points ?? 25,
    policies: manager
      ? await rows("select * from policy where tenant=$1", key)
      : [],
    attributes: u.hidden
      ? []
      : await rows(
          "select * from attribute where id in(select id from item where " +
            where +
            ")",
        ),
    activity: await rows(
      "select * from activity_link where activity in(select id from item where " +
        where +
        ") and parent in(select id from item where " +
        where +
        ")",
    ),
    batches: manager
      ? await rows(
          "select j.id,j.title,j.version,count(r.id)::int as total from import_job j left join import_record r on r.batch=j.id where j.tenant=$1 group by j.id order by j.id desc limit 25",
          key,
        )
      : [],
    history: manager
      ? await rows(
          "select r.*,j.created,j.uid from import_record r join import_job j on j.id=r.batch where j.tenant=$1 order by r.id desc limit 500",
          key,
        )
      : [],
  };
}
export async function extend(t, u, id, kind, input, where) {
  if (input.pipeline !== undefined && kind === "Opportunities")
    await t.query("update item set pipeline=$1 where id=$2", [
      z.number().int().nullable().parse(input.pipeline),
      id,
    ]);
  if (input.parent !== undefined) {
    if (!["Calls", "Emails", "Tasks", "Activities", "Calendar"].includes(kind))
      throw { status: 422 };
    await t.query("delete from activity_link where activity=$1", [id]);
    if (input.parent !== null) {
      const parent = z.number().int().parse(input.parent);
      if (
        !(
          await rows(
            "select id from item where " + where + " and id=$1",
            [parent],
            t,
          )
        ).length
      )
        throw { status: 404 };
      await t.query("insert into activity_link values($1,$2,$3)", [
        u.tenant,
        id,
        parent,
      ]);
    }
  }
  if (input.custom) {
    if (u.hidden) throw { status: 403 };
    const { label, value } = z
      .object({ label: name, value: z.string().max(500) })
      .parse(input.custom);
    await t.query("insert into field values($1,$2) on conflict do nothing", [
      u.tenant,
      label,
    ]);
    if (value)
      await t.query(
        "insert into attribute values($1,$2,$3,$4) on conflict(id,label) do update set value=excluded.value",
        [u.tenant, id, label, value],
      );
    else
      await t.query("delete from attribute where id=$1 and label=$2", [
        id,
        label,
      ]);
  }
}
