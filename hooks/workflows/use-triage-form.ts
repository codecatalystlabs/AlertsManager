"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import hotToast from "react-hot-toast";
import { altCode } from "@/lib/alt-code";
import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import {
	TRIAGE_DECISION_GUIDANCE,
	deriveTriageDecision,
	normalizePriority,
	normalizeTriageDecision,
	TRIAGE_DISCARDED,
	TRIAGE_FORWARDED,
} from "@/lib/alert-triage";
import { normalizeSignalCode } from "@/lib/ebs-signals";

const API_BASE_URL = getClientApiBaseUrl();

export interface TriageFormOptions {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	alertId: number | null;
	currentPriority?: string | null;
	currentDecision?: string | null;
	currentSignalCode?: string | null;
	onTriaged?: () => void;
}

/** Owns triage answers, open-time seeding, and the gate submission. */
export function useTriageForm({
	open,
	onOpenChange,
	alertId,
	currentPriority,
	currentDecision,
	currentSignalCode,
	onTriaged,
}: TriageFormOptions) {
	const [reportedBefore, setReportedBefore] = useState<boolean | null>(null);
	const [genuineThreat, setGenuineThreat] = useState<boolean | null>(null);
	const [signalCode, setSignalCode] = useState<string | null>(null);
	const [reason, setReason] = useState("");
	const [duplicateOf, setDuplicateOf] = useState("");
	const [note, setNote] = useState("");
	const [saving, setSaving] = useState(false);

	// Re-seed each time the dialog opens so a re-triage starts from a clean
	// sheet rather than the previous signal's answers. The signal code IS seeded
	// from the row: re-triaging does not make an earlier classification wrong,
	// and silently dropping it would erase it on save.
	useEffect(() => {
		if (!open) return;
		setReportedBefore(null);
		setGenuineThreat(null);
		setSignalCode(normalizeSignalCode(currentSignalCode));
		setReason("");
		setDuplicateOf("");
		setNote("");
	}, [open, currentSignalCode]);

	const decision = useMemo(() => {
		if (reportedBefore === null) return null;
		if (!reportedBefore && genuineThreat === null) return null;
		return deriveTriageDecision(reportedBefore, genuineThreat === true);
	}, [reportedBefore, genuineThreat]);

	const continues = decision === TRIAGE_FORWARDED;
	// A signal leaving the pipeline still records its reason in its own column
	// rather than the triage note — the reason is optional, not the field.
	const isExit = decision !== null && !continues;

	// Forwarding needs the signal named; the server enforces the same rule.
	const signalChosen = normalizeSignalCode(signalCode) !== null;
	const canSubmit = decision !== null && (!continues || signalChosen);

	const submit = useCallback(async () => {
		if (!alertId || decision === null || !canSubmit) return;
		setSaving(true);
		try {
			const parsedDuplicate = Number.parseInt(duplicateOf.trim(), 10);
			const response = await AuthService.makeAuthenticatedRequest(
				`${API_BASE_URL}/alerts/${alertId}/triage`,
				{
					method: "POST",
					body: JSON.stringify({
						reportedBefore,
						genuineThreat: reportedBefore ? undefined : genuineThreat,
						// Always sent, never omitted: "" is how the operator clears a
						// classification, and an absent field means "leave it alone".
						signalCode: signalCode ?? "",
						reason: reason.trim() || undefined,
						duplicateOf:
							decision === TRIAGE_DISCARDED &&
								Number.isFinite(parsedDuplicate) &&
								parsedDuplicate > 0
								? parsedDuplicate
								: undefined,
						note: note.trim() || undefined,
					}),
				},
			);
			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				throw new Error(data.error || "Failed to record triage");
			}
			hotToast.success(
				continues
					? `${altCode(alertId)} forwarded for verification`
					: decision === TRIAGE_DISCARDED
						? `${altCode(alertId)} discarded as already reported — kept on the register`
						: `${altCode(alertId)} logged and monitored — off the EBS steps, kept on the register`,
			);
			onTriaged?.();
			onOpenChange(false);
		} catch (e) {
			hotToast.error(
				e instanceof Error ? e.message : "Failed to record triage",
			);
		} finally {
			setSaving(false);
		}
	}, [
		alertId,
		decision,
		canSubmit,
		continues,
		reportedBefore,
		genuineThreat,
		signalCode,
		reason,
		duplicateOf,
		note,
		onTriaged,
		onOpenChange,
	]);

	const retriage = Boolean(
		normalizeTriageDecision(currentDecision) ??
		normalizePriority(currentPriority),
	);

	// Why the button is (or is not) ready, said next to it. Chosen from the same
	// conditions as canSubmit, never a second set of rules; once the path is
	// complete it states where the answers lead, before they are committed.
	const footerStatus =
		reportedBefore === null
			? "Answer question 1 to continue."
			: decision === null
				? "Answer question 2 to continue."
				: continues && !signalChosen
					? "Choose the EBS signal this report matches to forward it for verification."
					: TRIAGE_DECISION_GUIDANCE[decision];

	return {
		reportedBefore,
		setReportedBefore,
		genuineThreat,
		setGenuineThreat,
		signalCode,
		setSignalCode,
		reason,
		setReason,
		note,
		setNote,
		saving,
		decision,
		continues,
		isExit,
		canSubmit,
		submit,
		retriage,
		footerStatus,
	};
}
