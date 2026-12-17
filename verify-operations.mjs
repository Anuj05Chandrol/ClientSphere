import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import selfsigned from "selfsigned";
import { get } from "node:https";
import assert from "node:assert/strict";
if (process.argv.includes("--setup")) {
  mkdirSync(".linux/certs", { recursive: true });
  let keys = await selfsigned.generate(
    [{ name: "commonName", value: "crm.test" }],
    {
      extensions: [
        {
          name: "subjectAltName",
          altNames: [
            { type: 7, ip: "127.0.0.1" },
            { type: 2, value: "crm.test" },
          ],
        },
      ],
    },
  );
  writeFileSync(".linux/certs/local.crt", keys.cert);
  writeFileSync(".linux/certs/local.key", keys.private, { mode: 0o600 });
} else {
  await new Promise((resolve, reject) =>
    get(
      "https://127.0.0.1:34443/api/v1/health",
      { ca: readFileSync(".linux/certs/local.crt") },
      (r) => {
        console.log(
          "nginx",
          r.statusCode,
          r.socket.getProtocol(),
          r.socket.authorized,
        );
        let s = "";
        r.on("data", (chunk) => (s += chunk));
        r.on("end", () => {
          console.log(s);
          if (r.statusCode === 200 && s.includes("ready")) resolve();
          else reject(Error("unhealthy"));
        });
      },
    ).on("error", reject),
  );
  let result;
  for (let i = 0; i < 12; i++) {
    result = await (
      await fetch(
        "http://127.0.0.1:39090/api/v1/query?query=crm_requests_total",
      )
    ).json();
    if (result.data?.result?.length) break;
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  console.log(JSON.stringify(result));
  assert.equal(result.data.result[0].metric.job, "crm");
}
