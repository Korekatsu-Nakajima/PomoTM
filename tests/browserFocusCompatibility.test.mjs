import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const files = await Promise.all([
  "../src/components/AuthModal.tsx",
  "../src/components/SettingsModal.tsx",
  "../src/hooks/useGoldTomatoes.ts",
  "../src/components/StudyCard.tsx",
].map((path) => readFile(new URL(path, import.meta.url), "utf8")));
const source = files.join("\n");

test("browser lifecycle listeners use the standard focus event", () => {
  assert.equal((source.match(/addEventListener\("focus"/g) ?? []).length, 3);
  assert.equal((source.match(/removeEventListener\("focus"/g) ?? []).length, 3);
  assert.doesNotMatch(source, /(?:add|remove)EventListener\("Pomo"/);
});

test("interactive controls retain valid Tailwind focus variants", () => {
  assert.match(source, /focus:border-emerald-500/);
  assert.match(source, /focus:border-red-400/);
  assert.match(source, /focus:border-orange-500/);
  assert.doesNotMatch(source, /Pomo:border-/);
});
