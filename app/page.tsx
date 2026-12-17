"use client";
import { AccessPanel, Batches } from "./controls";
import { Reports, Monitoring } from "./insights";
import { Features, Extensions } from "./features";
import { useState, useEffect, useRef } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  Orbit,
  LayoutDashboard,
  Users,
  Building2,
  ChartColumn,
  History,
  PanelLeft,
  Folder,
  Plus,
  LogOut,
  Kanban,
  Workflow,
  FileUp,
  Shield,
} from "lucide-react";
const client = new QueryClient();
const money = (n) =>
  Number(n).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
async function api(path, body?, method?) {
  let r = await fetch("/api/v1/" + path, {
    method: method || (body ? "POST" : "GET"),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + sessionStorage.token,
    },
    body: JSON.stringify(body),
  });
  let data = await r.json();
  if (!r.ok) throw Error(data.error);
  return data;
}
export default function Page() {
  return (
    <QueryClientProvider client={client}>
      <CRM />
    </QueryClientProvider>
  );
}
function CRM() {
  const editor = useRef<HTMLDialogElement>(null);
  const [signed, sign] = useState(false),
    [page, go] = useState("Overview"),
    [msg, say] = useState(""),
    [q, search] = useState(""),
    [edit, set] = useState<any>(null),
    [offset, skip] = useState(0),
    [stage, filter] = useState(""),
    [sort, order] = useState("id"),
    [batch, upload] = useState<any>({}),
    [report, show] = useState([]),
    [register, toggle] = useState(false),
    [collapsed, hide] = useState(false);
  useEffect(() => {
    sign(!!sessionStorage.token);
    hide(window.innerWidth < 750);
  }, []);
  const {
    data: d,
    error,
    refetch,
  } = useQuery({
    queryKey: ["workspace"],
    queryFn: () => api("workspace"),
    enabled: signed,
    retry: false,
  });
  const editing = !!edit;
  useEffect(() => {
    const dialog = editor.current;
    if (!editing || !dialog) return;
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [editing]);
  useEffect(() => {
    document.title =
      (signed ? page : register ? "Register" : "Sign in") + " | ClientSphere";
  }, [signed, page, register]);
  function navigate(p) {
    go(p);
    search("");
    filter("");
    skip(0);
    say("");
    set(null);
  }
  async function run(fn) {
    try {
      say("");
      await fn();
    } catch (e) {
      say(e.message);
    }
  }
  function logout() {
    api("logout", {}).catch(() => {});
    sessionStorage.removeItem("token");
    upload({});
    show([]);
    client.clear();
    sign(false);
    navigate("Overview");
  }
  async function save(path, data, method?) {
    await api(path, data, method);
    await refetch();
    set(null);
    say("Changes saved");
  }
  const logo = (
    <strong className="flex items-center gap-2 text-xl">
      <Orbit color="#40d8bd" /> ClientSphere
    </strong>
  );
  if (!signed)
    return (
      <main className="login">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            let form = new FormData(e.currentTarget);
            run(async () => {
              sessionStorage.token = (
                await api(
                  register ? "register" : "login",
                  Object.fromEntries(form),
                )
              ).token;
              sign(true);
            });
          }}
        >
          {logo}
          <h1>{register ? "Create workspace" : "Welcome back"}</h1>
          <label>
            Work email
            <input type="email" required name="email" />
          </label>
          <label>
            Password
            <input required type="password" minLength={10} name="password" />
          </label>
          <button className="primary">
            {register ? "Register" : "Sign in"}
          </button>
          <button type="button" onClick={() => toggle(!register)}>
            {register ? "Back to sign in" : "Create a workspace"}
          </button>
          <p role="alert">{msg}</p>
        </form>
      </main>
    );
  if (error)
    return (
      <section>
        {error.message}
        <button onClick={() => refetch()}>Retry</button>
        <button onClick={logout}>Sign out</button>
      </section>
    );
  if (!d) return <section>Loading workspace…</section>;
  let { items, allowed, forecast: f, u, members, manager } = d;
  const list = (k) => items.filter((i) => i.kind === k),
    deals = list("Opportunities"),
    isList = allowed.includes(page),
    board = page === "Pipeline",
    overview = ["Overview", "Forecast"].includes(page);
  const groups = {
    Workspace: [
      "Overview",
      ...allowed.slice(0, 3),
      ...(allowed.includes("Activities") ? ["Timeline"] : []),
      ...(allowed.includes("Leads") ? ["Priorities"] : []),
    ],
    Sales: [
      ...(allowed.includes("Opportunities")
        ? ["Pipeline", "Opportunities", "Forecast"]
        : []),
      ...allowed.slice(3).filter((k) => k !== "Opportunities"),
    ],
    Administration: manager
      ? [
          ...(!u.hidden ? ["Import", "Import history", "Duplicates"] : []),
          "Team",
          "Reports",
          "Audit",
          "Executions",
          ...(u.role === "admin"
            ? ["Settings", "Integrations", "Monitoring"]
            : []),
        ]
      : [],
  };
  const icons = {
    Overview: LayoutDashboard,
    Contacts: Users,
    Companies: Building2,
    Pipeline: Kanban,
    Forecast: ChartColumn,
    Rules: Workflow,
    Import: FileUp,
    Team: Shield,
    Audit: History,
  };
  let data =
    page === "Audit" ? d.audit : page === "Team" ? members : list(page);
  let visible = data
    .filter(
      (i) =>
        (!stage || i.stage === stage) &&
        JSON.stringify(i).toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : Number(b[sort]) - Number(a[sort]),
    );
  let share = edit?.kind === "Opportunities",
    related = share ? members : list("Companies"),
    connections = (share ? d.shares : d.links)
      .filter((l) => l.a === edit?.id)
      .map((l) => l.uid || l.b);
  return (
    <div className="shell">
      {!collapsed && (
        <aside>
          {logo}
          {Object.entries(groups).map(
            ([title, links]) =>
              links.length > 0 && (
                <div key={title}>
                  <small>{title}</small>
                  {links.map((k) => {
                    let Icon = icons[k] || Folder;
                    return (
                      <button
                        key={k}
                        aria-current={page === k ? "page" : undefined}
                        className={page === k ? "active" : ""}
                        onClick={() => {
                          navigate(k);
                          if (window.innerWidth < 750) hide(true);
                        }}
                      >
                        <Icon size={17} />
                        {k}
                      </button>
                    );
                  })}
                </div>
              ),
          )}
          <button onClick={logout}>
            <LogOut size={16} />
            Sign out
          </button>
        </aside>
      )}
      <main>
        <header>
          <button
            aria-expanded={!collapsed}
            aria-label="Toggle sidebar"
            onClick={() => hide(!collapsed)}
          >
            <PanelLeft size={18} />
          </button>{" "}
          {d.org} / {page}
          <b className="ml-auto">
            {u.email} · {u.role}
          </b>
        </header>
        <section>
          <div className="flex justify-between items-center">
            <h1 aria-live="polite">
              {page === "Overview"
                ? "Sales overview"
                : page === "Rules"
                  ? "Workflow rules"
                  : page}
            </h1>
            {(board || isList) &&
              !u.readOnly.includes(board ? "Opportunities" : page) && (
                <button
                  className="primary"
                  onClick={() =>
                    set({
                      kind: board ? "Opportunities" : page,
                      stage:
                        board || page === "Opportunities"
                          ? "Discovery"
                          : page === "Rules"
                            ? "Leads"
                            : "Open",
                    })
                  }
                >
                  <Plus size={16} /> New record
                </button>
              )}
          </div>
          {msg && (
            <button role="alert" onClick={() => say("")}>
              {msg} ×
            </button>
          )}
          {page === "Settings" && (
            <div className="summary">
              <AccessPanel
                d={d}
                submit={(v) => run(() => save("settings", v))}
              />
            </div>
          )}
          {page === "Import history" && (
            <Batches
              batches={d.batches}
              admin={u.role === "admin"}
              save={(path, data, method) => run(() => save(path, data, method))}
            />
          )}
          {overview && (
            <>
              <div className="cards">
                {[
                  ["Total leads", list("Leads").length],
                  [
                    "Open deals",
                    deals.filter((i) => !["Won", "Lost"].includes(i.stage))
                      .length,
                  ],
                  ["Weighted revenue", money(f.projection)],
                  ["Win rate", (100 * f.conversion).toFixed(1) + "%"],
                ].map(([k, v]) => (
                  <article key={k}>
                    {k}
                    <h2>{v}</h2>
                  </article>
                ))}
              </div>
              <div className="summary">
                <article>
                  <h3>Revenue by stage</h3>
                  {f.stages.map((s) => (
                    <button
                      className="bar"
                      key={s.name}
                      disabled={!allowed.includes("Opportunities")}
                      onClick={() => {
                        navigate("Opportunities");
                        filter(s.name);
                      }}
                    >
                      <span>{s.name}</span>
                      <i>
                        <em
                          style={{
                            width:
                              (100 * s.amount) /
                                Math.max(1, ...f.stages.map((x) => x.amount)) +
                              "%",
                          }}
                        />
                      </i>
                      {money(s.amount)}
                    </button>
                  ))}
                  <p>Daily won revenue · {money(f.dailyRevenue)}</p>
                </article>
                <article>
                  <h3>Recent records</h3>
                  {items.slice(0, 7).map((i) => (
                    <button key={i.id} className="line" onClick={() => set(i)}>
                      {i.name}
                      <small>{i.kind}</small>
                    </button>
                  ))}
                </article>
              </div>
            </>
          )}
          {board && (
            <div className="flex gap-4 overflow-auto">
              {f.stages.map((s) => (
                <div className="lane" key={s.name}>
                  <h3>
                    {s.name} · {s.count}
                  </h3>
                  {money(s.amount)}
                  {deals
                    .filter((i) => i.stage === s.name)
                    .map((i) => (
                      <article key={i.id}>
                        <button onClick={() => set(i)}>{i.name}</button>
                        <b>{money(i.amount)}</b>
                        <select
                          aria-label="Change stage"
                          value={i.stage}
                          onChange={(e) =>
                            run(() =>
                              save(
                                "items/" + i.id,
                                { ...i, stage: e.target.value },
                                "PUT",
                              ),
                            )
                          }
                        >
                          {f.stages.map((x) => (
                            <option key={x.name}>{x.name}</option>
                          ))}
                        </select>
                      </article>
                    ))}
                </div>
              ))}
            </div>
          )}
          {[
            "Settings",
            "Timeline",
            "Priorities",
            "Import history",
            "Duplicates",
          ].includes(page) ? (
            <Features
              page={page}
              d={d}
              submit={(v) => run(() => save("settings", v))}
              open={set}
            />
          ) : page === "Monitoring" ? (
            <Monitoring />
          ) : page === "Reports" ? (
            <Reports
              deals={deals}
              members={members}
              pipelines={list("Pipelines")}
              stages={f.stages}
            />
          ) : page === "Integrations" ? (
            <article>
              <h3>Local event sandbox</h3>
              <p>Signing key {d.configured ? "configured" : "missing"}</p>
              {d.consent &&
                ["Calls", "Emails", "Calendar", "Leads"].map((kind) => (
                  <label key={kind} className="line flex">
                    {kind}
                    <input
                      className="w-auto"
                      type="checkbox"
                      checked={!d.disabledChannels.includes(kind)}
                      onChange={(e) =>
                        run(() =>
                          save("consent", { kind, enabled: e.target.checked }),
                        )
                      }
                    />
                  </label>
                ))}
              {d.consent &&
                d.configured &&
                ["Calls", "Emails", "Calendar", "Leads"].map((kind) => (
                  <button
                    key={kind}
                    disabled={d.disabledChannels.includes(kind)}
                    onClick={() =>
                      run(() =>
                        save("simulate", {
                          kind,
                          event: crypto.randomUUID(),
                          name: "Sandbox " + kind,
                        }),
                      )
                    }
                  >
                    Simulate {kind}
                  </button>
                ))}
              <p>Email · calendar · telephony · lead capture</p>
              <p>
                Signed requests require a configured WEBHOOK_KEY. Messages
                remain local.
              </p>
              <button
                className="primary"
                onClick={() =>
                  run(() => save("consent", { enabled: !d.consent }))
                }
              >
                {d.consent ? "Revoke consent" : "Enable consent"}
              </button>
            </article>
          ) : page === "Executions" ? (
            <article>
              <h3>Rule history</h3>
              {d.executions.map((x) => (
                <p key={x.source + "-" + x.rule + "-" + x.version}>
                  Rule #{x.rule} · {x.action} · record #{x.source} v{x.version}{" "}
                  · {new Date(x.created).toLocaleString()}
                </p>
              ))}
              <h3>Delayed actions</h3>
              {!d.jobs.length && "No scheduled actions"}
              {d.jobs.map((j) => (
                <p key={j.id}>
                  #{j.id} {j.title} · {j.action} · {j.status} · attempts{" "}
                  {j.attempts} · {j.due}{" "}
                  {j.status === "Failed" && (
                    <button
                      onClick={() =>
                        run(() => save("retry", { id: j.id, action: "Tasks" }))
                      }
                    >
                      Retry as task
                    </button>
                  )}
                </p>
              ))}
            </article>
          ) : page === "Import" ? (
            <article>
              <h3>CSV mapping & lead scoring</h3>
              <input
                aria-label="CSV file"
                type="file"
                accept=".csv"
                onChange={async (e) => {
                  let content = await e.target.files[0].text();
                  upload({ ...batch, content });
                  show([]);
                }}
              />
              {["name", "email", "phone", "phone_points"].map((k) => (
                <label key={k}>
                  {k}
                  <input
                    defaultValue={k === "phone_points" ? d.points : k}
                    onChange={(e) => {
                      upload({ ...batch, [k]: e.target.value });
                      show([]);
                    }}
                  />
                </label>
              ))}
              <button
                onClick={() =>
                  run(async () => show(await api("preview", batch)))
                }
              >
                Preview
              </button>
              {report.length > 0 && (
                <button
                  className="primary"
                  onClick={() =>
                    run(async () => {
                      await save("import", batch);
                      show([]);
                    })
                  }
                >
                  Import {report.filter((i) => i.state === "Ready").length}{" "}
                  ready leads
                </button>
              )}
              {report.map((r, i) => (
                <p key={i}>
                  {r.name} · {r.email} · {r.state} · Score {r.score} (email{" "}
                  {r.factors.email}, phone {r.factors.phone})
                </p>
              ))}
            </article>
          ) : (
            !overview &&
            !board && (
              <article>
                <div className="flex gap-2">
                  <input
                    aria-label="Search records"
                    placeholder="Search records"
                    value={q}
                    onChange={(e) => {
                      search(e.target.value);
                      skip(0);
                    }}
                  />
                  {isList && (
                    <>
                      <select
                        aria-label="Stage"
                        value={stage}
                        onChange={(e) => {
                          filter(e.target.value);
                          skip(0);
                        }}
                      >
                        <option value="">All stages</option>
                        {Array.from(
                          new Set<string>(data.map((i) => i.stage)),
                        ).map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                      <select
                        aria-label="Sort"
                        value={sort}
                        onChange={(e) => order(e.target.value)}
                      >
                        <option value="id">Newest</option>
                        <option value="name">Name</option>
                        <option value="amount">Value</option>
                      </select>
                    </>
                  )}
                </div>
                <table>
                  <thead>
                    <tr>
                      {(isList
                        ? ["Record", "Stage", "Email / Value", "Owner"]
                        : page === "Team"
                          ? ["User", "Role", "Team"]
                          : ["Event", "Actor", "Time"]
                      ).map((k) => (
                        <th key={k}>{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.slice(offset, offset + 12).map((i) => (
                      <tr key={i.id}>
                        {isList ? (
                          <>
                            <td>
                              <button onClick={() => set(i)}>{i.name}</button>
                            </td>
                            <td>
                              <mark>{i.stage}</mark>
                            </td>
                            <td>
                              {i.email || (+i.amount ? money(i.amount) : "—")}
                            </td>
                            <td>
                              {members.find((m) => m.id === i.owner)?.email}
                            </td>
                          </>
                        ) : (
                          <>
                            <td>{i.event || i.email}</td>
                            <td>{i.role || i.uid}</td>
                            <td>{i.team || i.created}</td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {visible.length || "No matching"} records{" "}
                <button disabled={!offset} onClick={() => skip(offset - 12)}>
                  Previous
                </button>
                <button
                  disabled={offset + 12 >= visible.length}
                  onClick={() => skip(offset + 12)}
                >
                  Next
                </button>
              </article>
            )
          )}
          {edit && (
            <dialog
              ref={editor}
              onKeyDown={(event) => {
                if (event.key !== "Tab") return;
                const controls = Array.from(
                  event.currentTarget.querySelectorAll<HTMLElement>(
                    "button:enabled, input:enabled, select:enabled, textarea:enabled, summary, a[href]",
                  ),
                ).filter(
                  (el) => el.tabIndex >= 0 && el.getClientRects().length,
                );
                const first = controls[0],
                  last = controls[controls.length - 1];
                if (first && event.target === (event.shiftKey ? first : last)) {
                  event.preventDefault();
                  (event.shiftKey ? last : first).focus();
                }
              }}
              aria-labelledby="editor-title"
              className="overlay"
              onCancel={() => set(null)}
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(() =>
                    save(
                      edit.id ? "items/" + edit.id : "items",
                      edit,
                      edit.id ? "PUT" : "POST",
                    ),
                  );
                }}
              >
                <button
                  type="button"
                  className="float-right"
                  onClick={() => set(null)}
                >
                  Close
                </button>
                <h2 id="editor-title">
                  {edit.kind} {edit.id && "#" + edit.id}
                </h2>
                {[
                  "name",
                  ...(!u.hidden ? ["email"] : []),
                  "stage",
                  "amount",
                  "note",
                  ...(manager ? ["owner"] : []),
                ].map((k) => {
                  let options =
                    k === "owner"
                      ? members.map((m) => [m.id, m.email])
                      : k === "stage" && share
                        ? f.stages.map((s) => [s.name, s.name])
                        : k === "stage" && edit.kind === "Rules"
                          ? allowed
                              .filter((k) => k !== "Rules")
                              .flatMap((x) => [
                                [x, x + " created"],
                                [x + " changed", x + " stage changed"],
                              ])
                          : null;
                  if (k === "note" && edit.kind === "Rules") {
                    const [action, minutes] = (edit.note || "Tasks").split(":");
                    return (
                      <div key={k}>
                        <label>
                          Action
                          <select
                            value={action}
                            onChange={(e) =>
                              set({ ...edit, note: e.target.value })
                            }
                          >
                            {[
                              "Tasks",
                              "Notifications",
                              "Emails",
                              "Calendar",
                              ...(edit.stage.startsWith("Leads")
                                ? ["Assign"]
                                : []),
                            ].map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                        </label>
                        {action !== "Assign" && (
                          <label>
                            Delay in minutes
                            <input
                              type="number"
                              min={0}
                              max={99999}
                              value={minutes || 0}
                              onChange={(e) =>
                                set({
                                  ...edit,
                                  note:
                                    action +
                                    (+e.target.value
                                      ? ":" + e.target.value
                                      : ""),
                                })
                              }
                            />
                          </label>
                        )}
                      </div>
                    );
                  }
                  let props = {
                    value: edit[k] ?? (k === "owner" ? u.id : ""),
                    onChange: (e) =>
                      set({
                        ...edit,
                        [k]: k === "owner" ? +e.target.value : e.target.value,
                      }),
                  };
                  return (
                    <label key={k}>
                      {edit.kind === "Rules"
                        ? {
                            stage: "Trigger",
                            amount: "Minimum amount",
                            note: "Action (Tasks:5 for 5 min, Emails, Notifications, Calendar or Assign)",
                          }[k] || k
                        : k}
                      {options ? (
                        <select {...props}>
                          {options.map(([id, name]) => (
                            <option key={id} value={id}>
                              {name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          {...props}
                          required={k === "name"}
                          type={
                            k === "email"
                              ? "email"
                              : k === "amount"
                                ? "number"
                                : "text"
                          }
                          min="0"
                          step="any"
                        />
                      )}
                    </label>
                  );
                })}
                <Extensions d={d} edit={edit} set={set} />
                {edit.id && (share || edit.kind === "Contacts") && (
                  <details>
                    <summary>
                      {share ? "Deal team" : "Linked companies"} (
                      {connections.length})
                    </summary>
                    {related.map((r) => (
                      <button
                        type="button"
                        disabled={!manager}
                        key={r.id}
                        onClick={() =>
                          run(() =>
                            save("relationships", {
                              a: edit.id,
                              b: r.id,
                              share,
                              remove: connections.includes(r.id),
                            }),
                          )
                        }
                      >
                        {connections.includes(r.id) ? "✓" : "+"}{" "}
                        {r.name || r.email}
                      </button>
                    ))}
                  </details>
                )}
                <p role="alert">{msg}</p>
                <button
                  disabled={u.readOnly.includes(edit.kind)}
                  className="primary"
                >
                  Save changes
                </button>
                {edit.id && !u.readOnly.includes(edit.kind) && (
                  <button
                    type="button"
                    onClick={() =>
                      confirm("Delete this record?") &&
                      run(() => save("items/" + edit.id, edit, "DELETE"))
                    }
                  >
                    Delete
                  </button>
                )}
              </form>
            </dialog>
          )}
        </section>
      </main>
    </div>
  );
}
