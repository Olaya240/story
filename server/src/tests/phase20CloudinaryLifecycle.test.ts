/**
 * phase20CloudinaryLifecycle.test.ts
 *
 * Isolated integration test for Phase 20: Cloudinary lifecycle verification
 * using the explicitly approved disposable test account (octgt2qd).
 *
 * Safety Tripwires:
 * 1. Strictly asserts CLOUDINARY_CLOUD_NAME !== "dmnfvyrz" (historical cloud).
 * 2. Strictly asserts CLOUDINARY_CLOUD_NAME === "octgt2qd" (approved disposable cloud).
 * 3. Never logs or prints API secrets or keys.
 * 4. All uploaded test assets are immediately destroyed and verified absent.
 */

import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Load the isolated disposable environment file BEFORE any module imports
const envPath = path.resolve(__dirname, "../../.env.phase20");
dotenv.config({ path: envPath });

// 2. Strict Safety Tripwires
const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

if (!cloudName || !apiKey || !apiSecret) {
  throw new Error("FAIL: Disposable Cloudinary credentials are not configured in server/.env.phase20");
}

if (cloudName.toLowerCase() === "dmnfvyrz") {
  throw new Error("FATAL SAFETY TRIPWIRE: Historical cloud name 'dmnfvyrz' detected. Execution aborted.");
}

if (cloudName.toLowerCase() !== "octgt2qd") {
  throw new Error(`FATAL SAFETY TRIPWIRE: Cloud name is '${cloudName}', expected disposable account 'octgt2qd'. Execution aborted.`);
}

// 3. Import Cloudinary and configure it explicitly
const { v2: cloudinary } = await import("cloudinary");
cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
  secure: true
});

// 4. Compensate for local system clock skew against Cloudinary NTP server time
// (prevents Cloudinary API from rejecting signatures as "Stale request" when local Windows clock has a UTC offset)
try {
  const pingRes = await fetch("https://api.cloudinary.com");
  const serverDateStr = pingRes.headers.get("date");
  if (serverDateStr) {
    const serverTimeSec = Math.floor(new Date(serverDateStr).getTime() / 1000);
    const localTimeSec = Math.floor(Date.now() / 1000);
    const skewSec = serverTimeSec - localTimeSec;
    if (Math.abs(skewSec) > 30) {
      (cloudinary.utils as any).timestamp = () => Math.floor(Date.now() / 1000) + skewSec;
      process.stdout.write(`[TimeSync] Compensated local clock skew by ${skewSec}s on cloudinary.utils.timestamp.\n`);
    }
  }
} catch {
  // Proceed with system time if fetch fails
}

// 5. Dynamically import uploadService
const { uploadToCloudinary, deleteFromCloudinary } = await import("../services/uploadService.js");
const { ApiError } = await import("../middlewares/error.js");

type Check = { name: string; run: () => Promise<void> };
const checks: Check[] = [];
const testCase = (name: string, run: Check["run"]) => checks.push({ name, run });

// Minimal 1x1 valid PNG image buffer
const sample1x1Png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64"
);

let uploadedPublicId = "";

// ── Test 1: Upload synthetic image asset ──────────────────────────────────────
testCase("[Phase 20] Upload synthetic PNG asset to disposable Cloudinary account", async () => {
  const result = await uploadToCloudinary(
    sample1x1Png,
    "phase20-disposable-probe.png",
    "image/png"
  );

  // Capture publicId immediately after upload returns, before any assertion that
  // could throw. This ensures the run() finally block can reach the exact asset
  // created by this run for emergency cleanup even if a later assertion fails.
  // If result.publicId is falsy the assignment produces "" (falsy), and the
  // finally guard `if (!uploadedPublicId)` will still skip cleanup correctly.
  uploadedPublicId = result.publicId;

  assert.ok(result.publicId, "Expected valid publicId");
  assert.ok(result.publicId.startsWith("story-connect/images/"), `Expected publicId to start with story-connect/images/, got ${result.publicId}`);
  assert.ok(result.fileUrl.startsWith(`https://res.cloudinary.com/${cloudName}/`), `Expected secure_url to target cloud ${cloudName}`);
  assert.equal(result.resourceType, "image", "Expected resourceType to be image");
  assert.equal(result.fileType, "Image", "Expected fileType to be Image");
  assert.equal(result.format, "png", "Expected format to be png");
  assert.ok(result.size > 0, "Expected positive asset byte size");
});

// ── Test 2: Verify asset exists on Cloudinary ─────────────────────────────────
testCase("[Phase 20] Verify uploaded asset exists remotely via Admin API", async () => {
  assert.ok(uploadedPublicId, "No publicId available from previous step");

  const remote = await cloudinary.api.resource(uploadedPublicId, { resource_type: "image" });
  assert.equal(remote.public_id, uploadedPublicId, "Remote public_id must match uploaded identifier");
  assert.equal(remote.format, "png", "Remote format must match png");
  assert.ok(remote.bytes > 0, "Remote byte count must be positive");
});

// ── Test 3: Delete asset via deleteFromCloudinary ─────────────────────────────
testCase("[Phase 20] Delete synthetic asset via uploadService.deleteFromCloudinary", async () => {
  assert.ok(uploadedPublicId, "No publicId available to delete");

  await deleteFromCloudinary(uploadedPublicId, "image");
});

// ── Test 4: Confirm asset is completely gone from Cloudinary ──────────────────
testCase("[Phase 20] Confirm deleted asset is absent (404) via Admin API", async () => {
  assert.ok(uploadedPublicId, "No publicId available to verify deletion");

  let notFound = false;
  try {
    await cloudinary.api.resource(uploadedPublicId, { resource_type: "image" });
  } catch (err: any) {
    if (err?.error?.http_code === 404 || err?.http_code === 404) {
      notFound = true;
    } else {
      throw err;
    }
  }

  assert.ok(notFound, `Asset ${uploadedPublicId} should no longer exist remotely after deletion`);
});

// ── Test 5: Verify double-delete handling (idempotent / not-found) ────────────
testCase("[Phase 20] Verify double-delete does not throw error (idempotent handling)", async () => {
  assert.ok(uploadedPublicId, "No publicId available to test double-delete");

  await deleteFromCloudinary(uploadedPublicId, "image");
});

// ── Test 6: Verify missing metadata guard (409 Conflict) ──────────────────────
testCase("[Phase 20] Verify deleteFromCloudinary rejects missing metadata with 409", async () => {
  let threw409 = false;
  try {
    await deleteFromCloudinary("", "image");
  } catch (err: any) {
    if (err instanceof ApiError && err.statusCode === 409) {
      threw409 = true;
    }
  }
  assert.ok(threw409, "Expected 409 ApiError when publicId is empty");

  let threw409MissingType = false;
  try {
    await deleteFromCloudinary("some-id", undefined as any);
  } catch (err: any) {
    if (err instanceof ApiError && err.statusCode === 409) {
      threw409MissingType = true;
    }
  }
  assert.ok(threw409MissingType, "Expected 409 ApiError when resourceType is missing");
});

// ── Run all checks ────────────────────────────────────────────────────────────
async function run() {
  process.stdout.write("========================================================\n");
  process.stdout.write(`Story Connect — Phase 20 Cloudinary Lifecycle Suite\n`);
  process.stdout.write(`Target Cloud: ${cloudName} (Verified Disposable)\n`);
  process.stdout.write("========================================================\n\n");

  let passed = 0;
  let failed = 0;
  // Two separate flags — intentionally decoupled:
  //
  // deletionCallSucceeded: true when check index 2 (deleteFromCloudinary) resolves
  //   without throwing. deleteFromCloudinary resolves ONLY when Cloudinary's upload
  //   API responds "ok" or "not found" — both confirm the asset is absent per the
  //   upload endpoint. Does NOT constitute independent verification.
  //
  // absenceVerified: true when check index 3 (Admin API 404 check) passes — i.e.
  //   a separate Cloudinary Admin API call independently confirmed the asset is absent.
  //
  // Tracking them separately lets the finally block emit accurate diagnostic messages
  // instead of treating a transient Admin API error as a confirmed deletion.
  let deletionCallSucceeded = false;
  let absenceVerified = false;
  let cleanupFailed = false;

  try {
    for (let i = 0; i < checks.length; i++) {
      const check = checks[i]!;
      let checkPassed = false;
      try {
        await check.run();
        checkPassed = true;
        passed++;
        process.stdout.write(`PASS ${check.name}\n`);
      } catch (err: any) {
        failed++;
        const detail = err?.message || (typeof err === "object" ? JSON.stringify(err) : String(err));
        process.stdout.write(`FAIL ${check.name}: ${detail}\n`);
      }
      if (i === 2 && checkPassed) deletionCallSucceeded = true;
      if (i === 3 && checkPassed) absenceVerified = true;
    }
  } finally {
    if (!uploadedPublicId) {
      // Test 1 never set a publicId (upload failed before all assertions passed).
      // Nothing was confirmed uploaded to this run; nothing to clean up.
    } else if (absenceVerified) {
      // The independent Admin API check (Test 4) confirmed 404 — asset is definitively
      // absent. No cleanup needed and no additional log emitted to avoid double-reporting.
    } else if (deletionCallSucceeded) {
      // deleteFromCloudinary resolved (Cloudinary responded "ok" or "not found") but
      // the independent Admin API absence check (Test 4) did not pass.
      // This is consistent with Cloudinary eventual-consistency lag or a transient API
      // error on the Admin endpoint. We cannot claim the asset is present or absent
      // based solely on the Admin API failure; report as inconclusive.
      // Do NOT run emergency cleanup: the upload API already confirmed the deletion.
      process.stdout.write(
        `[Cleanup] WARNING: Deletion call succeeded (provider responded ok/not-found) but ` +
        `independent Admin API absence verification did not pass. ` +
        `Verification is inconclusive — consistent with eventual-consistency lag or ` +
        `a transient Admin API error. No emergency cleanup attempted.\n`
      );
    } else {
      // uploadedPublicId is set but deleteFromCloudinary did not succeed (threw 503 or
      // network error). The asset may still exist on Cloudinary. Attempt emergency cleanup.
      process.stdout.write(
        `[Cleanup] Deletion test did not succeed — attempting emergency cleanup for: ${uploadedPublicId}\n`
      );
      try {
        await deleteFromCloudinary(uploadedPublicId, "image");
        // deleteFromCloudinary resolves only when Cloudinary responds "ok" or "not found";
        // both responses confirm the asset is absent on the remote.
        process.stdout.write(
          `[Cleanup] Emergency deletion confirmed by provider (ok or not-found): ${uploadedPublicId}\n`
        );
      } catch (cleanupErr: any) {
        cleanupFailed = true;
        process.stdout.write(
          `[Cleanup] ERROR: Emergency deletion failed — asset may remain on ${cloudName}: ${cleanupErr?.message}\n`
        );
      }
    }
  }

  process.stdout.write(
    `\nTotal: ${checks.length}, Passed: ${passed}, Failed: ${failed}${cleanupFailed ? ", Cleanup: FAILED" : ""}\n`
  );
  if (failed > 0 || cleanupFailed) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
