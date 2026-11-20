import test from "node:test";
import assert from "node:assert/strict";
import { translations } from "../src/utils/translations.ts";

function keyPaths(value, prefix = "") {
  if (Array.isArray(value)) return [];
  if (!value || typeof value !== "object") return [prefix];
  return Object.keys(value).flatMap((key) => keyPaths(value[key], prefix ? `${prefix}.${key}` : key));
}

test("Japanese and English dictionaries expose the same translation paths", () => {
  assert.deepEqual(keyPaths(translations.ja).sort(), keyPaths(translations.en).sort());
});

test("new Premium features have complete non-empty Japanese and English copy", () => {
  const requiredPaths = [
    ["timerPresets", "title"],
    ["timerPresets", "deepFocusDescription"],
    ["timerPresets", "longStudyDescription"],
    ["timerPresets", "studyProgressNotice"],
    ["study", "premiumInsights"],
    ["study", "focusTrends"],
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
    "focusTime",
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
