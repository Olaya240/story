import assert from "node:assert/strict";
import { updatePasswordAndRevokeSessions } from "../services/passwordChangeService.js";

type Check = { name: string; run: () => void | Promise<void> };
const checks: Check[] = [];
const test = (name: string, run: Check["run"]) => checks.push({ name, run });

const account = { id: "synthetic-user", email: "synthetic@example.test" };

const createTransaction = (options: { failAudit?: boolean } = {}) => {
  const calls: Array<{ model: string; args: unknown }> = [];
  const tx = {
    user: {
      update: async ({ data }: { data: { passwordHash: string; tokenVersion: { increment: number } } }) => {
        calls.push({ model: "user", args: data });
      }
    },
    auditLog: {
      create: async () => {
        if (options.failAudit) throw new Error("synthetic audit failure");
        calls.push({ model: "auditLog", args: {} });
      }
    }
  };
  return { calls, tx: tx as never };
};

test("successful password change increments tokenVersion with the new hash", async () => {
  const { calls, tx } = createTransaction();
  await updatePasswordAndRevokeSessions(tx as never, account, "new-hash");
  assert.deepEqual(calls, [
    { model: "user", args: { passwordHash: "new-hash", tokenVersion: { increment: 1 } } },
    { model: "auditLog", args: {} }
  ]);
});

test("transaction helper propagates failure so Prisma rolls back the whole unit", async () => {
  const { calls, tx } = createTransaction({ failAudit: true });
  await assert.rejects(
    () => updatePasswordAndRevokeSessions(tx, account, "new-hash"),
    /synthetic audit failure/
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.model, "user");
});

for (const check of checks) {
  await check.run();
  process.stdout.write(`PASS ${check.name}\n`);
}
process.stdout.write(`${checks.length} focused password change checks passed.\n`);
