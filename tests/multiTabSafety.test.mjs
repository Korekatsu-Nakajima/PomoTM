import test from "node:test";
import assert from "node:assert/strict";
import { releaseStorageLease, renewStorageLease, tryAcquireStorageLease, withExclusiveBrowserLock } from "../src/lib/browserLock.ts";

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

test("legacy lease helper rejects a second owner in sequential storage access", () => {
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
  let calls = 0;
  const result = await withExclusiveBrowserLock("test", async () => 42, { locks: { async request(_name, callback) { calls += 1; return callback(); } } });
  assert.equal(result, 42);
  assert.equal(calls, 1);
});

test("unsupported Web Locks fails closed before protected mutation", async () => {
  let executed = false;
  await assert.rejects(withExclusiveBrowserLock("test", async () => {
    executed = true;
    return "done";
  }, { locks: null }), /Web Locks API is required/);
  assert.equal(executed, false);
});

test("Web Locks serialization prevents an old writer from overlapping a replacement", async () => {
  let tail = Promise.resolve();
  const locks = {
    request(_name, callback) {
      const result = tail.then(callback);
      tail = result.then(() => undefined, () => undefined);
      return result;
    },
  };
  let active = 0;
  let maxActive = 0;
  let releaseFirst;
  const first = withExclusiveBrowserLock("test", async () => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    await new Promise((resolve) => { releaseFirst = resolve; });
    active -= 1;
  }, { locks });
  const second = withExclusiveBrowserLock("test", async () => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    active -= 1;
  }, { locks });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(active, 1);
  releaseFirst();
  await Promise.all([first, second]);
  assert.equal(maxActive, 1);
});
