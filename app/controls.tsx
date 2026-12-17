import { useState } from "react";
type Member = { id: number; email: string; role: string; team: string };
type Access = { uid: number; team: string; access: string };
export function AccessPanel({
  d,
  submit,
}: {
  d: {
    members: Member[];
    grants: Access[];
    allowed: string[];
    permissions: { role: string; resource: string; can_write: boolean }[];
  };
  submit: (v: object) => void;
}) {
  let users = d.members.filter((m) => !["admin", "manager"].includes(m.role));
  let [uid, select] = useState(users[0]?.id),
    [role, setRole] = useState("sales");
  const user = users.find((m) => m.id === uid);
  return (
    <>
      <article>
        <h3>Additional teams</h3>
        <label>
          Member
          <select value={uid || ""} onChange={(e) => select(+e.target.value)}>
            {users.map((m) => (
              <option value={m.id} key={m.id}>
                {m.email}
              </option>
            ))}
          </select>
        </label>
        {user &&
          [...new Set(d.members.map((m) => m.team))]
            .filter((t) => t !== user.team)
            .map((team) => (
              <label key={team}>
                {team}
                <select
                  value={
                    d.grants.find((g) => g.uid === uid && g.team === team)
                      ?.access || "remove"
                  }
                  onChange={(e) =>
                    submit({
                      action: "access",
                      team,
                      id: uid,
                      access: e.target.value,
                    })
                  }
                >
                  <option value="remove">No additional access</option>
                  <option value="reader">View</option>
                  <option value="editor">View and edit</option>
                </select>
              </label>
            ))}
      </article>
      <article>
        <h3>Resource permissions</h3>
        <label>
          Role to restrict
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {["sales", "marketing", "support", "manager"].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <p>
          Clear a box to block record changes. Role visibility still applies.
        </p>
        {d.allowed.map((resource) => (
          <label className="line flex" key={resource}>
            {resource}
            <input
              className="w-auto"
              type="checkbox"
              checked={
                !d.permissions.some(
                  (p) =>
                    p.role === role && p.resource === resource && !p.can_write,
                )
              }
              onChange={(e) =>
                submit({
                  action: "permission",
                  role,
                  resource,
                  write: e.target.checked,
                })
              }
            />
          </label>
        ))}
      </article>
    </>
  );
}
type Batch = { id: number; title: string; version: number; total: number };
export function Batches({
  batches,
  save,
  admin,
}: {
  batches: Batch[];
  save: (path: string, data: object, method: string) => void;
  admin: boolean;
}) {
  return (
    <article>
      <h3>Recent batches</h3>
      {!batches.length && "No imports yet"}
      {batches.map((b) => (
        <div key={b.id} className="line flex">
          <span>
            #{b.id} · {b.title} · {b.total} rows
          </span>
          <button
            onClick={() => {
              let title = prompt("Batch name", b.title);
              if (title)
                save("imports/" + b.id, { title, version: b.version }, "PATCH");
            }}
          >
            Rename
          </button>
          {admin && (
            <button
              onClick={() => {
                if (
                  confirm(
                    "Delete this batch history? Imported leads will remain.",
                  )
                )
                  save("imports/" + b.id, { version: b.version }, "DELETE");
              }}
            >
              Delete history
            </button>
          )}
        </div>
      ))}
    </article>
  );
}
