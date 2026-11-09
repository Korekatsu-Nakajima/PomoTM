import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { verifyStripeSignature } from "../workers/stripe-api/src/stripeSignature.ts";

const workerSource = await readFile(new URL("../workers/stripe-api/src/index.ts", import.meta.url), "utf8");

test("Premium routes retain their HTTP contracts", () => {
  assert.match(workerSource, /pathname === "\/checkout" && request\.method === "POST"/);
  assert.match(workerSource, /pathname === "\/premium\/cancel" && request\.method === "POST"/);
  assert.match(workerSource, /pathname === "\/premium" && request\.method === "GET"/);
});

test("Stripe webhook signature and replay guards remain present", () => {
  assert.match(workerSource, /verifyStripeSignature/);
  assert.match(workerSource, /INSERT OR IGNORE INTO stripe_webhook_events/);
  assert.match(workerSource, /stripe-signature/i);
});

async function stripeHeader(payload, secret, timestamp) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${payload}`)));
  const hex = Array.from(signature, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `t=${timestamp},v1=${hex}`;
}

test("Stripe webhook signature accepts a current valid HMAC and rejects payload tampering", async () => {
  const payload = JSON.stringify({ id: "evt_local_test", type: "customer.subscription.updated" });
  const secret = "whsec_local_test_only";
  const timestamp = Math.floor(Date.now() / 1000);
  const header = await stripeHeader(payload, secret, timestamp);
  assert.equal(await verifyStripeSignature(payload, header, secret), true);
  assert.equal(await verifyStripeSignature(`${payload} `, header, secret), false);
});

test("Stripe webhook signature rejects an expired timestamp", async () => {
  const payload = "{}";
  const secret = "whsec_local_test_only";
  const timestamp = Math.floor(Date.now() / 1000) - 301;
  assert.equal(await verifyStripeSignature(payload, await stripeHeader(payload, secret, timestamp), secret), false);
});

test("checkout and subscription ownership remain Firebase-UID based", () => {
  assert.match(workerSource, /client_reference_id/);
  assert.match(workerSource, /"metadata\[firebase_uid\]": user\.uid/);
  assert.match(workerSource, /"subscription_data\[metadata\]\[firebase_uid\]": user\.uid/);
  assert.match(workerSource, /pomotm-checkout-v1:\$\{user\.uid\}/);
});

test("Game Data revision conflict and Study idempotency contracts remain present", () => {
  assert.match(workerSource, /game_data_conflict/);
  assert.match(workerSource, /ON CONFLICT\(user_id, session_id\) DO NOTHING/);
  assert.match(workerSource, /MAX_STUDY_SESSION_BATCH = 100/);
});
