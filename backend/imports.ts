import { z } from "zod";
import { rows, db } from "./db";
const id = z.coerce.number().int().positive();
export const rename = z.object({
  title: z.string().trim().min(1).max(80),
  version: id,
});
export async function batches(req, res) {
  const u = res.locals.u;
  if (!["manager", "admin"].includes(u.role) || u.hidden) throw { status: 403 };
  const where = [u.tenant];
  if (!req.params.id) {
    const page = id.default(1).parse(req.query.page);
    return res.json(
      await rows(
        "select j.id,j.title,j.version,j.created,j.uid,count(r.id)::int as total from import_job j left join import_record r on r.batch=j.id where j.tenant=$1 group by j.id order by j.id desc limit 25 offset $2",
        [u.tenant, 25 * (page - 1)],
      ),
    );
  }
  where.push(id.parse(req.params.id));
  res.json(
    await db.transaction(async (t) => {
      const [job] = await rows(
        "select id,version,title,uid,created from import_job where tenant=$1 and id=$2 for update",
        where,
        t,
      );
      if (!job) throw { status: 404 };
      if (req.method === "GET")
        return {
          ...job,
          records: await rows(
            "select * from import_record where batch=$1 order by id",
            [job.id],
            t,
          ),
        };
      if (id.parse(req.body.version) !== job.version) throw { status: 409 };
      if (req.method === "DELETE") {
        if (u.role !== "admin") throw { status: 403 };
        await t.query("delete from import_record where batch=$1", [job.id]);
        await t.query("delete from import_job where id=$1", [job.id]);
      } else {
        const change = rename.parse(req.body);
        await t.query(
          "update import_job set version=version+1,title=$1 where id=$2",
          [change.title, job.id],
        );
      }
      await t.query("insert into audit(tenant,uid,event) values($1,$2,$3)", [
        u.tenant,
        u.id,
        req.method + " import #" + job.id,
      ]);
      return true;
    }),
  );
}
export async function replayBatch(t, user, key, digest) {
  if (!key) return null;
  z.string().max(128).parse(key);
  await t.query("select id from member where id=$1 for update", [user.id]);
  let [job] = await rows(
    "select id,fingerprint from import_job where uid=$1 and request_key=$2",
    [user.id, key],
    t,
  );
  if (!job) {
    if (
      (
        await rows(
          "select key from retired_key where uid=$1 and operation='import' and key=$2",
          [user.id, key],
          t,
        )
      ).length
    )
      throw { status: 409 };
    return null;
  }
  if (job.fingerprint !== digest) throw { status: 409 };
  return (
    await rows(
      "select details from import_record where batch=$1 order by id",
      [job.id],
      t,
    )
  ).map((r) => r.details);
}
