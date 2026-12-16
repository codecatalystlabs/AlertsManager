"use client";

import { useId } from "react";
import {
	useRiskAssessmentForm,
	type RiskAssessmentFormOptions,
} from "@/hooks/workflows/use-risk-assessment-form";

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
	Field,
	FieldGroup,
	FieldMessage,
	FormFooter,
	FormSection,
	RequiredLegend,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { FacilityPicker } from "@/components/facilities/facility-picker";
import { Input } from "@/components/ui/input";
import { CONTROL_CLASSES } from "@/components/ui/control";
import { cn } from "@/lib/utils";
import { altCode } from "@/lib/alt-code";
import {
	RISK_ACTION,
	RISK_BADGE_CLASS,
	RISK_QUESTIONS,
	RISK_LIKELIHOODS,
	RISK_IMPACTS,
	RISK_TIERS,
	RISK_ACTION_PRIMARY_OPTIONS,
	RISK_ACTION_RESPONSE_OPTIONS,
	RISK_ACTION_RESPOND,
	RISK_ACTION_HINTS,
} from "@/lib/alert-risk";
import { RiskAssessmentHistory } from "./risk-assessment-history";
import { Loader2, PlaneLanding, Plus, ShieldAlert, X } from "lucide-react";

/** Beside a field that still holds what the POE officer gave. */
/** The visible marker; the label carries the same words for screen readers. */
function FromPoeMark() {
	return (
		<span aria-hidden className="ml-auto text-[11px] font-medium text-muted-foreground">
			From the POE officer
		</span>
	);
}

/** A field's label, naming the POE officer as the source while their value stands. */
function poeLabel(label: string, fromPoe: boolean) {
	return fromPoe ? (
		<>
			{label}
			<span className="sr-only">, from the POE officer</span>
		</>
	) : (
		label
	);
}

/**
 * Risk assessment — EBS step 4.
 *
 * The level is DERIVED from three yes/no answers, never picked directly: two
 * assessors giving the same answers must land on the same level. The derived
 * level and the response it mandates are previewed live, so the assessor sees
 * what their answers commit the team to before saving — for a Very High event
 * that is a response outside normal working hours.
 */
export function RiskAssessmentDialog({
	open,
	onOpenChange,
	alertId,
	current,
	onAssessed,
}: RiskAssessmentFormOptions) {
	const {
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
	} = useRiskAssessmentForm({ open, onOpenChange, alertId, current, onAssessed });
	const stanceLegendId = `ra${useId().replace(/:/g, "")}-stance`;

	const selectClass = cn(CONTROL_CLASSES, "flex h-9 px-3");

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[92dvh] max-w-3xl flex-col">
				<DialogHeader className="text-left">
					<DialogTitle className="flex items-center gap-2">
						<ShieldAlert aria-hidden className="h-5 w-5 shrink-0 text-primary" />
						{reassessing ? "Re-assess risk" : "Risk assessment"} —{" "}
						{altCode(alertId)}
					</DialogTitle>
					<DialogDescription className="sr-only">
						Assess likelihood and impact to calculate the risk level.
					</DialogDescription>
				</DialogHeader>

				<DialogBody>
					<div className="space-y-6 py-1">
						<RequiredLegend />

						{/* Said before the fields it applies to, and only while at
						    least one of them still holds the officer's value. */}
						{anyFromPoe && (
							<div
								role="note"
								className="flex flex-col gap-2 rounded-md border border-foreground/15 bg-muted px-3 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
							>
								<div className="flex min-w-0 items-start gap-2">
									<PlaneLanding aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
									<div className="min-w-0 text-sm">
										<p className="font-semibold text-foreground">
											Review the POE officer's assessment.
										</p>
										<p className="mt-0.5 text-xs text-muted-foreground text-pretty [overflow-wrap:anywhere]">
											{poeRecord?.riskView?.officer || "The port health officer"}
											{poeRecord?.riskView?.poe ? ` · ${poeRecord.riskView.poe}` : ""}
										</p>
									</div>
								</div>
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={clearPoeFill}
									className="h-8 shrink-0 self-start bg-background text-xs"
								>
									Start blank
								</Button>
							</div>
						)}

						{/* Risk algorithm questions — temporarily commented out.
						    The three yes/no answers are the only input to deriveRiskLevel,
						    so while this block is hidden no level can be calculated and
						    "Record assessment" stays disabled. Uncomment to restore.
						{RISK_QUESTIONS.map((q, index) => {
							const value = answers[q.key];
							return (
								<div
									key={q.key}
									className="rounded-lg border border-gray-200 p-3"
								>
									<p className="text-sm font-medium">
										<span className="mr-1 text-muted-foreground">
											{index + 1}.
										</span>
										{q.question}
									</p>
									<p className="mt-0.5 text-xs text-muted-foreground">{q.hint}</p>
									<div className="mt-2 flex gap-2">
										{[
											{ label: "Yes", val: true },
											{ label: "No", val: false },
										].map((opt) => (
											<button
												key={opt.label}
												type="button"
												aria-pressed={value === opt.val}
												onClick={() =>
													setAnswers((prev) => ({ ...prev, [q.key]: opt.val }))
												}
												className={cn(
													"rounded-md border px-4 py-1 text-xs font-semibold transition-colors",
													value === opt.val
														? "border-uganda-red bg-uganda-red text-white"
														: "border-gray-200 hover:bg-gray-50"
												)}
											>
												{opt.label}
											</button>
										))}
									</div>
								</div>
							);
						})}
						*/}

						{/* The worksheet §10 requires: the three tiers of analysis that
						    justify the level, the two matrix axes, and the team. The
						    analysis is optional by design — an RRT working an outbreak
						    must be able to record a level in seconds, so completeness is
						    measured, not enforced. */}
						<FormSection
							title="Analysis"
							description={
								sheetComplete ? (
									<span className="font-medium text-success">
										Worksheet complete
									</span>
								) : null
							}
						>
							{/* The three tiers of analysis (§2 step 4). */}
							{RISK_TIERS.map((tier) => (
								<Field
									key={tier.key}
									htmlFor={`risk-${tier.key}`}
									label={poeLabel(`${tier.label} assessment`, fromPoe(tier.key))}
									optional
									hint={tier.prompt}
									labelAside={fromPoe(tier.key) ? <FromPoeMark /> : undefined}
								>
									<Textarea
										value={sheet[tier.key]}
										onChange={(e) => setField(tier.key, e.target.value)}
										className="min-h-20"
									/>
								</Field>
							))}
						</FormSection>

						{/* Matrix axes — Figure 4. These two now CARRY the level, so unlike
						    the rest of the worksheet they are required: the save is gated on
						    both being chosen. */}
						<FormSection title="Risk level" divided>
							<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<Field
									htmlFor="risk-likelihood"
									label={poeLabel("Likelihood", fromPoe("likelihood"))}
									required
									labelAside={fromPoe("likelihood") ? <FromPoeMark /> : undefined}
								>
									<select
										value={sheet.likelihood}
										onChange={(e) => setField("likelihood", e.target.value)}
										className={selectClass}
									>
										<option value="">Select likelihood</option>
										{RISK_LIKELIHOODS.map((l) => (
											<option key={l.value} value={l.value}>
												{l.value} ({l.probability})
											</option>
										))}
									</select>
								</Field>
								<Field
									htmlFor="risk-impact"
									label={poeLabel("Impact", fromPoe("impact"))}
									required
									hint={RISK_IMPACTS.find((i) => i.value === sheet.impact)?.meaning}
									labelAside={fromPoe("impact") ? <FromPoeMark /> : undefined}
								>
									<select
										value={sheet.impact}
										onChange={(e) => setField("impact", e.target.value)}
										className={selectClass}
									>
										<option value="">Select impact</option>
										{RISK_IMPACTS.map((i) => (
											<option key={i.value} value={i.value}>
												{i.value}
											</option>
										))}
									</select>
								</Field>
							</div>

							{/* The consequence of the two bands, colour-coded and shown the
							    moment both are chosen — the assessor sees what the placement
							    commits the team to BEFORE saving. For a Very High event that is
							    a response outside normal working hours, so Very High is the one
							    band that reads as an emergency rather than as a tint. Polite
							    live region, so the level is announced as it changes. */}
							<div aria-live="polite">
								{level ? (
									<div
										className={cn(
											"rounded-lg border p-3",
											RISK_BADGE_CLASS[level]
										)}
									>
										<p className="text-xs font-medium">
											Calculated risk level · {sheet.likelihood} × {sheet.impact}
										</p>
										<p className="text-lg font-bold leading-tight">{level}</p>
										<p className="mt-1 text-sm leading-snug text-pretty">
											{RISK_ACTION[level]}
										</p>
									</div>
								) : (
									<p className="rounded-lg border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
										Select likelihood and impact to calculate risk.
									</p>
								)}
							</div>
						</FormSection>

						{/* The RRT. The guideline names a TEAM led by the DHO, not an
						    individual assessor — and a team that has to be REACHABLE
						    while the response runs, which is why every person carries a
						    phone number rather than a job title alone. */}
						<FormSection title="Rapid response team" divided>
							<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<Field htmlFor="risk-team-lead" label="RRT lead" optional>
									<Input
										value={lead.name}
										onChange={(e) =>
											setLead((p) => ({ ...p, name: e.target.value }))
										}
										autoComplete="off"
										placeholder="e.g. DHO Kasese"
									/>
								</Field>
								<Field htmlFor="risk-team-lead-phone" label="RRT lead phone" optional>
									<Input
										type="tel"
										inputMode="tel"
										// Someone else's number: the browser must not offer
										// the signed-in user's own phone here.
										autoComplete="off"
										value={lead.phone}
										onChange={(e) =>
											setLead((p) => ({ ...p, phone: e.target.value }))
										}
										placeholder="e.g. 0772 123 456"
										className="tabular-nums"
									/>
								</Field>
							</div>

							<FieldGroup
								legend="RRT members"
								optional
							>
								<div className="space-y-2">
									{/* Column captions for sighted users; each input carries
									    its own aria-label, so these are hidden from AT. */}
									<div
										aria-hidden
										className="flex gap-2 text-xs font-medium text-muted-foreground"
									>
										<span className="min-w-0 flex-1">Name</span>
										<span className="w-28 shrink-0 sm:w-40">Phone</span>
										<span className="w-10 shrink-0" />
									</div>
									{members.map((member, index) => (
										<div key={member.id} className="flex items-center gap-2">
											<Input
												value={member.name}
												onChange={(e) =>
													setMember(member.id, { name: e.target.value })
												}
												autoComplete="off"
												placeholder="e.g. surveillance focal person"
												aria-label={`Member ${index + 1} name`}
												className="min-w-0 flex-1"
											/>
											<Input
												type="tel"
												inputMode="tel"
												autoComplete="off"
												value={member.phone}
												onChange={(e) =>
													setMember(member.id, { phone: e.target.value })
												}
												aria-label={`Member ${index + 1} phone`}
												className="w-28 shrink-0 tabular-nums sm:w-40"
											/>
											<Button
												type="button"
												variant="ghost"
												size="icon"
												onClick={() => removeMember(member.id)}
												aria-label={`Remove member ${index + 1}`}
												className="shrink-0 text-muted-foreground hover:text-destructive"
											>
												<X aria-hidden />
											</Button>
										</div>
									))}
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={addMember}
									>
										<Plus aria-hidden />
										Add member
									</Button>
								</div>
							</FieldGroup>
						</FormSection>

						{/* The series so far. An event is re-assessed as it develops, and
						    the alert's own columns only hold the latest — the reasoning a
						    re-assessment is about to overwrite is here and nowhere else,
						    so it belongs in front of the person overwriting it. Renders
						    nothing on a first assessment. */}
						<RiskAssessmentHistory
							alertId={alertId ?? undefined}
							enabled={open}
							skipLatest
							title="Earlier assessments"
						/>

						{/* The reasoning behind the level, kept with the ASSESSMENT it
						    explains rather than after the action taken. The form reads as
						    one thought that way — score the event, say why — and leaves
						    "what have you done about it?" as the closing question. */}
						<FormSection title="Notes" divided>
							<Field
								htmlFor="risk-note"
								label="Assessment notes"
								optional
								hint="Kept on the signal's traceability timeline, so a later re-assessment does not erase the original reasoning."
							>
								<Textarea
									value={note}
									onChange={(e) => setNote(e.target.value)}
									placeholder="e.g. no vaccine stock in district; border sub-county with daily crossings"
									className="min-h-20"
								/>
							</Field>
						</FormSection>

						{/* The last question: what was actually DONE. A risk level with
						    no action recorded against it is a score nobody acted on, and
						    the RRT that assessed the event is the team that knows.

						    TWO LEVELS: one stance (Respond / Monitor / No Investigation),
						    and under Respond only, any number of sub-actions saying how
						    the response was mounted — a team can sample, evacuate and bury
						    from the same event, so those are checkboxes, not alternatives.

						    Stored in its own column, NOT alerts.response_actions — that
						    one is desk verification's record, and writing it from here
						    would let an assessment silently overwrite the desk. */}
						<FormSection title="Action taken" divided>
							<FieldGroup
								legend={<span id={stanceLegendId}>What action have you taken?</span>}
								optional
								hint="Leave blank if nothing has been done yet; that is a real state, and guessing one would be worse."
								legendAside={
									// A radio group cannot be un-picked, and this question is
									// optional — without this, a mis-click is permanent.
									stance ? (
										<button
											type="button"
											onClick={() => chooseStance("")}
											className="rounded-sm text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
										>
											Clear answer
										</button>
									) : undefined
								}
							>
								<RadioGroup
									value={stance}
									onValueChange={chooseStance}
									aria-labelledby={stanceLegendId}
									className="grid gap-1"
								>
									{RISK_ACTION_PRIMARY_OPTIONS.map((option) => (
										<div key={option}>
											<label className="flex cursor-pointer items-start gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted/60">
												<RadioGroupItem value={option} className="mt-0.5" />
												<span className="min-w-0">
													<span className="block text-sm font-medium leading-snug">
														{option}
													</span>
													<span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
														{RISK_ACTION_HINTS[option]}
													</span>
												</span>
											</label>

											{/* Nested under Respond, and only there: each of these
											    IS a response, so recording one without Respond
											    would read as an event nobody responded to. */}
											{option === RISK_ACTION_RESPOND && responding && (
												<FieldGroup
													legend="What did the response involve?"
													optional
													hint="Tick any that apply."
													className="mb-1 ml-[1.1rem] mt-1 border-l-2 border-border pl-4"
												>
													<div className="grid gap-1 sm:grid-cols-2">
														{RISK_ACTION_RESPONSE_OPTIONS.map((sub) => (
															<label
																key={sub}
																className="flex cursor-pointer items-start gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted/60"
															>
																<Checkbox
																	checked={subActions.includes(sub)}
																	onCheckedChange={(checked) =>
																		toggleSubAction(sub, checked === true)
																	}
																	className="mt-0.5"
																/>
																<span className="min-w-0">
																	<span className="block text-sm font-medium leading-snug">
																		{sub}
																	</span>
																	<span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
																		{RISK_ACTION_HINTS[sub]}
																	</span>
																</span>
															</label>
														))}
													</div>
												</FieldGroup>
											)}
										</div>
									))}
								</RadioGroup>
							</FieldGroup>

							{/* Only asked when it applies — the destination is meaningless
							    for any other action, and a picker that is always on screen
							    invites filling it in when nobody was evacuated. Required: the
							    message below states it until a facility is chosen. */}
							{needsFacility && (
								<div className="space-y-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
									<FacilityPicker
										label="Evacuated to"
										required
										aria-invalid={blockedOnFacility || undefined}
										value={evacFacility}
										onChange={(name, uid) => {
											setEvacFacility(name);
											setEvacFacilityUid(uid);
										}}
										defaultDistrict={current?.alertCaseDistrict ?? undefined}
										placeholder="Search the facility the patient was taken to…"
									/>
									{blockedOnFacility && (
										<FieldMessage>
											Required: select the destination facility to record the
											evacuation.
										</FieldMessage>
									)}
								</div>
							)}
						</FormSection>
					</div>
				</DialogBody>

				<FormFooter status={footerStatus}>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button
						onClick={submit}
						disabled={!complete || saving || blockedOnFacility}
					>
						{saving && <Loader2 aria-hidden className="animate-spin" />}
						{reassessing ? "Update assessment" : "Record assessment"}
					</Button>
				</FormFooter>
			</DialogContent>
		</Dialog>
	);
}
