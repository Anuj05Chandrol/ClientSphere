import { db, rows } from "./db";
export async function processJobs() {
  await db.transaction(async (t) => {
    const jobs = await rows(
      "select * from job where status='Pending' and due<=now() order by id limit 20 for update skip locked",
      [],
      t,
    );
    for (let j of jobs) {
      await t.query("savepoint action");
      let status = "Complete";
      try {
        if (
          !["Emails", "Tasks", "Notifications", "Calendar"].includes(j.action)
        )
          throw Error("Unsupported action");
        await t.query(
          "insert into item(tenant,owner,kind,name,stage,note) values($1,$2,$3,$4,'Pending',$5)",
          [j.tenant, j.owner, j.action, j.title, "Source #" + j.source],
        );
      } catch {
        await t.query("rollback to action");
        status = j.attempts >= 2 ? "Failed" : "Pending";
      }
      await t.query(
        "update job set status=$1,attempts=attempts+1,due=now()+interval '5 seconds' * power(2,attempts) where id=$2",
        [status, j.id],
      );
      await t.query("insert into audit(tenant,uid,event) values($1,$2,$3)", [
        j.tenant,
        j.owner,
        "Job #" + j.id + " " + status,
      ]);
    }
  });
}
export function poll() {
  let busy = false;
  return setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      await processJobs();
    } catch {
      console.error("Worker unavailable");
    } finally {
      busy = false;
    }
  }, 2000);
}
