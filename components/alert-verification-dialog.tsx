"use client";

import { useId } from "react";
import {
	useAlertVerificationForm,
	type AlertVerificationFormOptions,
	type VerificationAnswer as Answer,
} from "@/hooks/workflows/use-alert-verification-form";

import { altCode } from "@/lib/alt-code";
import { Button } from "@/components/ui/button";
import {
	ChoiceGroup,
	Field,
	FieldGroup,
	FormFooter,
	RequiredLegend,
	type ChoiceOption,
} from "@/components/ui/field";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
	CheckCircleIcon,
	XCircleIcon,
	Loader2,
	MapPin,
	ShieldQuestion,
	TruckIcon,
} from "lucide-react";
import {
	DISCARD_REASONS,
	DISCARD_REASON_GUIDANCE,
	VERIFICATION_CONFIRMED,
	VERIFICATION_DISCARDED,
	VERIFICATION_LEVEL_DESK,
} from "@/lib/verification-options";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { SignalSummaryCard } from "@/components/signal-summary";
import { alertEntryStatus, alertResponse } from "@/constants";

/**
 * Verification — EBS step 3, asked as the one question it actually is.
 *
 * The guideline's verification step answers ONE thing: is this signal a real
 * public-health event? This dialog used to ask forty fields to get there — a
 * case investigation form (CIF number, case name, age, sex, clinical history,
 * traditional healer visits) standing between a verifier and the word "no".
 * Recording a false signal is the cheap, high-volume path in event-based
 * surveillance, and taxing it hardest is how a register fills with invented
 * case data and how the signal-to-event conversion rate stops meaning anything.
 *
 * So the form asks what verification decides, and nothing else:
 *
 *   Is this a true signal?
 *     yes      → CONFIRMED. It is an event, and goes on to risk assessment.
 *     no       → DISCARDED, with a reason from the list. Closed, and the
 *                reporter is owed feedback saying so.
 *     can't tell from here → ESCALATED TO FIELD (desk only).
 *
 * THE SAME QUESTION IS ASKED AT TWO LEVELS. The desk asks it by phone, from
 * the records, and is the only level allowed to decline to answer: a signal it
 * cannot settle goes to a field team, which may take days. The field asks it
 * on site and always concludes, because there is no level beyond it.
 *
 * Both levels use THIS dialog, keyed off `level`, because they are the same
 * question — a second form would be a second definition of verification.
 * What the level changes: the answers offered (three vs two), whose findings
 * the note becomes (verification_note vs field_verification_note), and the
 * handover shown at the top, so a team arriving a week later can see who sent
 * them and what they were asked to check.
 *
 * (It used to open with "Have you verified this signal?", whose "no" branch
 * saved a reason without an outcome. That question was dropped on request
 * (2026-09-22): opening this dialog now means a decision is being recorded.)
 *
 * The verifier is asked to describe the decision in their own words. The
 * outcome says what was decided; only the note says what was checked and on
 * what basis, and for a discard it is the sole record of why nobody pursued
 * the signal.
 *
 * The case details are NOT gone — they are captured at intake and editable in
 * the alert edit dialog, which is where correcting a case record belongs.
 */

/** Local date + time, for the "verifying as … at …" stamp. */
function nowLabel(): string {
	return new Date().toLocaleString(undefined, {
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function AlertVerificationDialog({
	isOpen,
	onClose,
	alert,
	onVerificationComplete,
	level = VERIFICATION_LEVEL_DESK,
	verificationMode = "alert",
	eidsrMessageId,
	eidsrEventLocalId,
	onEidsrVerified,
	onVerifyingChange,
	ndwSource,
	ndwId,
}: AlertVerificationFormOptions) {
	const {
		isEidsrMode,
		isNdwMode,
		currentUserName,
		answer,
		setAnswer,
		discardReason,
		setDiscardReason,
		note,
		setNote,
		status,
		setStatus,
		traumaDeath,
		setTraumaDeath,
		etiology,
		setEtiology,
		isGeneratingToken,
		isVerifying,
		error,
		isFieldLevel,
		outcome,
		canSubmit,
		escalation,
		wasEscalated,
		submit,
		ready,
		footerStatus,
	} = useAlertVerificationForm({
		isOpen,
		onClose,
		alert,
		onVerificationComplete,
		level,
		verificationMode,
		eidsrMessageId,
		eidsrEventLocalId,
		onEidsrVerified,
		onVerifyingChange,
		ndwSource,
		ndwId,
	});
	const traumaIdBase = `vtrauma${useId().replace(/:/g, "")}`;

	return (
		<Dialog open={isOpen} onOpenChange={onClose}>
			<DialogContent className="flex max-h-[92dvh] max-w-2xl flex-col">
				<DialogHeader className="text-left">
					<DialogTitle className="flex items-center gap-2">
						<ShieldQuestion aria-hidden className="h-5 w-5 shrink-0 text-primary" />
						{isEidsrMode
							? `Verify 6767 SMS #${eidsrMessageId}`
							: isNdwMode
							? `Verify ${ndwSource === "echis" ? "eCHIS" : "POE"} signal`
							: isFieldLevel
							? `Field verification — ${altCode(alert?.id)}`
							: `Desk verification — ${altCode(alert?.id)}`}
					</DialogTitle>
					<DialogDescription className="sr-only">
						Record whether the signal is a public-health event.
					</DialogDescription>
				</DialogHeader>

				<DialogBody>
					{isGeneratingToken && (
						<div
							role="status"
							className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground"
						>
							<Loader2 aria-hidden className="h-5 w-5 animate-spin text-primary" />
							Opening verification…
						</div>
					)}

					{ready && (
						<div className="space-y-6 py-1">
							<RequiredLegend />

							{/* What is being adjudicated. Read-only by design. */}
							<SignalSummaryCard alert={alert} />

							{/* The handover, for a team picking this up days
							    later: who sent them, when, and what they were
							    asked to check. */}
							{isFieldLevel && wasEscalated && (
								<div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
									<p className="font-semibold">
										Escalated by the desk
										{escalation.by ? ` — ${escalation.by}` : ""}
										{escalation.at ? ` on ${formatDate(escalation.at)}` : ""}
									</p>
									<p className="mt-1">
										{escalation.request
											? `Asked to check: ${escalation.request}`
											: "No specific instructions were left. Verify the signal as reported."}
									</p>
								</div>
							)}

							<AnswerCard
								question="Is this a true signal?"
								hint="A real or probable public-health event."
								value={answer}
								onChange={(next) => {
									setAnswer(next);
									if (next !== "discard") setDiscardReason("");
								}}
								// The desk may decline to answer; the field may not.
								// Offering an escalation here would send a signal to
								// the queue it is already standing in.
								allowEscalate={!isFieldLevel}
							/>

							{/* Where the answer leads, shown before it is committed. */}
							{outcome === VERIFICATION_CONFIRMED && (
								<Consequence
									tone="confirm"
									title="Confirmed — this is an event"
									body="Moves to Verified for risk assessment."
								/>
							)}
							{outcome === VERIFICATION_DISCARDED && (
								<Consequence
									tone="discard"
									title="Discarded — signal closed"
									body="Moves to Discarded. Reporter feedback is still due."
								/>
							)}
							{answer === "escalate" && (
								<Consequence
									tone="escalate"
									title="Sent for field verification"
									body="Stays in the verification queue until the field team concludes."
								/>
							)}

							{/* Why it is being thrown out. Required, because a
							    discard is the one conclusion that ends a
							    signal's life. */}
							{answer === "discard" && (
								<Field
									htmlFor="discard-reason"
									label="Why is it being discarded?"
									required
									hint={DISCARD_REASON_GUIDANCE[discardReason]}
								>
									{(control) => (
										<Select value={discardReason} onValueChange={setDiscardReason}>
											<SelectTrigger {...control} className="w-full sm:w-96">
												<SelectValue placeholder="Pick the reason" />
											</SelectTrigger>
											<SelectContent>
												{DISCARD_REASONS.map((reason) => (
													<SelectItem key={reason} value={reason}>
														{reason}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									)}
								</Field>
							)}

							{/* Status of the person, as it stands at verification.
							    Offered once a conclusion is picked — an
							    escalation concludes nothing, and the field
							    visit is where these get answered. */}
							{answer === "confirm" && (
								<Field
									htmlFor="verification-status"
									label="Status"
									optional
								>
									{(control) => (
										<Select
											value={status}
											onValueChange={(next) => {
												setStatus(next);
												// The trauma answer belongs to a death.
												if (next !== "Dead") setTraumaDeath("");
											}}
										>
											<SelectTrigger {...control} className="w-full sm:w-64">
												<SelectValue placeholder="Alive, dead or unknown" />
											</SelectTrigger>
											<SelectContent>
												{alertEntryStatus.map((s) => (
													<SelectItem key={s.name} value={s.name}>
														{s.name}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									)}
								</Field>
							)}

							{/* The trauma question, as the add-alert form asks it.
							    Signals from 6767, eCHIS and POE never had it
							    asked, so this is where their deaths get it. */}
							{answer === "confirm" && status === "Dead" && (
								<FieldGroup
									legend={<span id={traumaIdBase}>Was the death due to trauma?</span>}
									optional
									hint="Trauma means a physical injury. Leave unanswered if you do not know."
								>
									<ChoiceGroup<"yes" | "no">
										name={traumaIdBase}
										aria-labelledby={traumaIdBase}
										value={traumaDeath}
										onValueChange={(v) => setTraumaDeath(v)}
										onClear={() => setTraumaDeath("")}
										options={[
											{ value: "yes", label: "Yes" },
											{ value: "no", label: "No" },
										]}
									/>
								</FieldGroup>
							)}

							{/* Suspected etiology — the same disease taxonomy the
							    register, the add/edit forms and the reports'
							    response-type filter use, so a verifier's answer
							    lands in the bucket those read. */}
							{answer === "confirm" && (
								<Field
									htmlFor="verification-etiology"
									label="Suspected etiology"
									optional
								>
									{(control) => (
										<Select value={etiology} onValueChange={setEtiology}>
											<SelectTrigger {...control} className="w-full sm:w-96">
												<SelectValue placeholder="Select the suspected disease" />
											</SelectTrigger>
											<SelectContent className="max-h-72">
												{alertResponse.map((r) => (
													<SelectItem key={r.code} value={r.code}>
														{r.name}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									)}
								</Field>
							)}

							{/* The note — supporting detail, never a blocker.
							    At the field level it is kept SEPARATELY from
							    the desk's note, so a visit adds to the record
							    instead of overwriting why it was sent. */}
							{!!answer && (
								<Field
									htmlFor="verification-note"
									label={
										answer === "escalate"
											? "What did the desk try?"
											: isFieldLevel
											? "What did the visit find?"
											: "Describe the decision taken"
									}
									optional
								>
									<Textarea
										value={note}
										onChange={(e) => setNote(e.target.value)}
										rows={4}
										placeholder={
											answer === "escalate"
												? "e.g. called the reporter twice and the in-charge at the health centre; nobody can say whether the two cases are linked"
												: outcome === VERIFICATION_DISCARDED
												? "e.g. spoke to the VHT and the clinician — the two children had malaria confirmed by RDT, no cluster"
												: isFieldLevel
												? "e.g. visited the household; three linked cases, onset within four days of each other, samples taken"
												: "e.g. confirmed by the health centre in-charge; three linked cases in one household, samples taken"
										}
									/>
								</Field>
							)}

							{currentUserName && (
								<p className="text-xs text-muted-foreground">
									Recording as{" "}
									<strong className="font-semibold text-foreground">
										{currentUserName}
									</strong>{" "}
									· {nowLabel()}
								</p>
							)}
						</div>
					)}
				</DialogBody>

				{/* A failure is shown where the person is looking when it happens —
				    beside the button they just pressed — not at the top of a form
				    they have scrolled past. The toast still fires as well. (A
				    success needs no panel: the toast says it and the dialog closes.) */}
				<div className="space-y-3">
					{error && (
						<Alert className="surface-danger py-3">
							<XCircleIcon aria-hidden className="h-4 w-4 text-destructive" />
							<AlertDescription className="text-destructive">
								{error}
							</AlertDescription>
						</Alert>
					)}

					<FormFooter status={footerStatus}>
						<Button variant="outline" onClick={onClose}>
							Cancel
						</Button>
						{ready && (
							<Button onClick={submit} disabled={!canSubmit}>
								{isVerifying ? (
									<>
										<Loader2 aria-hidden className="animate-spin" />
										Saving…
									</>
								) : answer === "escalate" ? (
									"Send for field verification"
								) : isFieldLevel ? (
									"Record field verification"
								) : (
									"Record verification"
								)}
							</Button>
						)}
					</FormFooter>
				</div>
			</DialogContent>
		</Dialog>
	);
}

/**
 * The verification question and the answers to it.
 *
 * Stacked cards rather than a row of buttons: the answers are not symmetrical
 * (one makes an event, one closes a signal, one hands the work to someone
 * else), and each needs a line saying what it means. They are also not a
 * dropdown — the whole question is one screen, and a verifier should be able
 * to see every way out of it without opening anything. Built as a real radio
 * group, so arrow keys move between the answers.
 */
function AnswerCard({
	question,
	hint,
	value,
	onChange,
	allowEscalate,
}: {
	question: string;
	hint: string;
	value: Answer;
	onChange: (value: Answer) => void;
	allowEscalate: boolean;
}) {
	const legendId = `vq${useId().replace(/:/g, "")}`;
	const options: ChoiceOption<Exclude<Answer, "">>[] = [
		{
			value: "confirm",
			label: "Yes — it is a true signal",
			description:
				"A real or probable public-health event. It becomes an event and goes for risk assessment.",
			icon: CheckCircleIcon,
			tone: "success",
		},
		{
			value: "discard",
			label: "No — it is not",
			description:
				"Checked and found not to be an event. Closed, with a reason, and the reporter is owed feedback.",
			icon: XCircleIcon,
			tone: "danger",
		},
	];
	if (allowEscalate) {
		options.push({
			value: "escalate",
			label: "I cannot tell from here",
			description:
				"The desk cannot settle it. Send a field team; the question stays open until they answer.",
			icon: MapPin,
			tone: "warning",
		});
	}

	return (
		<FieldGroup
			required
			hint={hint}
			legend={<span id={legendId}>{question}</span>}
		>
			<ChoiceGroup<Exclude<Answer, "">>
				aria-labelledby={legendId}
				aria-required
				layout="stack"
				value={value}
				onValueChange={onChange}
				options={options}
			/>
		</FieldGroup>
	);
}

/** Where the chosen answer leads, stated before it is committed. */
function Consequence({
	tone,
	title,
	body,
}: {
	tone: "confirm" | "discard" | "escalate";
	title: string;
	body: string;
}) {
	const Icon =
		tone === "confirm"
			? CheckCircleIcon
			: tone === "discard"
			? XCircleIcon
			: TruckIcon;

	return (
		<div
			className={cn(
				"flex items-start gap-3 rounded-lg border p-3 text-sm",
				tone === "confirm" && "border-success/30 surface-success",
				tone === "discard" && "border-destructive/30 surface-danger",
				tone === "escalate" && "border-amber-200 bg-amber-50 text-amber-900"
			)}
		>
			<Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
			<div className="space-y-1">
				<p className="font-semibold">{title}</p>
				<p className="text-pretty">{body}</p>
			</div>
		</div>
	);
}
