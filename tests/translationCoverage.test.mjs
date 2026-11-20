import test from "node:test";
import assert from "node:assert/strict";
import { translations } from "../src/utils/translations.ts";

function keyPaths(value, prefix = "") {
  if (Array.isArray(value)) return [];
  if (!value || typeof value !== "object") return [prefix];
  return Object.keys(value).flatMap((key) => keyPaths(value[key], prefix ? `${prefix}.${key}` : key));
}

function stringEntries(value, prefix = "") {
  if (Array.isArray(value)) {
    return value.flatMap((entry, index) => stringEntries(entry, `${prefix}.${index}`));
  }
  if (!value || typeof value !== "object") return [[prefix, value]];
  return Object.entries(value).flatMap(([key, entry]) => (
    stringEntries(entry, prefix ? `${prefix}.${key}` : key)
  ));
}

test("Japanese and English dictionaries expose the same translation paths", () => {
  assert.deepEqual(keyPaths(translations.ja).sort(), keyPaths(translations.en).sort());
});

test("English copy does not contain Japanese text outside the language selector", () => {
  const allowedJapanesePaths = new Set(["settings.japanese"]);
  const mixedEntries = stringEntries(translations.en).filter(([path, value]) => (
    typeof value === "string"
    && /[\u3040-\u30ff\u3400-\u9fff]/u.test(value)
    && !allowedJapanesePaths.has(path)
  ));

  assert.deepEqual(mixedEntries, []);
});

test("new Premium features have complete non-empty Japanese and English copy", () => {
  const requiredPaths = [
    ["pwaInstall", "title"],
    ["reward", "title"],
    ["timerPresets", "title"],
    ["timerPresets", "deepPomoDescription"],
    ["timerPresets", "longStudyDescription"],
    ["timerPresets", "studyProgressNotice"],
    ["study", "premiumInsights"],
    ["study", "PomoTrends"],
    ["study", "productivityPatterns"],
    ["study", "studyConsistency"],
    ["study", "periodComparison"],
    ["study", "personalRecords"],
    ["study", "timeDataUnavailable"],
    ["shop", "premiumBoostMode"],
    ["shop", "premiumAdvancedInsights"],
    ["shop", "premiumTimerPresets"],
  ];

  for (const language of ["ja", "en"]) {
    for (const [section, key] of requiredPaths) {
      assert.equal(typeof translations[language][section][key], "string");
      assert.notEqual(translations[language][section][key].trim(), "");
    }
  }
});

test("My Study Card has complete non-empty Japanese and English copy", () => {
  const requiredKeys = [
    "title",
    "createButton",
    "modalTitle",
    "PomoTime",
    "sessions",
    "streak",
    "gold",
    "appUsageUnavailable",
    "downloadImage",
    "copyImage",
    "copyText",
    "shareX",
    "shareInstagram",
    "shareLine",
    "shareApps",
    "sharePrivacy",
    "cardTitle",
    "weeklyProgress",
    "shareIntro",
    "shareClosing",
  ];

  for (const language of ["ja", "en"]) {
    for (const key of requiredKeys) {
      assert.equal(typeof translations[language].studyCard[key], "string");
      assert.notEqual(translations[language].studyCard[key].trim(), "");
    }
  }
});
