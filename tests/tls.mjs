import selfsigned from "selfsigned";
import { createServer, get } from "node:https";
import { once } from "node:events";
import { test } from "node:test";
import assert from "node:assert/strict";
test("local TLS proxy verifies certificate and forwards health request", async () => {
  const keys = await selfsigned.generate(
    [{ name: "commonName", value: "localhost" }],
    {
      extensions: [
        { name: "subjectAltName", altNames: [{ type: 7, ip: "127.0.0.1" }] },
      ],
    },
  );
  const proxy = createServer(
    { cert: keys.cert, key: keys.private, minVersion: "TLSv1.2" },
    async (req, res) => {
      let r = await fetch("http://127.0.0.1:4100/api/v1/health");
      res.writeHead(r.status);
      res.end(await r.text());
    },
  ).listen(0, "127.0.0.1");
  await once(proxy, "listening");
  try {
    await new Promise((resolve, reject) =>
      get(
        { hostname: "127.0.0.1", port: proxy.address().port, ca: keys.cert },
        (res) => {
          console.log(
            res.socket.getProtocol(),
            res.socket.authorized,
            res.statusCode,
          );
          res.resume();
          if (res.socket.authorized && res.statusCode === 200) resolve();
          else reject(Error("TLS verification failed"));
        },
      ).on("error", reject),
    );
  } finally {
    proxy.close();
  }
  assert.ok(keys.cert);
});
