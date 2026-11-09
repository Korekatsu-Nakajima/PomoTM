import test from "node:test";
import assert from "node:assert/strict";
import { linkCredentialWithoutChangingUid } from "../src/lib/authLinking.ts";

test("provider linking preserves the verified existing Firebase UID", async () => {
  await linkCredentialWithoutChangingUid({ authenticatedUid: "existing-uid", authenticatedEmail: "owner@example.invalid", credentialEmail: "OWNER@example.invalid", credential: { providerId: "google.com" }, link: async () => ({ user: { uid: "existing-uid" } }) });
});

test("provider linking rejects any unexpected UID change", async () => {
  await assert.rejects(linkCredentialWithoutChangingUid({ authenticatedUid: "premium-owner", authenticatedEmail: "owner@example.invalid", credentialEmail: "owner@example.invalid", credential: {}, link: async () => ({ user: { uid: "different-user" } }) }), /changed the authenticated Firebase UID/);
});

test("provider linking rejects a different reauthenticated email before link", async () => {
  let linkCalled = false;
  await assert.rejects(linkCredentialWithoutChangingUid({ authenticatedUid: "existing-uid", authenticatedEmail: "other@example.invalid", credentialEmail: "owner@example.invalid", credential: {}, link: async () => { linkCalled = true; return { user: { uid: "existing-uid" } }; } }), /does not match/);
  assert.equal(linkCalled, false);
});

for (const code of ["auth/credential-already-in-use", "auth/account-exists-with-different-credential", "auth/popup-closed-by-user"]) {
  test(`${code} remains a non-merging failure`, async () => {
    await assert.rejects(linkCredentialWithoutChangingUid({ authenticatedUid: "existing-uid", authenticatedEmail: "owner@example.invalid", credentialEmail: "owner@example.invalid", credential: {}, link: async () => { const error = new Error(code); error.code = code; throw error; } }), new RegExp(code.replaceAll("/", "\\/")));
  });
}
