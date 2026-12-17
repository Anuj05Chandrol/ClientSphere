import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
export function Monitoring() {
  const { data, error, refetch } = useQuery({
    queryKey: ["health"],
    queryFn: async () => {
      let r = await fetch("/api/v1/health");
      if (!r.ok) throw Error("Dependency unavailable");
      return r.json();
    },
    refetchInterval: 15000,
    retry: false,
  });
  return (
    <article>
      <h3>Service readiness</h3>
      {error ? (
        <p role="alert">{error.message}</p>
      ) : data ? (
        <div className="cards">
          {Object.entries(data).map(([name, value]) => (
            <article key={name}>
              {name}
              <h2>
                {typeof value === "number" ? Math.round(value) : String(value)}
              </h2>
            </article>
          ))}
        </div>
      ) : (
        "Checking services…"
      )}
      <button onClick={() => refetch()}>Refresh health</button>
      <a href="http://127.0.0.1:4100/docs/" target="_blank" rel="noreferrer">
        API reference ↗
      </a>
    </article>
  );
}
type Deal = { amount: string; stage: string; owner: number; pipeline: number };
export function Reports({
  deals,
  members,
  pipelines,
  stages,
}: {
  deals: Deal[];
  members: { id: number; email: string }[];
  pipelines: { id: number; name: string }[];
  stages: { name: string; probability: number }[];
}) {
  const [pipeline, filter] = useState(0);
  const selected = deals.filter((d) => !pipeline || d.pipeline === pipeline);
  const money = (n: number) =>
    n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  return (
    <article>
      <h3>Revenue by owner</h3>
      <select
        aria-label="Report pipeline"
        value={pipeline}
        onChange={(e) => filter(+e.target.value)}
      >
        <option value={0}>All pipelines</option>
        {pipelines.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <table>
        <thead>
          <tr>
            {["Owner", "Deals", "Gross", "Won", "Weighted"].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {members.map((m) => {
            let rows = selected.filter((d) => d.owner === m.id);
            return (
              <tr key={m.id}>
                <td>{m.email}</td>
                <td>{rows.length}</td>
                <td>{money(rows.reduce((a, d) => a + Number(d.amount), 0))}</td>
                <td>
                  {money(
                    rows
                      .filter((d) => d.stage === "Won")
                      .reduce((a, d) => a + Number(d.amount), 0),
                  )}
                </td>
                <td>
                  {money(
                    rows.reduce(
                      (a, d) =>
                        a +
                        Number(d.amount) *
                          stages.find((s) => s.name === d.stage).probability,
                      0,
                    ),
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <h3>Forecast assumptions</h3>
      {stages.map((s) => (
        <div key={s.name} className="line flex">
          {s.name}
          <progress value={s.probability} max={1} />
          {Math.round(s.probability * 100)}%
        </div>
      ))}
    </article>
  );
}
