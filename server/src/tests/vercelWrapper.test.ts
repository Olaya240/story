import assert from "node:assert/strict";
import { test } from "node:test";

const wrapperModuleUrl = new URL("../../../api/index.ts", import.meta.url).href;
const { createVercelHandler } = await import(wrapperModuleUrl) as {
  createVercelHandler: (loadApp?: () => Promise<(req: any, res: any) => unknown>) =>
    (req: any, res: any) => Promise<unknown>;
};

const responseCapture = () => {
  const captured: { statusCode?: number; body?: unknown } = {};
  const res = {
    status(code: number) { captured.statusCode = code; return res; },
    json(body: unknown) { captured.body = body; return res; }
  };
  return { res, captured };
};

test("wrapper liveness aliases return static OK without loading Express", async () => {
  let loads = 0;
  const handler = createVercelHandler(async () => { loads++; throw new Error("must stay lazy"); });

  for (const url of ["/health", "/api/health"]) {
    const { res, captured } = responseCapture();
    await handler({ url }, res);
    assert.equal(captured.statusCode, 200);
    const timestamp = (captured.body as { timestamp: unknown }).timestamp;
    assert.deepEqual(captured.body, {
      status: "ok",
      service: "story-connect-api",
      timestamp
    });
    assert.equal(typeof timestamp, "string");
    assert.ok(Number.isFinite(Date.parse(timestamp as string)));
    assert.equal(new Date(timestamp as string).toISOString(), timestamp);
  }

  assert.equal(loads, 0);
});

test("wrapper normalizes liveness trailing slashes and ignores query strings", async () => {
  let loads = 0;
  const handler = createVercelHandler(async () => { loads++; throw new Error("must stay lazy"); });
  for (const url of ["/health/?probe=1", "/api/health///?probe=1"]) {
    const { res, captured } = responseCapture();
    await handler({ url }, res);
    assert.equal(captured.statusCode, 200);
    assert.equal((captured.body as { status: string }).status, "ok");
  }
  assert.equal(loads, 0);
});

test("wrapper lazily loads once and forwards the original request object", async () => {
  let loads = 0;
  const received: unknown[] = [];
  const app = (req: unknown, res: unknown) => { received.push([req, res]); return "forwarded"; };
  const handler = createVercelHandler(async () => { loads++; return app; });
  const req = { method: "POST", url: "/api/auth/login?next=%2Fhome", headers: { "content-type": "application/json" } };
  const { res } = responseCapture();

  assert.equal(await handler(req, res), "forwarded");
  assert.equal(await handler(req, res), "forwarded");
  assert.equal(loads, 1);
  assert.deepEqual(received, [[req, res], [req, res]]);
});
