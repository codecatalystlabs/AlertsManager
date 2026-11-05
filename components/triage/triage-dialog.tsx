"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import hotToast from "react-hot-toast";

import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
	ChoiceGroup,
	Field,
	FieldGroup,
	FormFooter,
	RequiredLegend,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { altCode } from "@/lib/alt-code";
import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import {
	TRIAGE_DECISION_GUIDANCE,
	deriveTriageDecision,
	normalizePriority,
	normalizeTriageDecision,
	triageDecisionLabel,
	TRIAGE_DISCARDED,
	TRIAGE_FORWARDED,
	TRIAGE_LOGGED,
} from "@/lib/alert-triage";
import { normalizeSignalCode, signalSummary } from "@/lib/ebs-signals";
import { SignalSummaryCard } from "@/components/signal-summary";
import { SignalPicker } from "./signal-picker";
import { Loader2, ShieldQuestion } from "lucide-react";

const API_BASE_URL = getClientApiBaseUrl();

/**
 * Triage — step 2 of the EBS steps, as the guideline actually specifies it.
 *
 * Triage is a GATE, not a labelling exercise. It asks two questions in order,
 * and each has its own exit:
 *
 *   1. Reported before and already under investigation?  → discard AND record
 *   2. A genuine or potential public-health threat?      → no: log and monitor
 *                                                          yes: forward to
 *                                                               verification
 *
 * The dialog asks them one at a time, in order, and shows where the answer
 * leads before it is committed — because the operator needs to see that
 * "already reported" removes a signal from the pipeline, not from the record.
 * Question 2 only appears once question 1 is answered "no": for a duplicate the
 * exit is taken whatever the threat answer would have been.
 *
 * The gate does not set a priority. A forwarded signal is verified against the
 * standard 24h deadline; any priority already on the row is left untouched.
 *
 * Alongside the two questions it names the signal: which entry of the Annex I
 * (facility) / Annex II (community) list the report matches. That is the one
 * classification triage is in a position to make — someone is already reading
 * the report against the list to answer question 2 — and it is what makes
 * signals countable by type instead of by free text. It is REQUIRED to forward
 * (user's call, 2026-09-29) — a forwarded report with no code is never counted
 * as a signal anywhere downstream. The exits (discard / log) still do not ask:
 * nobody verifies those reports, so their Annex line answers nothing.
 */
export function TriageDialog({
	open,
	onOpenChange,
	alertId,
	alert,
	currentPriority,
	currentDecision,
	currentSignalCode,
	onTriaged,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	alertId: number | null;
	/** The row being triaged, for the read-only "The signal" card. Optional:
	 *  the gate still works without it, it just asks the operator to decide
	 *  from memory. */
	alert?: unknown;
	currentPriority?: string | null;
	currentDecision?: string | null;
	currentSignalCode?: string | null;
	onTriaged?: () => void;
}) {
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

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[92dvh] max-w-2xl flex-col">
				<DialogHeader className="text-left">
					<DialogTitle className="flex items-center gap-2">
						<ShieldQuestion aria-hidden className="h-5 w-5 shrink-0 text-primary" />
						{retriage ? "Re-triage" : "Triage"} {altCode(alertId)}
					</DialogTitle>
					<DialogDescription>
						Two questions decide whether this signal is worth the cost of
						verification. Every outcome is recorded — a discarded signal stays
						on the register.
						{retriage && currentDecision ? (
							<>
								{" "}
								Currently:{" "}
								<span className="font-semibold text-foreground">
									{triageDecisionLabel(currentDecision)}
								</span>
								.
							</>
						) : null}
					</DialogDescription>
				</DialogHeader>

				{/* One column, read top to bottom: the gate first, then the
				    naming. Side by side, the signal list sat level with question 1
				    and read as something to answer before it — but naming the
				    signal comes after the gate, and an operator who has not yet
				    decided the report is worth verifying has no reason to hunt for
				    its Annex line. The list only appears (and is only required) on
				    the forward path. */}
				<DialogBody>
					<div className="space-y-6 py-1">
						<RequiredLegend />

						{/* What is being triaged, read-only — the same card the
						    verification dialog opens with. Question 1 asks whether this
						    signal has been reported before, which is unanswerable from a
						    reference number alone: the operator needs the case, the
						    place and the reporter in front of them. */}
						<SignalSummaryCard alert={alert} />

						<Question
							step={1}
							prompt="Has this signal been reported before?"
							hint="Only a signal someone is already working counts. A signal reported twice that nobody has picked up is not a duplicate — it is untriaged."
							value={reportedBefore}
							onChange={(v) => {
								setReportedBefore(v);
								if (v) setGenuineThreat(null);
							}}
						/>

						{reportedBefore === false && (
							<Question
								step={2}
								prompt="Does it represent a genuine or potential threat to public health?"
								hint="Triage decides whether verification is warranted — not whether the report is true."
								value={genuineThreat}
								onChange={setGenuineThreat}
							/>
						)}

						{/* Only on the way FORWARD. A signal leaving the pipeline is
						    being discarded or logged, not classified — asking an
						    operator to name the Annex line of a report nobody will
						    verify is work for a code that answers nothing. Any code
						    already on the row is still submitted untouched. */}
						{continues && (
							<div className="border-t border-border pt-5">
								<SignalPicker value={signalCode} onChange={setSignalCode} />
							</div>
						)}

						{/* {decision === TRIAGE_DISCARDED && (
							<Field
								label="Duplicate of"
								htmlFor="triage-duplicate-of"
								optional
								hint="The signal ID this one repeats. Links the two, so the reporting cluster is visible instead of just the discard."
							>
								<Input
									inputMode="numeric"
									value={duplicateOf}
									onChange={(e) => setDuplicateOf(e.target.value)}
									placeholder="e.g. 6142"
									className="sm:w-48"
								/>
							</Field>
						)} */}

						{decision !== null && (
							<Field
								htmlFor="triage-reason"
								label={
									decision === TRIAGE_DISCARDED
										? "Reason for discarding"
										: decision === TRIAGE_LOGGED
											? "Reason for logging"
											: "Triage note"
								}
								optional
								hint={
									isExit
										? "A stated reason is what separates a decision from a signal nobody looked at."
										: "Kept on the signal's traceability timeline, so a later re-triage does not erase the original reasoning."
								}
							>
								<Textarea
									value={isExit ? reason : note}
									onChange={(e) =>
										isExit
											? setReason(e.target.value)
											: setNote(e.target.value)
									}
									placeholder={
										isExit
											? "e.g. same cluster as ALT6142, RRT already deployed"
											: "e.g. cluster of 3 in one village, bleeding reported"
									}
									className="min-h-20"
								/>
							</Field>
						)}
					</div>
				</DialogBody>

				<FormFooter status={saving ? null : footerStatus}>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button onClick={submit} disabled={!canSubmit || saving}>
						{saving && <Loader2 aria-hidden className="animate-spin" />}
						{continues ? "Forward for verification" : "Record decision"}
					</Button>
				</FormFooter>
			</DialogContent>
		</Dialog>
	);
}

/**
 * One triage question, asked as a real radio group (arrow keys move between
 * Yes and No). Both answers carry the same look; where the chosen answer leads
 * is stated in words beside the submit button rather than in a colour.
 */
function Question({
	step,
	prompt,
	hint,
	value,
	onChange,
}: {
	step: number;
	prompt: string;
	hint: string;
	value: boolean | null;
	onChange: (value: boolean) => void;
}) {
	const legendId = `q${useId().replace(/:/g, "")}`;
	return (
		<FieldGroup
			required
			hint={hint}
			legend={
				<span id={legendId}>
					<span className="mr-1 tabular-nums text-muted-foreground">{step}.</span>
					{prompt}
				</span>
			}
		>
			<ChoiceGroup<"yes" | "no">
				aria-labelledby={legendId}
				aria-required
				value={value === null ? "" : value ? "yes" : "no"}
				onValueChange={(v) => onChange(v === "yes")}
				options={[
					{ value: "yes", label: "Yes" },
					{ value: "no", label: "No" },
				]}
			/>
		</FieldGroup>
	);
}
