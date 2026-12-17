import { useState } from "react";
type Row = {
  email?: string;
  phone?: string;
  version: number;
  id: number;
  name: string;
  kind: string;
  created: string;
  stage: string;
};
type Member = { id: number; email: string; team: string; role: string };
type Context = {
  items: Row[];
  members: Member[];
  u: Member;
  points: number;
  org: string;
  policies: { role: string; hide_email: boolean }[];
  priority: {
    id: number;
    score: number;
    factors: { email: number; phone: number };
  }[];
  activity: { parent: number; activity: number }[];
  history: {
    id: number;
    batch: number;
    created: string;
    resolved: boolean;
    details: {
      phone: string;
      name: string;
      email: string;
      state: string;
      score: number;
    };
  }[];
};
function MergeCandidate({
  items,
  row,
  submit,
}: {
  items: Row[];
  row: Context["history"][number];
  submit: (v: object) => void;
}) {
  const candidates = items.filter(
    (i) =>
      i.kind === "Leads" &&
      (i.email === row.details.email ||
        (row.details.phone.length >= 7 && i.phone === row.details.phone)),
  );
  if (candidates.length !== 1)
    return <span>Review conflicting or missing match</span>;
  const lead = candidates[0];
  const fields = (["name", "email", "phone"] as const).filter(
    (k) =>
      row.details[k] &&
      row.details[k] !== lead[k] &&
      (k !== "phone" || row.details.phone.length >= 7),
  );
  if (!fields.length) return <span>Exact match</span>;
  return (
    <details>
      <summary>Merge fields</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const selected = new FormData(e.currentTarget).getAll("fields");
          if (
            selected.length &&
            confirm("Apply selected changes to lead #" + lead.id + "?")
          )
            submit({
              action: "merge",
              id: row.id,
              lead: lead.id,
              version: lead.version,
              fields: selected,
            });
        }}
      >
        <h3>Lead #{lead.id}</h3>
        {fields.map((k) => (
          <label key={k} className="flex gap-2">
            <input className="w-auto" type="checkbox" name="fields" value={k} />
            {k} · {lead[k] || "empty"} → {row.details[k]}
          </label>
        ))}
        <button className="primary">Apply selected fields</button>
      </form>
    </details>
  );
}
const events = ["Activities", "Tasks", "Calls", "Emails", "Calendar"];
export function Features({
  page,
  d,
  submit,
  open,
}: {
  page: string;
  d: Context;
  submit: (v: object) => void;
  open: (row: Row) => void;
}) {
  const [selected, select] = useState(0);
  let users = d.members.filter((m) => m.role !== "admin"),
    user = users.find((m) => m.id === selected),
    lookup = new Map(d.items.map((i) => [i.id, i]));
  let roles = ["sales", "manager", "marketing", "support"];
  if (page === "Timeline")
    return (
      <article>
        <h3>Activity timeline</h3>
        {d.items
          .filter((r) => events.includes(r.kind))
          .sort((a, b) => Date.parse(b.created) - Date.parse(a.created))
          .map((i) => (
            <button key={i.id} className="line" onClick={() => open(i)}>
              <time>{new Date(i.created).toLocaleDateString()}</time>
              <mark>{i.kind}</mark>
              {i.name} ·{" "}
              {lookup.get(d.activity.find((a) => a.activity === i.id)?.parent)
                ?.name || i.stage}
            </button>
          ))}
      </article>
    );
  if (page === "Priorities")
    return (
      <article>
        <h3>Lead scores · highest first</h3>
        {d.priority.map((r) => (
          <button
            key={r.id}
            className="line"
            onClick={() => open(lookup.get(r.id))}
          >
            {lookup.get(r.id)?.name}
            <progress max="100" value={r.score} />
            <span>
              Email +{r.factors.email} · Phone +{r.factors.phone}
            </span>
            <mark>{r.score}</mark>
          </button>
        ))}
      </article>
    );
  if (page === "Import history" || page === "Duplicates") {
    let history = d.history.filter(
      (r) =>
        page === "Import history" ||
        (r.details.state === "Duplicate" && !r.resolved),
    );
    return (
      <article>
        <h3>{history.length} rows · latest 500</h3>
        {history.map((r) => (
          <div key={r.id} className="line flex">
            Batch #{r.batch} · {new Date(r.created).toLocaleDateString()}
            <b>{r.details.name}</b>
            {r.details.email}
            <mark>{r.resolved ? "Reviewed" : r.details.state}</mark> Score{" "}
            {r.details.score}
            {page === "Duplicates" && d.u.role === "admin" && (
              <MergeCandidate items={d.items} row={r} submit={submit} />
            )}
            {page === "Duplicates" && d.u.role === "admin" && (
              <button onClick={() => submit({ action: "resolve", id: r.id })}>
                Keep existing
              </button>
            )}
          </div>
        ))}
      </article>
    );
  }
  return (
    <div className="summary">
      <article>
        <h3>Organization</h3>
        <label>
          Workspace name
          <input
            defaultValue={d.org}
            onBlur={(e) => {
              if (e.target.value !== d.org)
                submit({ action: "organization", name: e.target.value });
            }}
          />
        </label>
        <label>
          Phone score (0–50)
          <input
            type="number"
            min="0"
            max="50"
            defaultValue={d.points}
            onBlur={(e) => {
              if (+e.target.value !== d.points)
                submit({ action: "score", points: +e.target.value });
            }}
          />
        </label>
        <h3>Hide record email and phone</h3>
        {roles.map((role) => (
          <label key={role} className="line flex">
            {role}
            <input
              className="w-auto"
              type="checkbox"
              disabled={role === "support"}
              checked={
                role === "support" ||
                d.policies.some((p) => p.role === role && p.hide_email)
              }
              onChange={(e) =>
                submit({ action: "policy", role, hide: e.target.checked })
              }
            />
          </label>
        ))}
      </article>
      <form
        key={selected}
        onSubmit={(e) => {
          e.preventDefault();
          submit({
            action: user ? "member" : "invite",
            id: selected,
            ...Object.fromEntries(new FormData(e.currentTarget)),
          });
          if (!user) e.currentTarget.reset();
        }}
      >
        <h3>Team administration</h3>
        <select
          aria-label="Select member"
          value={selected}
          onChange={(e) => select(+e.target.value)}
        >
          <option value={0}>Create user</option>
          {users.map((m) => (
            <option key={m.id} value={m.id}>
              {m.email}
            </option>
          ))}
        </select>
        {!user && (
          <>
            <label>
              Email
              <input name="email" type="email" required />
            </label>
            <label>
              Initial password
              <input name="password" type="password" minLength={10} required />
            </label>
          </>
        )}
        <label>
          Role
          <select name="role" defaultValue={user?.role}>
            {roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label>
          Team
          <input required name="team" defaultValue={user?.team || "East"} />
        </label>
        <button className="primary">Save member</button>
      </form>
    </div>
  );
}
export function Extensions({ d, edit, set }) {
  const event = events.includes(edit.kind),
    deal = edit.kind === "Opportunities",
    k = deal ? "pipeline" : "parent";
  return (
    <>
      {(event || deal) && (
        <label>
          {deal ? "Pipeline" : "Related record"}
          <select
            value={
              edit[k] === undefined
                ? d.activity.find((a) => a.activity === edit.id)?.parent || ""
                : edit[k] || ""
            }
            onChange={(e) => set({ ...edit, [k]: +e.target.value || null })}
          >
            <option value="">None</option>
            {d.items
              .filter((i) =>
                deal
                  ? i.kind === "Pipelines"
                  : !events.includes(i.kind) && i.kind !== "Rules",
              )
              .map((i) => (
                <option value={i.id} key={i.id}>
                  {i.name} #{i.id}
                </option>
              ))}
          </select>
        </label>
      )}
      {!d.u.hidden && (
        <fieldset>
          <legend>Custom fields</legend>
          {d.attributes
            .filter((a) => a.id === edit.id)
            .map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={() => set({ ...edit, custom: a })}
              >
                {a.label} · {a.value}
              </button>
            ))}
          <div className="flex gap-2">
            {["label", "value"].map((key) => (
              <input
                key={key}
                aria-label={"Field " + key}
                placeholder={"Field " + key}
                value={edit.custom?.[key] || ""}
                onChange={(e) =>
                  set({
                    ...edit,
                    custom: {
                      label: "",
                      value: "",
                      ...edit.custom,
                      [key]: e.target.value,
                    },
                  })
                }
              />
            ))}
          </div>
        </fieldset>
      )}
    </>
  );
}
