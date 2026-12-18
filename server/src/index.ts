import { createApp } from "./app.js";
import { ClaudeKancil } from "./kancil.js";
import { MockKancil } from "./mock.js";

const mock = process.env.MOCK_AI === "1" || process.env.MOCK_AI === "true";
const port = Number(process.env.PORT ?? 8787);

const app = createApp(mock ? new MockKancil() : new ClaudeKancil(), {
  mock,
  appToken: process.env.APP_TOKEN || undefined,
});

// Listen on all interfaces so a phone on the same Wi-Fi can reach it.
app.listen(port, "0.0.0.0", () => {
  console.log(`Kancil server on http://localhost:${port} (${mock ? "MOCK replies" : "Claude"})`);
});
