import { app } from "./api";
import { db } from "./db";
import { poll } from "./jobs";
import { documentation } from "./spec";
documentation(app);
const timer = process.env.DATABASE_URL ? undefined : poll();
const server = app.listen(
  4100,
  process.env.DATABASE_URL ? "0.0.0.0" : "127.0.0.1",
  () => console.log("Ready"),
);
for (let sig of ["SIGINT", "SIGTERM"])
  process.on(sig, () => {
    clearInterval(timer);
    server.close(() => db.close());
  });
