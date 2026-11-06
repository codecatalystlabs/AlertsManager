// Run with: npx tsx components/add-alert-form.test.ts
import assert from "node:assert/strict";
import {
  buildAlertPayload,
  createEmptyAlertFormValues,
} from "./add-alert-form";

for (const audience of ["public", "staff"] as const) {
  const empty = createEmptyAlertFormValues();
  assert.equal(empty.traumaDeath, "");
  for (const [traumaDeath, expected] of [
    ["yes", true],
    ["no", false],
    ["", null],
  ] as const) {
    const payload = buildAlertPayload({ ...empty, status: "Dead", traumaDeath }, audience);
    // Check the actual serialized body: false must survive, and blank must not
    // turn into a non-trauma classification.
    assert.equal(JSON.parse(JSON.stringify(payload)).isTraumaDeath, expected);
  }
  for (const status of ["Alive", "Unknown", ""]) {
    assert.equal(
      buildAlertPayload({ ...empty, status, traumaDeath: "yes" }, audience).isTraumaDeath,
      null,
      `${audience}: stale trauma classification must be cleared for ${status || "blank"} status`,
    );
  }
}

console.log("ok — trauma-death payload checks passed for public and staff forms");
