import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";

import { createApp } from "../src/app.js";
import { MockKancil } from "../src/mock.js";

let base = "";
let close: () => void;

before(async () => {
  const app = createApp(new MockKancil(), { mock: true, appToken: "test-token" });
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  close = () => server.close();
});
after(() => close());

const headers = { "content-type": "application/json", "x-app-token": "test-token" };
const post = (path: string, body: unknown, h: Record<string, string> = headers) =>
  fetch(base + path, { method: "POST", headers: h, body: JSON.stringify(body) });

test("health is open and reports mock mode", async () => {
  const res = await fetch(`${base}/health`);
  assert.deepEqual(await res.json(), { ok: true, mock: true });
});

test("api requires the app token when one is set", async () => {
  const res = await fetch(`${base}/api/scenarios`);
  assert.equal(res.status, 401);
});

test("lists scenarios", async () => {
  const res = await fetch(`${base}/api/scenarios`, { headers });
  const { scenarios } = await res.json();
  assert.ok(scenarios.length >= 3);
  assert.ok(scenarios.every((s: { opener_ms: string }) => s.opener_ms.length > 0));
});

test("chat replies and recasts English words", async () => {
  const res = await post("/api/chat", { scenarioId: "mamak", utterance: "I want teh ais" });
  assert.equal(res.status, 200);
  const reply = await res.json();
  assert.ok(reply.reply_ms);
  assert.equal(reply.recast.better_ms, "saya");
  assert.ok(reply.child_malay_share < 1);
  assert.ok(reply.suggested_replies.length > 0);
});

test("chat rejects empty utterances and unknown scenes", async () => {
  assert.equal((await post("/api/chat", { scenarioId: "mamak", utterance: "  " })).status, 400);
  assert.equal((await post("/api/chat", { scenarioId: "nope", utterance: "hai" })).status, 404);
});

test("help and summary return the expected shape", async () => {
  const help = await (await post("/api/help", { scenarioId: "mamak", english: "thank you" })).json();
  assert.equal(help.ms, "terima kasih");

  const summary = await (
    await post("/api/summary", {
      scenarioId: "mamak",
      history: [
        { speaker: "kancil", text: "Selamat datang!" },
        { speaker: "child", text: "Saya nak teh ais" },
      ],
    })
  ).json();
  assert.ok(summary.headline);
  assert.ok(summary.try_at_home.ms);
});
