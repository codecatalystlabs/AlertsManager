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

// Person affected: occupation and history of travel.
for (const audience of ["public", "staff"] as const) {
  const empty = createEmptyAlertFormValues();
  assert.equal(empty.caseOccupation, "");
  assert.equal(empty.historyOfTravel, "");
  assert.equal(empty.travelDetails, "");

  const body = (values: Partial<typeof empty>) =>
    JSON.parse(JSON.stringify(buildAlertPayload({ ...empty, ...values }, audience)));

  const yes = body({
    caseOccupation: "  Trader ",
    historyOfTravel: "yes",
    travelDetails: " Goma, DRC, 2–9 December ",
  });
  assert.equal(yes.alertCaseOccupation, "Trader");
  assert.equal(yes.alertCaseHistoryOfTravel, "Yes");
  assert.equal(yes.alertCaseTravelDetails, "Goma, DRC, 2–9 December");

  // Details typed and then answered "No" (or cleared) are not sent.
  const no = body({ historyOfTravel: "no", travelDetails: "Goma" });
  assert.equal(no.alertCaseHistoryOfTravel, "No");
  assert.equal(no.alertCaseTravelDetails, "");

  // Unanswered is null, never "No": not asking is not a negative answer.
  const unanswered = body({ travelDetails: "Goma" });
  assert.equal(unanswered.alertCaseHistoryOfTravel, null);
  assert.equal(unanswered.alertCaseTravelDetails, "");
  assert.equal(unanswered.alertCaseOccupation, "");
}

console.log("ok — trauma-death and person-affected payload checks passed for public and staff forms");
