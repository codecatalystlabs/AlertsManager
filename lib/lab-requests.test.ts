/**
 * Tests for the Lab Requests helpers. No test runner is configured in this
 * repo, so this is a self-contained, assertion-based script:
 *
 *   node --experimental-strip-types lib/lab-requests.test.ts
 *
 * It exits non-zero on the first failed assertion.
 *
 * The form's checks mirror services.LabRequestInput.Clean on the server (which
 * are CPHL's create-request rules), and
 * the tab keys mirror services.LabViews. The Go side is the guard; this pins
 * the copy the person sees before the round trip.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
	EMPTY_LAB_DRAFT,
	LAB_OTHER,
	LAB_RESULTS,
	LAB_VIEWS,
	addLabItem,
	canResendLabRequest,
	estimateDateOfBirth,
	labDeliveryLabel,
	labDraftFromSignal,
	labDraftToInput,
	labPayloadSpecimenIds,
	parseLabView,
	prettyLabResponse,
	splitPatientName,
	type LabRequestDraft,
} from "./lab-requests.ts";

let passed = 0;
function check(name: string, actual: unknown, expected: unknown): void {
	const a = JSON.stringify(actual);
	const e = JSON.stringify(expected);
	if (a !== e) {
		console.error(`FAIL: ${name}\n  expected: ${e}\n  actual:   ${a}`);
		process.exit(1);
	}
	passed += 1;
}

// ── tabs ──
check("no tab param opens Successful", parseLabView(null), "successful");
check("tab param is case-insensitive", parseLabView(" Results "), "results");
check("an unknown tab falls back", parseLabView("everything"), "successful");

const goSource = readFileSync(
	resolve(dirname(fileURLToPath(import.meta.url)), "../../alertsMIS/backend/internal/services/lab_requests.go"),
	"utf8"
);
const goViews = [...goSource.matchAll(/LabView\w+\s+=\s+"(\w+)"/g)].map((m) => m[1]);
check("tab keys match the API's views", LAB_VIEWS.map((v) => v.key), goViews);
const goResults = [...goSource.matchAll(/LabResult\w+\s+=\s+"(\w+)"/g)].map((m) => m[1]);
check("result vocabulary matches the API's", [...LAB_RESULTS], goResults);

// ── delivery ──
check("sent reads as sent", labDeliveryLabel({ deliveryStatus: "sent" }), "Sent");
check("no endpoint is 'Not sent', not a failure", labDeliveryLabel({ deliveryStatus: "skipped_no_config" }), "Not sent");
check("retries are counted", labDeliveryLabel({ deliveryStatus: "failed", attempts: 3 }), "Failed (3 attempts)");
check("a single failure is just Failed", labDeliveryLabel({ deliveryStatus: "failed", attempts: 1 }), "Failed");
check("only an accepted request cannot be resent", canResendLabRequest("sent"), false);
check("a skipped request can be resent", canResendLabRequest("skipped_no_config"), true);
check("a stuck pending request can be resent", canResendLabRequest("pending"), true);

// ── lists ──
check("adds an item", addLabItem([], " Fever "), ["Fever"]);
check("ignores a case-insensitive repeat", addLabItem(["Fever"], "fever"), ["Fever"]);
check("ignores a blank", addLabItem(["A"], "   "), ["A"]);

// ── pre-fill ──
check("surname first", splitPatientName(" Nakato  Sarah Jane "), { surname: "Nakato", otherNames: "Sarah Jane" });
check("one-word name", splitPatientName("Nakato"), { surname: "Nakato", otherNames: "" });
const seeded = labDraftFromSignal(
	{
		id: 42,
		alertCaseName: "Nakato Sarah",
		alertCaseAge: 32,
		alertCaseSex: "female",
		alertCaseDistrict: "Mbarara City",
		alertCaseSubCounty: "Kakoba",
		alertCaseVillage: "Kakoba Ward",
		symptoms: "Fever (≥38°C), Bleeding, , fever (≥38°c)",
	},
	{ patientNumber: "ALT042", collector: " Dr. Nakato " }
);
check("age gets a unit", seeded.age, "32 years");
check("sex folds onto CPHL's spelling", seeded.sex, "Female");
check("symptoms become signs", seeded.clinicalSigns, ["Fever (≥38°C)", "Bleeding"]);
check("the signal code is the patient number", seeded.patientNumber, "ALT042");
check("nothing guessed: no date of birth", seeded.dateOfBirth, "");
check("nothing guessed: no clinical answers", [seeded.hospitalized, seeded.patientStatus], ["", ""]);
check("an unknown age (0) is no age", labDraftFromSignal({ id: 1, alertCaseAge: 0 }, { patientNumber: "", collector: "" }).age, "");

// ── date of birth estimate ──
const now = new Date("2026-10-28T10:00:00Z");
check("estimate from a bare number", estimateDateOfBirth("32", now), "1994-10-28");
check("estimate from years", estimateDateOfBirth("32 years", now), "1994-10-28");
check("no estimate from months", estimateDateOfBirth("8 months", now), "");

// ── the form ──
// A `datetime-local` value is local time; build one an hour before `now` in
// whatever zone this runs in.
const hourAgo = new Date(now.getTime() - 3_600_000);
const pad = (n: number) => String(n).padStart(2, "0");
const hourAgoLocal = `${hourAgo.getFullYear()}-${pad(hourAgo.getMonth() + 1)}-${pad(hourAgo.getDate())}T${pad(hourAgo.getHours())}:${pad(hourAgo.getMinutes())}`;
const complete: LabRequestDraft = {
	...seeded,
	subDiseaseId: 2,
	facilityName: "2nd DIV Military Hospital(Makenke)",
	facilityId: 3189,
	dateOfBirth: "1994-03-15",
	hospitalized: "No",
	hospitalizationDays: "4",
	patientTransferred: "No",
	antibioticsUsed: "Yes",
	antibioticsSpecify: " Ciprofloxacin ",
	provisionalDiagnosis: "Suspected Ebola",
	patientStatus: "Alive",
	sampleType: "Whole blood",
	collectedAt: hourAgoLocal,
	labSpecimenId: " MBR-EVD-0042 ",
};

const empty = labDraftToInput(EMPTY_LAB_DRAFT, now);
check("an empty form names every required field", empty.problems.length, 21);
check("the specimen ID is required", empty.problems.includes("Enter the specimen ID / barcode."), true);

const ok = labDraftToInput(complete, now);
check("a complete form has no problems", ok.problems, []);
check("collection time is sent as ISO", ok.input.sampleCollectedAt, hourAgo.toISOString().replace(/:\d{2}\.\d{3}Z$/, ":00.000Z"));
check("the specimen ID is sent, trimmed", ok.input.labSpecimenId, "MBR-EVD-0042");
check("a No drops its follow-up", "hospitalizationDays" in ok.input, false);
check("a Yes keeps its follow-up, trimmed", ok.input.antibioticsSpecify, "Ciprofloxacin");
check("blank optional fields are left out, not sent empty", Object.values(ok.input).includes(""), false);

const yes = labDraftToInput({ ...complete, hospitalized: "Yes", hospitalizationDays: "", patientTransferred: "Yes" }, now);
check("each Yes needs its follow-up", yes.problems, [
	"Enter the days in hospital.",
	"Enter the ward.",
	"Enter the facility the patient was transferred from.",
]);

const other = labDraftToInput({ ...complete, sampleType: LAB_OTHER, sampleTypeOther: " Bone marrow " }, now);
check("'Other' sends the typed specimen", [other.input.sampleType, other.input.sampleTypeOther], [LAB_OTHER, "Bone marrow"]);
const otherBlank = labDraftToInput({ ...complete, sampleType: LAB_OTHER }, now);
check("'Other' with nothing typed is missing", otherBlank.problems, ["Enter the other specimen type."]);

const future = labDraftToInput(
	{ ...complete, collectedAt: "2099-01-01T00:00", dateOfBirth: "2099-01-01" },
	now
);
check("future dates are refused", future.problems, [
	"The date of birth cannot be in the future.",
	"The specimen cannot have been collected in the future.",
]);

// ── what was sent ──
check("specimen ids read from the payload", labPayloadSpecimenIds({ specimens: [{ lab_specimen_id: "MBR-EVD-0042" }, {}] }), ["MBR-EVD-0042", ""]);
check("no specimens, no ids", labPayloadSpecimenIds({ sub_disease_id: 2 }), []);
check("a non-object payload has no ids", labPayloadSpecimenIds("broken"), []);
check("a JSON answer is pretty-printed", prettyLabResponse('{"success":true}'), '{\n  "success": true\n}');
check("a non-JSON answer is kept as is", prettyLabResponse("<html>502</html>"), "<html>502</html>");

console.log(`lab-requests.test.ts: ${passed} checks passed`);
