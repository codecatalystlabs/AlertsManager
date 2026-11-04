/**
 * Laboratory test requests — what the Lab Requests page and the "Request lab
 * test" action share.
 *
 * A request raised on a signal is POSTed by the API to CPHL's IRRDS, in CPHL's
 * own format. The page splits requests into
 * four tabs, and a request the lab accepted is on TWO of them: Successful, and
 * one of Pending results / Results depending on whether the lab has answered.
 *
 * Pure (no imports) so it runs under plain `node` — see lab-requests.test.ts.
 * The fetch half is lib/lab-requests-api.ts. Go twin of the tab rules:
 * services.LabViewPredicate (alertsMIS internal/services/lab_requests.go).
 */

/** The page's tabs, in display order. Keys are the API's ?view= values. */
export const LAB_VIEWS = [
	{
		key: "successful",
		label: "Successful requests",
		hint: "Requests the laboratory system accepted. Each is also on Pending results or Results.",
	},
	{
		key: "failed",
		label: "Failed",
		hint: "Requests the laboratory system has not accepted — the endpoint refused or was unreachable, no lab endpoint is configured, or it is still sending. Resend from here.",
	},
	{
		key: "pending",
		label: "Pending results",
		hint: "Accepted by the laboratory, no result back yet.",
	},
	{
		key: "results",
		label: "Results",
		hint: "Requests the laboratory has answered, newest result first.",
	},
] as const;

export type LabView = (typeof LAB_VIEWS)[number]["key"];

export const DEFAULT_LAB_VIEW: LabView = "successful";

/** The tab a ?tab= value names, or the default for anything else. */
export function parseLabView(value: string | null | undefined): LabView {
	const v = (value ?? "").trim().toLowerCase();
	return LAB_VIEWS.some((view) => view.key === v) ? (v as LabView) : DEFAULT_LAB_VIEW;
}

/** Delivery statuses, as the API stores them. */
export const LAB_DELIVERY = {
	pending: "pending",
	sent: "sent",
	failed: "failed",
	skipped: "skipped_no_config",
} as const;

/** The result vocabulary the laboratory reports in. Mirrors services.LabResult*. */
export const LAB_RESULTS = ["Positive", "Negative", "Inconclusive", "Rejected"] as const;
export type LabResult = (typeof LAB_RESULTS)[number];

/** Badge colours for a result. Positive is the one that must jump out. */
export function labResultTone(result: string | null | undefined): string {
	switch ((result ?? "").trim()) {
		case "Positive":
			return "border-red-200 bg-red-50 text-red-700";
		case "Negative":
			return "border-emerald-200 bg-emerald-50 text-emerald-700";
		case "Inconclusive":
			return "border-amber-200 bg-amber-50 text-amber-800";
		case "Rejected":
			return "border-slate-300 bg-slate-100 text-slate-700";
		default:
			return "border-gray-200 bg-gray-50 text-gray-600";
	}
}

/** The subset of a request the delivery chip depends on. */
export interface LabDeliveryState {
	deliveryStatus: string;
	attempts?: number;
	lastError?: string;
}

/**
 * The delivery state in words. "Not sent" is kept apart from "Failed": with no
 * lab endpoint configured nothing was tried, and calling that a failure sends
 * people looking for an outage that is really a missing setting.
 */
export function labDeliveryLabel(r: LabDeliveryState): string {
	switch (r.deliveryStatus) {
		case LAB_DELIVERY.sent:
			return "Sent";
		case LAB_DELIVERY.pending:
			return "Sending…";
		case LAB_DELIVERY.skipped:
			return "Not sent";
		case LAB_DELIVERY.failed: {
			const n = r.attempts ?? 0;
			return n > 1 ? `Failed (${n} attempts)` : "Failed";
		}
		default:
			return r.deliveryStatus || "Unknown";
	}
}

export function labDeliveryTone(status: string): string {
	switch (status) {
		case LAB_DELIVERY.sent:
			return "border-emerald-200 bg-emerald-50 text-emerald-700";
		case LAB_DELIVERY.pending:
			return "border-sky-200 bg-sky-50 text-sky-700";
		case LAB_DELIVERY.skipped:
			return "border-slate-300 bg-slate-100 text-slate-700";
		default:
			return "border-red-200 bg-red-50 text-red-700";
	}
}

/** Whether Resend applies: anything the lab has not accepted. */
export function canResendLabRequest(status: string): boolean {
	return status !== LAB_DELIVERY.sent;
}

// ── The request form ────────────────────────────────────────────────────────
//
// The form fills CPHL's Create Surveillance Request (IRRDS
// /api/alis/surveillance/create-request). Every field CPHL requires is either
// asked here or derived by the API; labDraftToInput mirrors the API's checks
// (services.LabRequestInput.Clean) so the person sees them before the round
// trip.

/** Specimen types. "Other" opens a free-text box. */
export const LAB_SAMPLE_TYPES = [
	"Whole blood",
	"Serum",
	"Plasma",
	"Oral swab",
	"Nasopharyngeal swab",
	"Oropharyngeal swab",
	"Lesion swab",
	"Rectal swab",
	"Stool",
	"Urine",
	"Cerebrospinal fluid (CSF)",
	"Sputum",
	"Post-mortem swab",
] as const;

export const LAB_OTHER = "Other";

/** Yes/No answers, in CPHL's spelling. */
export type LabYesNo = "" | "Yes" | "No";

/** Mirrors services.LabRequestInput's limits. */
export const LAB_LIMITS = {
	text: 255,
	sampleType: 64,
	clinicalSigns: 30,
	signLength: 128,
	notes: 2000,
} as const;

/** The form's values, before they become the API body. */
export interface LabRequestDraft {
	subDiseaseId: number | null;
	/** The requesting facility, from CPHL's register (GET /lab-facilities). */
	facilityName: string;
	facilityId: number | null;
	requesterCadre: string;
	requesterPhone: string;
	patientSurname: string;
	patientOtherNames: string;
	patientNumber: string;
	/** `date` input value, YYYY-MM-DD. */
	dateOfBirth: string;
	age: string;
	sex: string;
	residenceDistrict: string;
	residenceSubCounty: string;
	residenceVillage: string;
	clinicalSigns: string[];
	symptomOnsetDate: string;
	hospitalized: LabYesNo;
	hospitalizationDays: string;
	wardName: string;
	patientTransferred: LabYesNo;
	transferredFrom: string;
	antibioticsUsed: LabYesNo;
	antibioticsSpecify: string;
	antibioticsDuration: string;
	provisionalDiagnosis: string;
	patientStatus: "" | "Alive" | "Dead";
	sampleType: string;
	sampleTypeOther: string;
	/** `datetime-local` value. */
	collectedAt: string;
	specimenCollectedBy: string;
	labSpecimenId: string;
	clinicalNotes: string;
}

export const EMPTY_LAB_DRAFT: LabRequestDraft = {
	subDiseaseId: null,
	facilityName: "",
	facilityId: null,
	requesterCadre: "",
	requesterPhone: "",
	patientSurname: "",
	patientOtherNames: "",
	patientNumber: "",
	dateOfBirth: "",
	age: "",
	sex: "",
	residenceDistrict: "",
	residenceSubCounty: "",
	residenceVillage: "",
	clinicalSigns: [],
	symptomOnsetDate: "",
	hospitalized: "",
	hospitalizationDays: "",
	wardName: "",
	patientTransferred: "",
	transferredFrom: "",
	antibioticsUsed: "",
	antibioticsSpecify: "",
	antibioticsDuration: "",
	provisionalDiagnosis: "",
	patientStatus: "",
	sampleType: "",
	sampleTypeOther: "",
	collectedAt: "",
	specimenCollectedBy: "",
	labSpecimenId: "",
	clinicalNotes: "",
};

/** The API body a draft becomes. */
export interface LabRequestInput {
	subDiseaseId: number;
	/** CPHL's facility id; the server sends its DHIS2 code. */
	facilityId: number;
	requesterCadre?: string;
	requesterPhone?: string;
	patientSurname: string;
	patientOtherNames: string;
	patientNumber: string;
	dateOfBirth: string;
	age: string;
	sex: string;
	residenceDistrict: string;
	residenceSubCounty: string;
	residenceVillage: string;
	clinicalSigns: string[];
	symptomOnsetDate?: string;
	hospitalized: string;
	hospitalizationDays?: string;
	wardName?: string;
	patientTransferred: string;
	transferredFrom?: string;
	antibioticsUsed: string;
	antibioticsSpecify?: string;
	antibioticsDuration?: string;
	provisionalDiagnosis: string;
	patientStatus: string;
	sampleType: string;
	sampleTypeOther?: string;
	sampleCollectedAt: string;
	specimenCollectedBy: string;
	/** The label or barcode on the tube; CPHL matches results to it. */
	labSpecimenId: string;
	clinicalNotes?: string;
	requestedBy?: string;
}

/** Adds a typed item to a list, ignoring blanks and case-insensitive repeats. */
export function addLabItem(items: readonly string[], item: string): string[] {
	const t = item.trim();
	if (!t || items.some((x) => x.toLowerCase() === t.toLowerCase())) return [...items];
	return [...items, t];
}

/** The signal fields the form pre-fills from. */
export interface LabDraftSource {
	id: number;
	alertCaseName?: string | null;
	alertCaseAge?: number | null;
	alertCaseSex?: string | null;
	alertCaseDistrict?: string | null;
	alertCaseSubCounty?: string | null;
	alertCaseVillage?: string | null;
	symptoms?: string | null;
}

/**
 * Splits a name as the register writes it — surname first, the Ugandan
 * convention — into CPHL's two fields. A one-word name fills only the surname;
 * the form shows both, and a swap button, because the order is a guess.
 */
export function splitPatientName(name: string | null | undefined): { surname: string; otherNames: string } {
	const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
	return { surname: parts[0] ?? "", otherNames: parts.slice(1).join(" ") };
}

/**
 * A fresh draft pre-filled from the signal. Only what the signal actually
 * holds: the date of birth, the facility, the clinical questions and the
 * specimen are left for the person, because a guessed answer would reach the
 * laboratory looking like a recorded one.
 */
export function labDraftFromSignal(
	signal: LabDraftSource,
	{ patientNumber, collector }: { patientNumber: string; collector: string }
): LabRequestDraft {
	const { surname, otherNames } = splitPatientName(signal.alertCaseName);
	const sex = (signal.alertCaseSex ?? "").trim().toLowerCase();
	return {
		...EMPTY_LAB_DRAFT,
		patientSurname: surname,
		patientOtherNames: otherNames,
		patientNumber,
		// Intake stores an unknown age as 0, so 0 is not an age.
		age: signal.alertCaseAge && signal.alertCaseAge > 0 ? `${signal.alertCaseAge} years` : "",
		sex: sex === "male" ? "Male" : sex === "female" ? "Female" : "",
		residenceDistrict: (signal.alertCaseDistrict ?? "").trim(),
		residenceSubCounty: (signal.alertCaseSubCounty ?? "").trim(),
		residenceVillage: (signal.alertCaseVillage ?? "").trim(),
		clinicalSigns: (signal.symptoms ?? "")
			.split(",")
			.reduce<string[]>((acc, s) => addLabItem(acc, s), []),
		specimenCollectedBy: collector.trim(),
	};
}

/** YYYY-MM-DD of a local date. */
function localDate(d: Date): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * An estimated date of birth for a known age in years: the same day, that many
 * years back. Only ever filled by an explicit click — CPHL requires a date of
 * birth, and the register holds ages only.
 */
export function estimateDateOfBirth(age: string, now: Date = new Date()): string {
	const m = /^\s*(\d{1,3})\s*(y|yr|yrs|year|years)?\s*$/i.exec(age);
	if (!m) return "";
	const d = new Date(now);
	d.setFullYear(d.getFullYear() - Number(m[1]));
	return localDate(d);
}

/**
 * Turns the form into the API body, or says what is missing. Same rules the
 * server enforces (services.LabRequestInput.Clean), which are CPHL's.
 */
export function labDraftToInput(
	draft: LabRequestDraft,
	now: Date = new Date()
): { input: LabRequestInput; problems: string[] } {
	const t = (s: string) => s.trim();
	const problems: string[] = [];
	const need = (value: string, message: string) => {
		if (!value) problems.push(message);
		else if (value.length > LAB_LIMITS.text)
			problems.push(
				`Too long (at most ${LAB_LIMITS.text} characters): ${message.replace(/^(Enter|Choose) /, "").replace(/\.$/, "")}.`
			);
	};
	const today = localDate(now);
	const pastDate = (value: string, what: string) => {
		if (!value) return;
		if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) problems.push(`${what} must be a date.`);
		else if (value > today) problems.push(`${what} cannot be in the future.`);
	};

	if (!draft.subDiseaseId) problems.push("Choose the disease to test for.");
	if (!draft.facilityId) problems.push("Choose the requesting facility.");

	const patientSurname = t(draft.patientSurname);
	const patientOtherNames = t(draft.patientOtherNames);
	const patientNumber = t(draft.patientNumber);
	const age = t(draft.age);
	need(patientSurname, "Enter the patient's surname.");
	need(patientOtherNames, "Enter the patient's other names.");
	need(patientNumber, "Enter the patient number.");
	if (!draft.dateOfBirth) problems.push("Enter the date of birth.");
	pastDate(draft.dateOfBirth, "The date of birth");
	need(age, "Enter the age.");
	if (draft.sex !== "Male" && draft.sex !== "Female") problems.push("Choose the sex.");
	const residenceDistrict = t(draft.residenceDistrict);
	const residenceSubCounty = t(draft.residenceSubCounty);
	const residenceVillage = t(draft.residenceVillage);
	need(residenceDistrict, "Enter the district of residence.");
	need(residenceSubCounty, "Enter the sub-county of residence.");
	need(residenceVillage, "Enter the village of residence.");

	const clinicalSigns = draft.clinicalSigns.reduce<string[]>((acc, s) => addLabItem(acc, s), []);
	if (clinicalSigns.length === 0) problems.push("Add at least one clinical sign.");
	else if (clinicalSigns.length > LAB_LIMITS.clinicalSigns)
		problems.push(`At most ${LAB_LIMITS.clinicalSigns} clinical signs.`);
	if (clinicalSigns.some((s) => s.length > LAB_LIMITS.signLength))
		problems.push(`Each clinical sign must be at most ${LAB_LIMITS.signLength} characters.`);
	pastDate(draft.symptomOnsetDate, "The symptom onset date");

	if (!draft.hospitalized) problems.push("Say whether the patient was hospitalised.");
	const hospitalised = draft.hospitalized === "Yes";
	if (hospitalised) {
		need(t(draft.hospitalizationDays), "Enter the days in hospital.");
		need(t(draft.wardName), "Enter the ward.");
	}
	if (!draft.patientTransferred) problems.push("Say whether the patient was transferred.");
	const transferred = draft.patientTransferred === "Yes";
	if (transferred) need(t(draft.transferredFrom), "Enter the facility the patient was transferred from.");
	if (!draft.antibioticsUsed) problems.push("Say whether the patient is on antibiotics.");
	const onAntibiotics = draft.antibioticsUsed === "Yes";
	if (onAntibiotics) need(t(draft.antibioticsSpecify), "Enter the antibiotics.");
	const provisionalDiagnosis = t(draft.provisionalDiagnosis);
	need(provisionalDiagnosis, "Enter the provisional diagnosis.");
	if (draft.patientStatus !== "Alive" && draft.patientStatus !== "Dead")
		problems.push("Choose whether the patient is alive or dead.");

	const sampleTypeOther = draft.sampleType === LAB_OTHER ? t(draft.sampleTypeOther) : "";
	if (!draft.sampleType) problems.push("Choose the specimen type.");
	else if (draft.sampleType === LAB_OTHER && !sampleTypeOther) problems.push("Enter the other specimen type.");
	else if (sampleTypeOther.length > LAB_LIMITS.sampleType)
		problems.push(`The specimen type must be at most ${LAB_LIMITS.sampleType} characters.`);

	let sampleCollectedAt = "";
	if (!draft.collectedAt) problems.push("Enter when the specimen was collected.");
	else {
		const at = new Date(draft.collectedAt);
		if (Number.isNaN(at.getTime())) problems.push("The collection time is not a valid date.");
		else if (at.getTime() > now.getTime() + 10 * 60_000)
			problems.push("The specimen cannot have been collected in the future.");
		else sampleCollectedAt = at.toISOString();
	}
	const specimenCollectedBy = t(draft.specimenCollectedBy);
	need(specimenCollectedBy, "Enter who collected the specimen.");
	const labSpecimenId = t(draft.labSpecimenId);
	need(labSpecimenId, "Enter the specimen ID / barcode.");
	const notes = t(draft.clinicalNotes);
	if (notes.length > LAB_LIMITS.notes) problems.push(`Notes must be at most ${LAB_LIMITS.notes} characters.`);

	// Optional fields are left out when blank: CPHL fails an empty string.
	const optional = (key: keyof LabRequestInput, value: string) => (value ? { [key]: value } : {});
	return {
		input: {
			subDiseaseId: draft.subDiseaseId ?? 0,
			facilityId: draft.facilityId ?? 0,
			...optional("requesterCadre", t(draft.requesterCadre)),
			...optional("requesterPhone", t(draft.requesterPhone)),
			patientSurname,
			patientOtherNames,
			patientNumber,
			dateOfBirth: draft.dateOfBirth,
			age,
			sex: draft.sex,
			residenceDistrict,
			residenceSubCounty,
			residenceVillage,
			clinicalSigns,
			...optional("symptomOnsetDate", draft.symptomOnsetDate),
			hospitalized: draft.hospitalized,
			...(hospitalised
				? { hospitalizationDays: t(draft.hospitalizationDays), wardName: t(draft.wardName) }
				: {}),
			patientTransferred: draft.patientTransferred,
			...(transferred ? { transferredFrom: t(draft.transferredFrom) } : {}),
			antibioticsUsed: draft.antibioticsUsed,
			...(onAntibiotics
				? {
						antibioticsSpecify: t(draft.antibioticsSpecify),
						...optional("antibioticsDuration", t(draft.antibioticsDuration)),
					}
				: {}),
			provisionalDiagnosis,
			patientStatus: draft.patientStatus,
			sampleType: draft.sampleType,
			...optional("sampleTypeOther", sampleTypeOther),
			sampleCollectedAt,
			specimenCollectedBy,
			labSpecimenId,
			...optional("clinicalNotes", notes),
		} as LabRequestInput,
		problems,
	};
}

/**
 * The lab_specimen_id of each specimen in a payload sent to CPHL, as sent
 * ("" where a specimen carried none). Empty when the payload has no specimens.
 */
export function labPayloadSpecimenIds(payload: unknown): string[] {
	const specimens = (payload as { specimens?: unknown } | null)?.specimens;
	if (!Array.isArray(specimens)) return [];
	return specimens.map((s) => {
		const id = (s as { lab_specimen_id?: unknown } | null)?.lab_specimen_id;
		return typeof id === "string" ? id : "";
	});
}

/** Pretty-prints a lab's raw answer when it is JSON; otherwise returns it as is. */
export function prettyLabResponse(raw: string): string {
	try {
		return JSON.stringify(JSON.parse(raw), null, 2);
	} catch {
		return raw;
	}
}
