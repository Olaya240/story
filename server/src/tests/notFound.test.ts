import assert from "node:assert/strict";
import express from "express";
import { createServer } from "node:http";
import { once } from "node:events";
import { after, before, test } from "node:test";
import { errorHandler, notFound } from "../middlewares/error.js";

const app = express();
app.use(notFound);
app.use(errorHandler);

const server = createServer(app);
let baseUrl: string;

before(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Could not start test server");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (server.listening) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});

test("unknown routes return a static JSON message without reflecting the path", async () => {
  const probePath = "/missing-%3Cscript%3Ealert(1)%3C%2Fscript%3E";
  const response = await fetch(`${baseUrl}${probePath}`);
  const body = await response.text();
  const payload = JSON.parse(body) as { message: string };

  assert.equal(response.status, 404);
  assert.equal(payload.message, "Route not found");
  assert.ok(!body.includes(probePath));
  assert.ok(!body.includes("<script>"));
  assert.doesNotThrow(() => JSON.parse(body));
});
