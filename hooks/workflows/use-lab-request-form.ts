"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import hotToast from "react-hot-toast";
import { altCode } from "@/lib/alt-code";
import { userFullName } from "@/lib/user-name";
import { useCurrentUser } from "@/hooks/use-current-user";
import {
	useAlertLabRequests,
	useInvalidateLabRequests,
	useLabSubDiseases,
} from "@/hooks/use-lab-requests";
import { createLabRequest, type LabSubDisease } from "@/lib/lab-requests-api";
import {
	EMPTY_LAB_DRAFT, addLabItem, estimateDateOfBirth, labDraftFromSignal, labDraftToInput,
	type LabDraftSource, type LabRequestDraft,
} from "@/lib/lab-requests";

/** The part of a signal the dialog shows and pre-fills from. */
export interface LabRequestSignal extends LabDraftSource {
	response?: string | null;
}

/** CPHL's catalogue grouped by syndrome, in the order the API sends it. */
function bySyndrome(list: LabSubDisease[]): { syndrome: string; items: LabSubDisease[] }[] {
	const groups: { syndrome: string; items: LabSubDisease[] }[] = [];
	for (const d of list) {
		const last = groups[groups.length - 1];
		if (last && last.syndrome === d.syndromeName) last.items.push(d);
		else groups.push({ syndrome: d.syndromeName, items: [d] });
	}
	return groups;
}

/**
 * Which control a problem from `labDraftToInput` is about, so the error
 * summary can link to it and the field can show it. Matched on the wording
 * the validator uses (lib/lab-requests.ts); first match wins, so the more
 * specific phrases come first. A problem that matches nothing still lists.
 */
const PROBLEM_FIELDS: [RegExp, string][] = [
	[/disease to test/i, "lab-disease"],
	[/requesting facility/i, "lab-facility"],
	[/surname/i, "lab-surname"],
	[/other names/i, "lab-other-names"],
	[/patient number/i, "lab-patient-number"],
	[/date of birth/i, "lab-dob"],
	[/\bthe age\b/i, "lab-age"],
	[/\bthe sex\b/i, "lab-sex"],
	[/district of residence/i, "lab-district"],
	[/sub-county/i, "lab-subcounty"],
	[/village/i, "lab-village"],
	[/clinical sign/i, "lab-sign"],
	[/symptom onset/i, "lab-onset"],
	[/days in hospital/i, "lab-days"],
	[/\bthe ward\b/i, "lab-ward"],
	[/hospitalised/i, "lab-hospitalised"],
	[/transferred from/i, "lab-transferred"],
	[/was transferred/i, "lab-transferred-q"],
	[/on antibiotics/i, "lab-antibiotics-q"],
	[/the antibiotics/i, "lab-antibiotics"],
	[/provisional diagnosis/i, "lab-diagnosis"],
	[/alive or dead/i, "lab-status"],
	[/other specimen type|specimen type must/i, "lab-specimen-other"],
	[/specimen type/i, "lab-specimen-type"],
	[/who collected/i, "lab-collected-by"],
	[/collected|collection time/i, "lab-collected-at"],
	[/specimen ID/i, "lab-specimen-id"],
	[/^Notes/i, "lab-notes"],
];

function problemFieldId(message: string): string | undefined {
	return PROBLEM_FIELDS.find(([pattern]) => pattern.test(message))?.[1];
}

export interface LabRequestFormOptions {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	signal: LabRequestSignal | null;
	onRequested?: () => void;
}

/** Owns lab catalogue loading, signal prefill, validation, and request submission. */
export function useLabRequestForm({
	open,
	onOpenChange,
	signal,
	onRequested,
}: LabRequestFormOptions) {
	const user = useCurrentUser();
	const invalidate = useInvalidateLabRequests();
	const { requests: earlier } = useAlertLabRequests(open && signal ? signal.id : null);
	const { subDiseases, loading: loadingDiseases, error: diseasesError } = useLabSubDiseases(open);
	const [draft, setDraft] = useState<LabRequestDraft>(EMPTY_LAB_DRAFT);
	// The diagnosis follows the chosen disease until the person writes their own.
	const [diagnosisEdited, setDiagnosisEdited] = useState(false);
	const [otherSign, setOtherSign] = useState("");
	const [problems, setProblems] = useState<string[]>([]);
	const [saving, setSaving] = useState(false);

	const requester = userFullName(user);
	useEffect(() => {
		if (!open || !signal) return;
		setDraft(
			labDraftFromSignal(signal, { patientNumber: altCode(signal.id), collector: requester })
		);
		setDiagnosisEdited(false);
		setOtherSign("");
		setProblems([]);
		// Re-seed on open only: a late-arriving user name must not wipe typing.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, signal?.id]);

	const set = useCallback(
		<K extends keyof LabRequestDraft>(key: K, value: LabRequestDraft[K]) =>
			setDraft((d) => ({ ...d, [key]: value })),
		[]
	);

	const groups = useMemo(() => bySyndrome(subDiseases), [subDiseases]);

	const chooseDisease = (value: string) => {
		const id = Number(value);
		const picked = subDiseases.find((d) => d.id === id);
		setDraft((d) => ({
			...d,
			subDiseaseId: id || null,
			provisionalDiagnosis:
				!diagnosisEdited && picked ? `Suspected ${picked.name}` : d.provisionalDiagnosis,
		}));
	};

	const removeSign = (sign: string) =>
		setDraft((d) => ({ ...d, clinicalSigns: d.clinicalSigns.filter((s) => s !== sign) }));
	const addSign = () => {
		if (!otherSign.trim()) return;
		setDraft((d) => ({ ...d, clinicalSigns: addLabItem(d.clinicalSigns, otherSign) }));
		setOtherSign("");
	};

	const dobEstimate = estimateDateOfBirth(draft.age);

	const submit = useCallback(async () => {
		if (!signal) return;
		const { input, problems: found } = labDraftToInput(draft);
		setProblems(found);
		if (found.length > 0) return;

		setSaving(true);
		try {
			const res = await createLabRequest(signal.id, {
				...input,
				...(requester ? { requestedBy: requester } : {}),
			});
			const code = altCode(signal.id);
			if (res.delivered) {
				hotToast.success(
					`${code} — CPHL accepted the request${
						res.request.labReference ? ` (${res.request.labReference})` : ""
					}`,
					{ duration: 8000 }
				);
			} else if (!res.labConfigured) {
				hotToast.error(
					`${code} — request recorded but NOT sent: no laboratory system is connected yet. It is on the Failed tab.`,
					{ duration: 8000 }
				);
			} else {
				hotToast.error(
					`${code} — CPHL did not accept the request${
						res.request.lastError ? ` (${res.request.lastError})` : ""
					}. It is on the Failed tab.`,
					{ duration: 12000 }
				);
			}
			invalidate();
			onRequested?.();
			onOpenChange(false);
		} catch (e) {
			hotToast.error(e instanceof Error ? e.message : "Failed to request the lab test");
		} finally {
			setSaving(false);
		}
	}, [signal, draft, requester, invalidate, onRequested, onOpenChange]);

	// Problems appear only after a send was tried (the `problems` state, set by
	// submit). From then on the list follows the form, so a fixed field drops
	// off it instead of lingering until the next click. Same rules either way:
	// submit re-validates with the same function before anything is sent.
	const shownProblems = useMemo(
		() =>
			(problems.length > 0 ? labDraftToInput(draft).problems : []).map((message) => ({
				message,
				fieldId: problemFieldId(message),
			})),
		[problems, draft]
	);
	const errorFor = (fieldId: string): string | undefined => {
		const found = shownProblems.filter((p) => p.fieldId === fieldId).map((p) => p.message);
		return found.length > 0 ? found.join(" ") : undefined;
	};

	return {
		earlier,
		subDiseases,
		loadingDiseases,
		diseasesError,
		draft,
		setDraft,
		setDiagnosisEdited,
		otherSign,
		setOtherSign,
		saving,
		requester,
		set,
		groups,
		chooseDisease,
		removeSign,
		addSign,
		dobEstimate,
		submit,
		shownProblems,
		errorFor,
	};
}
