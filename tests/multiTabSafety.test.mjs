import test from "node:test";
import assert from "node:assert/strict";
import { releaseStorageLease, renewStorageLease, tryAcquireStorageLease, withExclusiveBrowserLock } from "../src/lib/browserLock.ts";

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

test("fallback lease permits only one tab owner", () => {
  const storage = new MemoryStorage();
  assert.equal(tryAcquireStorageLease(storage, "lock", "tab-a", 0, 1000), true);
  assert.equal(tryAcquireStorageLease(storage, "lock", "tab-b", 1, 1000), false);
});

test("expired lease is recoverable after a tab crash", () => {
  const storage = new MemoryStorage();
  assert.equal(tryAcquireStorageLease(storage, "lock", "tab-a", 0, 1000), true);
  assert.equal(tryAcquireStorageLease(storage, "lock", "tab-b", 1001, 1000), true);
});

test("former owner cannot release a replacement lease", () => {
  const storage = new MemoryStorage();
  tryAcquireStorageLease(storage, "lock", "tab-a", 0, 1000);
  tryAcquireStorageLease(storage, "lock", "tab-b", 1001, 1000);
  releaseStorageLease(storage, "lock", "tab-a");
  assert.equal(renewStorageLease(storage, "lock", "tab-b", 1002, 1000), true);
});

test("Web Locks path avoids the fallback storage", async () => {
  const storage = { getItem() { throw new Error("must not read"); }, setItem() { throw new Error("must not write"); }, removeItem() {} };
  let calls = 0;
  const result = await withExclusiveBrowserLock("test", async () => 42, { storage, locks: { async request(_name, callback) { calls += 1; return callback(); } } });
  assert.equal(result, 42);
  assert.equal(calls, 1);
});

test("unsupported Web Locks uses and releases the fallback lease", async () => {
  const storage = new MemoryStorage();
  const result = await withExclusiveBrowserLock("test", async () => "done", { storage, locks: null, owner: "tab-a" });
  assert.equal(result, "done");
  assert.equal(storage.values.size, 0);
});

