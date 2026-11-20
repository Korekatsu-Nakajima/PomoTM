import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const studyPageSource = readFileSync(
  new URL("../src/app/(runtime)/@study/study/page.tsx", import.meta.url),
  "utf8",
);
const premiumStudyReportSource = readFileSync(
  new URL("../src/components/PremiumStudyReport.tsx", import.meta.url),
  "utf8",
);

test("Study Report width boundaries can shrink without clipping the page", () => {
  assert.match(studyPageSource, /h-\[100dvh\] min-w-0 max-w-full overflow-y-auto/);
  assert.match(
    premiumStudyReportSource,
    /w-full min-w-0 max-w-full rounded-3xl border border-emerald-200/,
  );
  assert.doesNotMatch(studyPageSource, /overflow-x-hidden/);
});

test("Productivity graphs contain wide chart content inside shrinkable grid tracks", () => {
  assert.match(
    premiumStudyReportSource,
    /grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-\[minmax\(0,1fr\)_minmax\(0,1fr\)\]/,
  );
  assert.match(
    premiumStudyReportSource,
    /w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-2xl/,
  );
  assert.match(
    premiumStudyReportSource,
    /flex h-32 min-w-\[28rem\] items-end gap-1 sm:min-w-\[32rem\]/,
  );
});
