"use client";

import {
	useCallback,
	useEffect,
	useMemo,
	useState,
	type ComponentProps,
	type ReactNode,
} from "react";
import hotToast from "react-hot-toast";
import { ArrowLeftRight, FlaskConical, Loader2, Plus, X } from "lucide-react";

import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
	ChoiceGroup,
	Field,
	FieldGroup,
	FormErrorSummary,
	FormFooter,
	FormSection,
	RequiredLegend,
} from "@/components/ui/field";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { LabFacilityPicker } from "@/components/lab-requests/lab-facility-picker";
import { cn } from "@/lib/utils";
import { altCode } from "@/lib/alt-code";
import { alertResponse } from "@/constants";
import { formatTableDateTime } from "@/lib/format-date";
import { userFullName } from "@/lib/user-name";
import { useCurrentUser } from "@/hooks/use-current-user";
import {
	useAlertLabRequests,
	useInvalidateLabRequests,
	useLabSubDiseases,
} from "@/hooks/use-lab-requests";
import { createLabRequest, type LabSubDisease } from "@/lib/lab-requests-api";
import {
	EMPTY_LAB_DRAFT,
	LAB_LIMITS,
	LAB_OTHER,
	LAB_SAMPLE_TYPES,
	addLabItem,
	estimateDateOfBirth,
	labDeliveryLabel,
	labDeliveryTone,
	labDraftFromSignal,
	labDraftToInput,
	labResultTone,
	type LabDraftSource,
	type LabRequestDraft,
	type LabYesNo,
} from "@/lib/lab-requests";

/** The part of a signal the dialog shows and pre-fills from. */
export interface LabRequestSignal extends LabDraftSource {
	response?: string | null;
}

function diseaseName(code?: string | null): string {
	const c = (code ?? "").trim();
	if (!c) return "";
	return alertResponse.find((d) => d.code === c)?.name ?? c;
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

/**
 * A question answered with a ChoiceGroup. The wrapper carries the id the error
 * summary links to (tabIndex -1 so the link can move focus there; Tab then
 * enters the options).
 */
function ChoiceQuestion<V extends string>({
	id,
	legend,
	value,
	options,
	onChange,
	error,
}: {
	id: string;
	legend: string;
	value: V | "";
	options: readonly V[];
	onChange: (v: V) => void;
	error?: ReactNode;
}) {
	return (
		<div id={id} tabIndex={-1} className="min-w-0 outline-none">
			<FieldGroup legend={legend} required error={error}>
				<ChoiceGroup<V>
					value={value}
					onValueChange={onChange}
					options={options.map((o) => ({ value: o, label: o }))}
					aria-invalid={error ? true : undefined}
				/>
			</FieldGroup>
		</div>
	);
}

const YES_NO = ["Yes", "No"] as const;

/**
 * Raise a laboratory test request on a signal and send it to CPHL's IRRDS.
 *
 * The form is CPHL's Create Surveillance Request: everything it requires is
 * asked here, pre-filled from the signal where the signal actually holds it.
 * Earlier requests on the same signal are listed first, so a second sample is
 * a decision rather than an accident. The send happens while the dialog waits:
 * the toast says whether CPHL accepted it, because a request that silently
 * failed would leave a patient's sample waiting for an answer nobody asked for.
 */
export function LabRequestDialog({
	open,
	onOpenChange,
	signal,
	onRequested,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	signal: LabRequestSignal | null;
	onRequested?: () => void;
}) {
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

	const name = (signal?.alertCaseName ?? "").trim();
	const who = [
		// Intake stores an unknown age as 0, so 0 cannot be shown as an age.
		signal?.alertCaseAge ? `${signal.alertCaseAge} yrs` : "",
		(signal?.alertCaseSex ?? "").trim(),
		(signal?.alertCaseDistrict ?? "").trim(),
	]
		.filter(Boolean)
		.join(" · ");
	const disease = diseaseName(signal?.response);
	const text = (
		key: keyof LabRequestDraft,
		props: Omit<ComponentProps<typeof Input>, "value" | "onChange" | "maxLength"> = {}
	) => (
		<Input
			value={draft[key] as string}
			onChange={(e) => set(key, e.target.value as never)}
			maxLength={LAB_LIMITS.text}
			{...props}
		/>
	);

	const status = saving
		? "Sending to CPHL — keep this window open until the laboratory answers."
		: !signal
			? "No signal is selected, so there is nothing to send."
			: undefined;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[92dvh] max-w-3xl flex-col">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 pr-6 text-base">
						<FlaskConical aria-hidden className="h-4 w-4 shrink-0 text-primary" />
						Request lab test — {altCode(signal?.id)}
					</DialogTitle>
					<DialogDescription>
						Sends a surveillance request to CPHL (IRRDS). Pre-filled from the signal —
						check every field; what you send is what the laboratory records.
					</DialogDescription>
					<RequiredLegend />
				</DialogHeader>

				<DialogBody className="space-y-5">
					<div className="rounded-lg border border-border bg-muted/40 p-3">
						<p className="text-xs font-semibold text-muted-foreground">Case</p>
						<p className="text-sm font-medium">{name || "Name not recorded"}</p>
						{who && <p className="text-xs text-muted-foreground">{who}</p>}
						{disease && (
							<p className="text-xs text-muted-foreground">Suspected: {disease}</p>
						)}
					</div>

					{earlier.length > 0 && (
						<div className="rounded-lg border surface-warning p-3">
							<p className="text-xs font-semibold text-warning">
								Already requested on this signal
							</p>
							<ul className="mt-1.5 space-y-1">
								{earlier.map((r) => (
									<li key={r.id} className="flex flex-wrap items-center gap-1.5 text-xs">
										<span className="text-muted-foreground">
											{formatTableDateTime(r.createdAt)}
										</span>
										<span className="font-medium">{r.testsRequested.join(", ")}</span>
										{r.labReference && (
											<span className="text-muted-foreground">{r.labReference}</span>
										)}
										<span
											className={cn(
												"rounded border px-1.5 py-px text-xs font-medium",
												r.result ? labResultTone(r.result) : labDeliveryTone(r.deliveryStatus)
											)}
										>
											{r.result || labDeliveryLabel(r)}
										</span>
									</li>
								))}
							</ul>
						</div>
					)}

					<FormSection title="Test">
						<div className="grid gap-4 sm:grid-cols-2">
							<Field
								label="Disease to test for"
								htmlFor="lab-disease"
								required
								error={errorFor("lab-disease")}
								hint={
									diseasesError ? (
										<span className="text-destructive">{diseasesError}</span>
									) : undefined
								}
							>
								{(control) => (
									<Select
										value={draft.subDiseaseId ? String(draft.subDiseaseId) : ""}
										onValueChange={chooseDisease}
										disabled={loadingDiseases || subDiseases.length === 0}
									>
										<SelectTrigger {...control}>
											<SelectValue
												placeholder={
													loadingDiseases
														? "Loading CPHL's list…"
														: diseasesError
															? "Could not load the list"
															: "Choose the disease"
												}
											/>
										</SelectTrigger>
										<SelectContent className="max-h-80">
											{groups.map((g) => (
												<SelectGroup key={g.syndrome}>
													<SelectLabel className="text-xs font-semibold text-muted-foreground">
														{g.syndrome}
													</SelectLabel>
													{g.items.map((d) => (
														<SelectItem key={d.id} value={String(d.id)}>
															{d.name}
														</SelectItem>
													))}
												</SelectGroup>
											))}
										</SelectContent>
									</Select>
								)}
							</Field>
							<LabFacilityPicker
								id="lab-facility"
								label="Requesting facility"
								required
								error={errorFor("lab-facility")}
								value={draft.facilityName}
								facilityId={draft.facilityId}
								onChange={(facilityName, facilityId) =>
									setDraft((d) => ({ ...d, facilityName, facilityId }))
								}
								defaultDistrict={signal?.alertCaseDistrict ?? undefined}
								placeholder="Search the facility sending the sample…"
							/>
						</div>
					</FormSection>

					<FormSection title="Patient" divided>
						<div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-start">
							<Field label="Surname" htmlFor="lab-surname" required error={errorFor("lab-surname")}>
								{text("patientSurname", { autoComplete: "off" })}
							</Field>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								className="justify-self-start sm:mt-[1.375rem]"
								title="Swap surname and other names"
								aria-label="Swap surname and other names"
								onClick={() =>
									setDraft((d) => ({
										...d,
										patientSurname: d.patientOtherNames,
										patientOtherNames: d.patientSurname,
									}))
								}
							>
								<ArrowLeftRight aria-hidden />
							</Button>
							<Field
								label="Other names"
								htmlFor="lab-other-names"
								required
								error={errorFor("lab-other-names")}
							>
								{text("patientOtherNames", { autoComplete: "off" })}
							</Field>
						</div>
						<div className="grid gap-4 sm:grid-cols-2">
							<Field
								label="Patient number"
								htmlFor="lab-patient-number"
								required
								error={errorFor("lab-patient-number")}
							>
								{text("patientNumber", { placeholder: "OPD/IP no.", autoComplete: "off", spellCheck: false })}
							</Field>
							<Field
								label="Date of birth"
								htmlFor="lab-dob"
								required
								error={errorFor("lab-dob")}
								labelAside={
									!draft.dateOfBirth && dobEstimate ? (
										<button
											type="button"
											className="ml-auto rounded-sm text-xs font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
											onClick={() => set("dateOfBirth", dobEstimate)}
										>
											Estimate from age
										</button>
									) : undefined
								}
							>
								<Input
									type="date"
									value={draft.dateOfBirth}
									onChange={(e) => set("dateOfBirth", e.target.value)}
								/>
							</Field>
							<Field label="Age" htmlFor="lab-age" required error={errorFor("lab-age")}>
								{text("age", { placeholder: "e.g. 32 years", autoComplete: "off" })}
							</Field>
							<ChoiceQuestion
								id="lab-sex"
								legend="Sex"
								value={draft.sex as "Male" | "Female" | ""}
								options={["Male", "Female"] as const}
								onChange={(v) => set("sex", v)}
								error={errorFor("lab-sex")}
							/>
						</div>
						<div className="grid gap-4 sm:grid-cols-3">
							<Field
								label="District of residence"
								htmlFor="lab-district"
								required
								error={errorFor("lab-district")}
							>
								{text("residenceDistrict")}
							</Field>
							<Field
								label="Sub-county"
								htmlFor="lab-subcounty"
								required
								error={errorFor("lab-subcounty")}
							>
								{text("residenceSubCounty")}
							</Field>
							<Field label="Village" htmlFor="lab-village" required error={errorFor("lab-village")}>
								{text("residenceVillage")}
							</Field>
						</div>
					</FormSection>

					<FormSection title="Clinical" divided>
						<Field
							label="Clinical signs"
							htmlFor="lab-sign"
							required
							error={errorFor("lab-sign")}
							hint="Type a sign and press Enter, or select Add."
						>
							{(control) => (
								<div className="space-y-2">
									{draft.clinicalSigns.length > 0 ? (
										<ul
											id="lab-sign-list"
											aria-label="Clinical signs added"
											className="flex flex-wrap gap-1.5"
										>
											{draft.clinicalSigns.map((s) => (
												<li
													key={s}
													className="inline-flex items-center gap-0.5 rounded-md border border-primary/30 bg-primary/5 py-0.5 pl-2 pr-0.5 text-xs font-medium text-foreground"
												>
													{s}
													<button
														type="button"
														aria-label={`Remove ${s}`}
														onClick={() => removeSign(s)}
														className="rounded p-1 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
													>
														<X aria-hidden className="h-3.5 w-3.5" />
													</button>
												</li>
											))}
										</ul>
									) : (
										<p id="lab-sign-list" className="text-xs text-muted-foreground">
											None recorded on the signal — add at least one.
										</p>
									)}
									<div className="flex gap-2">
										<Input
											{...control}
											aria-describedby={
												[control["aria-describedby"], "lab-sign-list"].filter(Boolean).join(" ") ||
												undefined
											}
											value={otherSign}
											onChange={(e) => setOtherSign(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Enter") {
													e.preventDefault();
													addSign();
												}
											}}
											maxLength={LAB_LIMITS.signLength}
											placeholder="e.g. Fever"
											autoComplete="off"
										/>
										<Button
											type="button"
											variant="outline"
											className="shrink-0"
											onClick={addSign}
											disabled={!otherSign.trim()}
										>
											<Plus aria-hidden />
											Add
										</Button>
									</div>
								</div>
							)}
						</Field>
						<div className="grid gap-4 sm:grid-cols-3">
							<Field
								label="Symptom onset"
								htmlFor="lab-onset"
								optional
								error={errorFor("lab-onset")}
							>
								<Input
									type="date"
									value={draft.symptomOnsetDate}
									onChange={(e) => set("symptomOnsetDate", e.target.value)}
								/>
							</Field>
							<ChoiceQuestion
								id="lab-status"
								legend="Patient status"
								value={draft.patientStatus}
								options={["Alive", "Dead"] as const}
								onChange={(v) => set("patientStatus", v)}
								error={errorFor("lab-status")}
							/>
							<Field
								label="Provisional diagnosis"
								htmlFor="lab-diagnosis"
								required
								error={errorFor("lab-diagnosis")}
							>
								<Input
									value={draft.provisionalDiagnosis}
									onChange={(e) => {
										setDiagnosisEdited(true);
										set("provisionalDiagnosis", e.target.value);
									}}
									maxLength={LAB_LIMITS.text}
									placeholder="e.g. Suspected Ebola"
								/>
							</Field>
						</div>

						<div className="grid gap-4 sm:grid-cols-[auto_1fr_1fr] sm:items-start">
							<ChoiceQuestion
								id="lab-hospitalised"
								legend="Hospitalised more than 2 days?"
								value={draft.hospitalized}
								options={YES_NO}
								onChange={(v: LabYesNo) => set("hospitalized", v)}
								error={errorFor("lab-hospitalised")}
							/>
							{draft.hospitalized === "Yes" && (
								<>
									<Field
										label="Days in hospital"
										htmlFor="lab-days"
										required
										error={errorFor("lab-days")}
									>
										{text("hospitalizationDays", { inputMode: "numeric", autoComplete: "off" })}
									</Field>
									<Field label="Ward" htmlFor="lab-ward" required error={errorFor("lab-ward")}>
										{text("wardName")}
									</Field>
								</>
							)}
						</div>
						<div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start">
							<ChoiceQuestion
								id="lab-transferred-q"
								legend="Transferred from another facility?"
								value={draft.patientTransferred}
								options={YES_NO}
								onChange={(v: LabYesNo) => set("patientTransferred", v)}
								error={errorFor("lab-transferred-q")}
							/>
							{draft.patientTransferred === "Yes" && (
								<Field
									label="Transferred from"
									htmlFor="lab-transferred"
									required
									error={errorFor("lab-transferred")}
								>
									{text("transferredFrom")}
								</Field>
							)}
						</div>
						<div className="grid gap-4 sm:grid-cols-[auto_1fr_1fr] sm:items-start">
							<ChoiceQuestion
								id="lab-antibiotics-q"
								legend="On antibiotics?"
								value={draft.antibioticsUsed}
								options={YES_NO}
								onChange={(v: LabYesNo) => set("antibioticsUsed", v)}
								error={errorFor("lab-antibiotics-q")}
							/>
							{draft.antibioticsUsed === "Yes" && (
								<>
									<Field
										label="Which antibiotics"
										htmlFor="lab-antibiotics"
										required
										error={errorFor("lab-antibiotics")}
									>
										{text("antibioticsSpecify")}
									</Field>
									<Field label="For how long" htmlFor="lab-antibiotics-duration" optional>
										{text("antibioticsDuration", { placeholder: "e.g. 2 days" })}
									</Field>
								</>
							)}
						</div>
					</FormSection>

					<FormSection title="Specimen" divided>
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="min-w-0 space-y-4">
								<Field
									label="Specimen type"
									htmlFor="lab-specimen-type"
									required
									error={errorFor("lab-specimen-type")}
								>
									{(control) => (
										<Select value={draft.sampleType} onValueChange={(v) => set("sampleType", v)}>
											<SelectTrigger {...control}>
												<SelectValue placeholder="Choose the specimen" />
											</SelectTrigger>
											<SelectContent>
												{[...LAB_SAMPLE_TYPES, LAB_OTHER].map((s) => (
													<SelectItem key={s} value={s}>
														{s}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									)}
								</Field>
								{draft.sampleType === LAB_OTHER && (
									<Field
										label="Other specimen type"
										htmlFor="lab-specimen-other"
										required
										error={errorFor("lab-specimen-other")}
									>
										<Input
											value={draft.sampleTypeOther}
											onChange={(e) => set("sampleTypeOther", e.target.value)}
											maxLength={LAB_LIMITS.sampleType}
											placeholder="Which specimen?"
										/>
									</Field>
								)}
							</div>
							<Field
								label="Collected at"
								htmlFor="lab-collected-at"
								required
								error={errorFor("lab-collected-at")}
							>
								<Input
									type="datetime-local"
									value={draft.collectedAt}
									onChange={(e) => set("collectedAt", e.target.value)}
								/>
							</Field>
							<Field
								label="Collected by"
								htmlFor="lab-collected-by"
								required
								error={errorFor("lab-collected-by")}
							>
								{text("specimenCollectedBy")}
							</Field>
							<Field
								label="Specimen ID / barcode"
								htmlFor="lab-specimen-id"
								required
								error={errorFor("lab-specimen-id")}
								hint="The label on the tube — CPHL matches results to it."
							>
								{text("labSpecimenId", { autoComplete: "off", spellCheck: false })}
							</Field>
						</div>
						<Field
							label="Notes for the lab"
							htmlFor="lab-notes"
							optional
							error={errorFor("lab-notes")}
						>
							<Textarea
								value={draft.clinicalNotes}
								onChange={(e) => set("clinicalNotes", e.target.value)}
								maxLength={LAB_LIMITS.notes}
								placeholder="e.g. contact of a confirmed case; sample kept at 4°C"
								rows={3}
								className="min-h-[72px]"
							/>
						</Field>
					</FormSection>

					<FormSection
						title="Requesting officer"
						description="Your name and email are taken from your account."
						divided
					>
						<p className="text-sm font-medium">{requester || "Your account"}</p>
						<div className="grid gap-4 sm:grid-cols-2">
							<Field label="Cadre" htmlFor="lab-cadre" optional>
								{text("requesterCadre", { placeholder: "e.g. Surveillance Officer" })}
							</Field>
							<Field
								label="Telephone"
								htmlFor="lab-phone"
								optional
								hint="So the lab can reach you."
							>
								{text("requesterPhone", {
									type: "tel",
									inputMode: "tel",
									autoComplete: "tel",
								})}
							</Field>
						</div>
					</FormSection>
				</DialogBody>

				<div className="space-y-3">
					<FormErrorSummary
						title="Fix these before sending to CPHL"
						problems={shownProblems}
						// Inline errors carry the detail; this list is the index to
						// them, so it stays short beside the button: two columns, and
						// it scrolls rather than squeezing the form away on a phone.
						className="max-h-[22dvh] overflow-y-auto sm:[&_li]:break-inside-avoid sm:[&_ul]:columns-2 sm:[&_ul]:gap-x-8"
					/>
					<FormFooter status={status}>
						<Button variant="outline" onClick={() => onOpenChange(false)}>
							Cancel
						</Button>
						<Button onClick={submit} disabled={saving || !signal}>
							{saving && <Loader2 aria-hidden className="animate-spin" />}
							{saving ? "Sending…" : "Send to CPHL"}
						</Button>
					</FormFooter>
				</div>
			</DialogContent>
		</Dialog>
	);
}
