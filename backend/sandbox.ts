import { createHmac } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import { z } from "zod";
export async function deliver(
  url: string,
  token: string,
  key: string,
  event: object,
) {
  const body = JSON.stringify(event);
  const signature = createHmac("sha256", key).update(body).digest("hex");
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch(url + "/api/v1/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token,
        "X-Signature": signature,
      },
      body,
      signal: AbortSignal.timeout(1500),
    }).catch(() => null);
    if (response?.ok) return { attempt, result: await response.json() };
    if (response && response.status < 500) throw { status: response.status };
    await pause(100 * attempt);
  }
  throw { status: 503 };
}
export const sandboxEvent = z.object({
  kind: z.enum(["Emails", "Calendar", "Calls", "Leads"]),
  event: z.string().min(1).max(120),
  name: z.string().min(1).max(100),
});
