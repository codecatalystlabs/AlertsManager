"use client";

import { useId } from "react";
import {
	useTriageForm,
	type TriageFormOptions,
} from "@/hooks/workflows/use-triage-form";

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
import {
	triageDecisionLabel,
	TRIAGE_DISCARDED,
	TRIAGE_LOGGED,
} from "@/lib/alert-triage";
import { SignalSummaryCard } from "@/components/signal-summary";
import { SignalPicker } from "./signal-picker";
import { Loader2, ShieldQuestion } from "lucide-react";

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
}: TriageFormOptions & {
	/** The row being triaged, for the read-only "The signal" card. Optional:
	 *  the gate still works without it, it just asks the operator to decide
	 *  from memory. */
	alert?: unknown;
}) {
	const {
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
	} = useTriageForm({
		open,
		onOpenChange,
		alertId,
		currentPriority,
		currentDecision,
		currentSignalCode,
		onTriaged,
	});

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[92dvh] max-w-2xl flex-col">
				<DialogHeader className="text-left">
					<DialogTitle className="flex items-center gap-2">
						<ShieldQuestion aria-hidden className="h-5 w-5 shrink-0 text-primary" />
						{retriage ? "Re-triage" : "Triage"} {altCode(alertId)}
					</DialogTitle>
					<DialogDescription className={retriage && currentDecision ? undefined : "sr-only"}>
						{retriage && currentDecision ? (
							<>
								{" "}
								Current decision:{" "}
								<span className="font-semibold text-foreground">
									{triageDecisionLabel(currentDecision)}
								</span>
								.
							</>
						) : "Record the triage decision."}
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
							hint="Count as a duplicate only if someone is already working on the earlier signal."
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
	hint?: string;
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
