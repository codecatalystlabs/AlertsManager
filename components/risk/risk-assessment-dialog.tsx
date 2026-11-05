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
import { cn } from "@/lib/utils";
import { altCode } from "@/lib/alt-code";
import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import {
	RISK_ACTION,
	RISK_BADGE_CLASS,
	RISK_QUESTIONS,
	RISK_LIKELIHOODS,
	RISK_IMPACTS,
	RISK_TIERS,
	deriveMatrixLevel,
	normalizeRiskLevel,
	riskWorksheetComplete,
	RISK_ACTION_PRIMARY_OPTIONS,
	RISK_ACTION_RESPONSE_OPTIONS,
	RISK_ACTION_RESPOND,
	RISK_ACTION_HINTS,
	parseRiskActions,
	riskActionPrimary,
	riskActionsNeedFacility,
} from "@/lib/alert-risk";
import {
	EMPTY_RRT_PERSON,
	formatRrtMembers,
	formatRrtPerson,
	parseRrtMembers,
	parseRrtPerson,
	type RrtPerson,
} from "@/lib/rrt-team";
import { RiskAssessmentHistory } from "./risk-assessment-history";
import { Loader2, Plus, ShieldAlert, X } from "lucide-react";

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
}: {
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
	};
	onAssessed?: () => void;
}) {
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
	const setField = (key: keyof Worksheet, value: string) =>
		setSheet((prev) => ({ ...prev, [key]: value }));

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

	const stanceLegendId = `ra${useId().replace(/:/g, "")}-stance`;
	const reassessing = Boolean(normalizeRiskLevel(current?.riskLevel));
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

	const selectClass =
		"flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 font-sans text-base shadow-sm transition-shadow hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 aria-[invalid=true]:border-destructive md:text-sm";

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[92dvh] max-w-3xl flex-col">
				<DialogHeader className="text-left">
					<DialogTitle className="flex items-center gap-2">
						<ShieldAlert aria-hidden className="h-5 w-5 shrink-0 text-primary" />
						{reassessing ? "Re-assess risk" : "Risk assessment"} —{" "}
						{altCode(alertId)}
					</DialogTitle>
					<DialogDescription>
						Place the event on the risk matrix. The risk level is calculated from
						the likelihood and impact you select — it is not chosen directly.
					</DialogDescription>
				</DialogHeader>

				<DialogBody>
					<div className="space-y-6 py-1">
						<RequiredLegend />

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
								) : (
									"Hazard, exposure and context — the three tiers of analysis behind the level."
								)
							}
						>
							{/* The three tiers of analysis (§2 step 4). */}
							{RISK_TIERS.map((tier) => (
								<Field
									key={tier.key}
									htmlFor={`risk-${tier.key}`}
									label={`${tier.label} assessment`}
									optional
									hint={tier.prompt}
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
								<Field htmlFor="risk-likelihood" label="Likelihood" required>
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
									label="Impact"
									required
									hint={RISK_IMPACTS.find((i) => i.value === sheet.impact)?.meaning}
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
										Select both a likelihood and an impact to calculate the risk
										level and the response it requires.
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
								hint="One row per person. Blank rows are dropped when the assessment is saved."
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
