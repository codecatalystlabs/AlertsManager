"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import hotToast from "react-hot-toast";
import { altCode } from "@/lib/alt-code";
import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import {
	RISK_LIKELIHOODS, RISK_IMPACTS, RISK_TIERS,
	deriveMatrixLevel, normalizeRiskLevel, riskWorksheetComplete,
	RISK_ACTION_RESPONSE_OPTIONS, RISK_ACTION_RESPOND,
	parseRiskActions, riskActionPrimary, riskActionsNeedFacility,
} from "@/lib/alert-risk";
import {
	EMPTY_RRT_PERSON, formatRrtMembers, formatRrtPerson,
	parseRrtMembers, parseRrtPerson, type RrtPerson,
} from "@/lib/rrt-team";
import { usePoeRecord } from "@/hooks/use-poesgo";
import { isPoesgoSignal } from "@/lib/poesgo";

const API_BASE_URL = getClientApiBaseUrl();

type Answers = { severe?: boolean; spread?: boolean; control?: boolean };

/** The worksheet fields — optional, and measured rather than enforced. */
type Worksheet = {
	likelihood: string;
	impact: string;
	hazardNote: string;
	exposureNote: string;
	contextNote: string;
};

/**
 * A member row keeps a stable id: keying the inputs by array index makes React
 * reuse the removed row's DOM, so deleting the middle member moves the cursor
 * and the value of the one below it.
 */
type MemberRow = RrtPerson & { id: number };

let nextMemberId = 1;
const blankMember = (): MemberRow => ({ ...EMPTY_RRT_PERSON, id: nextMemberId++ });

const EMPTY_WORKSHEET: Worksheet = {
	likelihood: "",
	impact: "",
	hazardNote: "",
	exposureNote: "",
	contextNote: "",
};

const WORKSHEET_KEYS = Object.keys(EMPTY_WORKSHEET) as (keyof Worksheet)[];

export interface RiskAssessmentFormOptions {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	alertId: number | null;
	current?: {
		riskSevere?: boolean | null;
		riskSpread?: boolean | null;
		riskControl?: boolean | null;
		riskLevel?: string | null;
		riskLikelihood?: string | null;
		riskImpact?: string | null;
		riskHazardNote?: string | null;
		riskExposureNote?: string | null;
		riskContextNote?: string | null;
		riskTeamLead?: string | null;
		riskTeamMembers?: string | null;
		riskActionTaken?: string | null;
		riskEvacuationFacility?: string | null;
		riskEvacuationFacilityUid?: string | null;
		/** The alert's own district, used to seed the evacuation picker. */
		alertCaseDistrict?: string | null;
		/** How the signal came in. One sent by poesGo carries the POE officer's
		 *  own view of the risk, offered here as a starting point. */
		alertFrom?: string | null;
	};
	onAssessed?: () => void;
}

/** Owns the risk worksheet, field-team prefill, and assessment submission. */
export function useRiskAssessmentForm({
	open,
	onOpenChange,
	alertId,
	current,
	onAssessed,
}: RiskAssessmentFormOptions) {
	const [answers, setAnswers] = useState<Answers>({});
	const [sheet, setSheet] = useState<Worksheet>(EMPTY_WORKSHEET);
	// The RRT is structured here and flattened on save — see lib/rrt-team.ts
	// for the encoding and why it stays in the two existing text columns.
	const [lead, setLead] = useState<RrtPerson>(EMPTY_RRT_PERSON);
	// "What action have you taken?" — the last question on the form, in two
	// levels: ONE stance, and (under Respond only) any number of the sub-actions
	// saying how that response was mounted. Held apart so choosing a stance that
	// is not a response cannot leave orphaned sub-actions behind.
	const [stance, setStance] = useState("");
	const [subActions, setSubActions] = useState<string[]>([]);
	const [evacFacility, setEvacFacility] = useState("");
	const [evacFacilityUid, setEvacFacilityUid] = useState("");
	const [members, setMembers] = useState<MemberRow[]>([blankMember()]);

	const setMember = useCallback((id: number, patch: Partial<RrtPerson>) => {
		setMembers((rows) =>
			rows.map((row) => (row.id === id ? { ...row, ...patch } : row))
		);
	}, []);
	// Removing the last row leaves a blank one behind rather than an empty
	// section with no way back to an input.
	const removeMember = useCallback((id: number) => {
		setMembers((rows) => {
			const left = rows.filter((row) => row.id !== id);
			return left.length > 0 ? left : [blankMember()];
		});
	}, []);
	const addMember = useCallback(
		() => setMembers((rows) => [...rows, blankMember()]),
		[]
	);
	const [note, setNote] = useState("");
	const [saving, setSaving] = useState(false);
	// Once the assessor has typed or chosen anything, a POE pre-fill that
	// arrives late must not write over it.
	const sheetTouched = useRef(false);
	const setField = (key: keyof Worksheet, value: string) => {
		sheetTouched.current = true;
		setSheet((prev) => ({ ...prev, [key]: value }));
	};

	// A signal poesGo sent carries the POE officer's likelihood, impact and
	// three notes. They are offered on a FIRST assessment only: a re-assessment
	// starts from what the district itself recorded.
	const firstAssessment = !normalizeRiskLevel(current?.riskLevel);
	const offerPoeView = open && firstAssessment && isPoesgoSignal(current?.alertFrom);
	const { record: poeRecord } = usePoeRecord(offerPoeView ? alertId : null);
	// What was actually placed in the form, so each field can say whether it
	// still holds the officer's value.
	const [poeFill, setPoeFill] = useState<Partial<Worksheet> | null>(null);

	// Re-seed each time the dialog opens so a re-assessment starts from the
	// recorded answers rather than the previous alert's.
	useEffect(() => {
		if (!open) return;
		setAnswers({
			severe: current?.riskSevere ?? undefined,
			spread: current?.riskSpread ?? undefined,
			control: current?.riskControl ?? undefined,
		});
		setNote("");
		sheetTouched.current = false;
		setPoeFill(null);
		setSheet({
			likelihood: current?.riskLikelihood ?? "",
			impact: current?.riskImpact ?? "",
			hazardNote: current?.riskHazardNote ?? "",
			exposureNote: current?.riskExposureNote ?? "",
			contextNote: current?.riskContextNote ?? "",
		});
		// Seeded from the stored column. Rows written before the question became
		// two-level can carry a bare "EMS Evacuation" with no stance; those adopt
		// Respond, because that is what a sub-action already meant. Without the
		// heal the checkboxes would not render and a re-assessment would silently
		// drop the evacuation it inherited.
		const stored = parseRiskActions(current?.riskActionTaken);
		const storedSubs = stored.filter((a) =>
			(RISK_ACTION_RESPONSE_OPTIONS as readonly string[]).includes(a)
		);
		setStance(
			riskActionPrimary(stored) ||
			(storedSubs.length > 0 ? RISK_ACTION_RESPOND : "")
		);
		setSubActions(storedSubs);
		setEvacFacility(current?.riskEvacuationFacility ?? "");
		setEvacFacilityUid(current?.riskEvacuationFacilityUid ?? "");
		setLead(parseRrtPerson(current?.riskTeamLead));
		setMembers(
			parseRrtMembers(current?.riskTeamMembers).map((person) => ({
				...person,
				id: nextMemberId++,
			}))
		);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, current?.riskSevere, current?.riskSpread, current?.riskControl]);

	// Place the POE officer's view in the form once it has loaded, into fields
	// that are still empty and only while the assessor has not started.
	const poeView = offerPoeView ? poeRecord?.riskView : null;
	useEffect(() => {
		if (!poeView || poeFill || sheetTouched.current) return;
		const offered: Partial<Worksheet> = {};
		for (const key of WORKSHEET_KEYS) {
			const value = (poeView[key] ?? "").trim();
			if (value) offered[key] = value;
		}
		// A band this form does not list would leave its select blank and
		// the marker lying, so it is dropped.
		if (offered.likelihood && !RISK_LIKELIHOODS.some((l) => l.value === offered.likelihood)) {
			delete offered.likelihood;
		}
		if (offered.impact && !RISK_IMPACTS.some((i) => i.value === offered.impact)) {
			delete offered.impact;
		}
		if (Object.keys(offered).length === 0) return;
		setSheet((prev) => {
			const next = { ...prev };
			for (const key of WORKSHEET_KEYS) {
				if (!prev[key] && offered[key]) next[key] = offered[key] as string;
			}
			return next;
		});
		setPoeFill(offered);
	}, [poeView, poeFill]);

	const fromPoe = (key: keyof Worksheet) =>
		Boolean(poeFill?.[key]) && sheet[key] === poeFill?.[key];
	const anyFromPoe = WORKSHEET_KEYS.some(fromPoe);
	const clearPoeFill = useCallback(() => {
		setSheet((prev) => {
			const next = { ...prev };
			for (const key of WORKSHEET_KEYS) {
				if (poeFill?.[key] && prev[key] === poeFill[key]) next[key] = "";
			}
			return next;
		});
		setPoeFill(null);
		sheetTouched.current = true;
		// The button goes with the notice; keep the keyboard in the form.
		requestAnimationFrame(() => document.getElementById(`risk-${RISK_TIERS[0].key}`)?.focus());
	}, [poeFill]);

	// With the algorithm questions hidden, the MATRIX carries the level: both
	// bands together, and the server derives the same level from the same grid.
	const level = useMemo(
		() => deriveMatrixLevel(sheet.likelihood, sheet.impact),
		[sheet.likelihood, sheet.impact]
	);

	// A half-placed event has no level — preview nothing and save nothing until
	// both bands are chosen, rather than guessing at the missing axis.
	const complete = level !== null;

	// Sub-actions only count under Respond — the server refuses them under any
	// other stance, so the form must not send what a stale checkbox left behind.
	const responding = stance === RISK_ACTION_RESPOND;
	const actions = useMemo(
		() =>
			parseRiskActions(
				[stance, ...(responding ? subActions : [])].join(",")
			),
		[stance, responding, subActions]
	);

	// EMS Evacuation is the one action that needs a destination: an evacuation
	// with nowhere recorded cannot say where to follow the patient up, so the
	// form blocks on it rather than saving a half-record the API would reject.
	const needsFacility = riskActionsNeedFacility(actions);
	const blockedOnFacility = needsFacility && !evacFacility.trim();

	// Picking a stance is a decision about the whole question: leaving Respond
	// must not leave "Monitor" carrying an evacuation nobody can see any more.
	const chooseStance = useCallback((next: string) => {
		setStance(next);
		if (next !== RISK_ACTION_RESPOND) {
			setSubActions([]);
			setEvacFacility("");
			setEvacFacilityUid("");
		}
	}, []);

	const toggleSubAction = useCallback((option: string, on: boolean) => {
		setSubActions((prev) =>
			on ? [...prev, option] : prev.filter((a) => a !== option)
		);
	}, []);

	const submit = useCallback(async () => {
		if (!alertId || !complete || blockedOnFacility) return;
		setSaving(true);
		try {
			const response = await AuthService.makeAuthenticatedRequest(
				`${API_BASE_URL}/alerts/${alertId}/risk-assessment`,
				{
					method: "POST",
					// The three algorithm answers are deliberately NOT sent while the
					// questions are hidden: sending the seeded values would have the
					// server derive an algorithm level that contradicts the matrix
					// level previewed above. Answers already on the alert are left
					// untouched rather than blanked.
					body: JSON.stringify({
						note: note.trim() || undefined,
						...sheet,
						teamLead: formatRrtPerson(lead),
						teamMembers: formatRrtMembers(members),
						actionTaken: actions.join(", "),
						evacuationFacility: needsFacility ? evacFacility : "",
						evacuationFacilityUid: needsFacility ? evacFacilityUid : "",
					}),
				}
			);
			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				throw new Error(data.error || "Failed to record risk assessment");
			}
			const data = await response.json();
			hotToast.success(
				`${altCode(alertId)} assessed ${data.riskAssessment?.level ?? level}`
			);
			onAssessed?.();
			onOpenChange(false);
		} catch (e) {
			hotToast.error(
				e instanceof Error ? e.message : "Failed to record risk assessment"
			);
		} finally {
			setSaving(false);
		}
	}, [
		alertId,
		complete,
		blockedOnFacility,
		needsFacility,
		note,
		sheet,
		lead,
		members,
		actions,
		evacFacility,
		evacFacilityUid,
		level,
		onAssessed,
		onOpenChange,
	]);

	const reassessing = !firstAssessment;
	const sheetComplete = riskWorksheetComplete({
		riskHazardNote: sheet.hazardNote,
		riskExposureNote: sheet.exposureNote,
		riskContextNote: sheet.contextNote,
		riskLikelihood: sheet.likelihood,
		riskImpact: sheet.impact,
	});

	// Why the button is not ready yet, said beside it — chosen from the same
	// two conditions that disable it.
	const footerStatus = saving
		? null
		: !complete
			? "Select a likelihood and an impact to calculate the risk level."
			: blockedOnFacility
				? "Select the facility the patient was evacuated to."
				: null;

	return {
		sheet,
		setField,
		lead,
		setLead,
		stance,
		subActions,
		evacFacility,
		setEvacFacility,
		setEvacFacilityUid,
		members,
		setMember,
		removeMember,
		addMember,
		note,
		setNote,
		saving,
		poeRecord,
		fromPoe,
		anyFromPoe,
		clearPoeFill,
		level,
		complete,
		responding,
		needsFacility,
		blockedOnFacility,
		chooseStance,
		toggleSubAction,
		submit,
		reassessing,
		sheetComplete,
		footerStatus,
	};
}
