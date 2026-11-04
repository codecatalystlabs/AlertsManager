"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import hotToast from "react-hot-toast";
import { ArrowLeftRight, FlaskConical, Loader2, Plus, X } from "lucide-react";

import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<fieldset className="space-y-2 rounded-lg border border-gray-200 p-3">
			<legend className="px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
				{title}
			</legend>
			{children}
		</fieldset>
	);
}

/** The red asterisk on a field CPHL requires. */
function RequiredMark() {
	return (
		<span className="ml-0.5 text-red-600" aria-hidden="true">
			*
		</span>
	);
}

/** A labelled input. Every field is required unless marked `optional`. */
function Field({
	label,
	htmlFor,
	optional,
	className,
	children,
}: {
	label: string;
	htmlFor?: string;
	optional?: boolean;
	className?: string;
	children: ReactNode;
}) {
	return (
		<div className={cn("space-y-1", className)}>
			<Label htmlFor={htmlFor} className="text-xs">
				{label}
				{optional ? (
					<span className="text-muted-foreground"> (optional)</span>
				) : (
					<RequiredMark />
				)}
			</Label>
			{children}
		</div>
	);
}

/** A two-or-more-way choice as buttons: every option visible, one click. */
function Choice<T extends string>({
	value,
	options,
	onChange,
	label,
}: {
	value: T | "";
	options: readonly T[];
	onChange: (v: T) => void;
	label: string;
}) {
	return (
		<div role="radiogroup" aria-label={label} className="flex gap-1">
			{options.map((o) => (
				<button
					key={o}
					type="button"
					role="radio"
					aria-checked={value === o}
					onClick={() => onChange(o)}
					className={cn(
						"h-8 min-w-[3.5rem] rounded-md border px-2.5 text-xs font-medium transition-colors",
						value === o
							? "border-uganda-red bg-uganda-red text-white"
							: "border-gray-200 hover:bg-gray-50"
					)}
				>
					{o}
				</button>
			))}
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
	const text = (key: keyof LabRequestDraft, id: string, props: { placeholder?: string } = {}) => (
		<Input
			id={id}
			value={draft[key] as string}
			onChange={(e) => set(key, e.target.value as never)}
			maxLength={LAB_LIMITS.text}
			className="h-8 text-xs"
			{...props}
		/>
	);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 text-base">
						<FlaskConical className="h-4 w-4 text-uganda-red" />
						Request lab test — {altCode(signal?.id)}
					</DialogTitle>
					<DialogDescription className="text-xs">
						Sends a surveillance request to CPHL (IRRDS). Pre-filled from the signal —
						check every field; what you send is what the laboratory records. Fields marked{" "}
						<span className="text-red-600">*</span> are required.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-3">
					<div className="rounded-lg border border-gray-200 bg-gray-50/60 p-3">
						<p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
							Case
						</p>
						<p className="text-sm font-medium">{name || "Name not recorded"}</p>
						{who && <p className="text-xs text-muted-foreground">{who}</p>}
						{disease && (
							<p className="text-xs text-muted-foreground">Suspected: {disease}</p>
						)}
					</div>

					{earlier.length > 0 && (
						<div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
							<p className="text-[10px] font-semibold uppercase tracking-wide text-amber-800">
								Already requested on this signal
							</p>
							<ul className="mt-1 space-y-1">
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
												"rounded border px-1.5 py-px text-[10px] font-medium",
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

					<Section title="Test">
						<div className="grid gap-3 sm:grid-cols-2">
							<Field label="Disease to test for">
								<Select
									value={draft.subDiseaseId ? String(draft.subDiseaseId) : ""}
									onValueChange={chooseDisease}
									disabled={loadingDiseases || subDiseases.length === 0}
								>
									<SelectTrigger className="h-8 text-xs">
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
												<SelectLabel className="text-[10px] uppercase tracking-wide text-muted-foreground">
													{g.syndrome}
												</SelectLabel>
												{g.items.map((d) => (
													<SelectItem key={d.id} value={String(d.id)} className="text-xs">
														{d.name}
													</SelectItem>
												))}
											</SelectGroup>
										))}
									</SelectContent>
								</Select>
								{diseasesError && (
									<p className="text-[11px] text-destructive">{diseasesError}</p>
								)}
							</Field>
							<div>
								<LabFacilityPicker
									label="Requesting facility"
									required
									value={draft.facilityName}
									facilityId={draft.facilityId}
									onChange={(facilityName, facilityId) =>
										setDraft((d) => ({ ...d, facilityName, facilityId }))
									}
									defaultDistrict={signal?.alertCaseDistrict ?? undefined}
									placeholder="Search the facility sending the sample…"
								/>
							</div>
						</div>
					</Section>

					<Section title="Patient">
						<div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
							<Field label="Surname" htmlFor="lab-surname">
								{text("patientSurname", "lab-surname")}
							</Field>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								className="h-8 px-2"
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
								<ArrowLeftRight className="h-3.5 w-3.5" />
							</Button>
							<Field label="Other names" htmlFor="lab-other-names">
								{text("patientOtherNames", "lab-other-names")}
							</Field>
						</div>
						<div className="grid gap-3 sm:grid-cols-4">
							<Field label="Patient number" htmlFor="lab-patient-number">
								{text("patientNumber", "lab-patient-number", { placeholder: "OPD/IP no." })}
							</Field>
							<Field label="Date of birth" htmlFor="lab-dob">
								<Input
									id="lab-dob"
									type="date"
									value={draft.dateOfBirth}
									onChange={(e) => set("dateOfBirth", e.target.value)}
									className="h-8 text-xs"
								/>
								{!draft.dateOfBirth && dobEstimate && (
									<button
										type="button"
										className="text-[11px] text-uganda-red underline-offset-2 hover:underline"
										onClick={() => set("dateOfBirth", dobEstimate)}
									>
										Estimate from age
									</button>
								)}
							</Field>
							<Field label="Age" htmlFor="lab-age">
								{text("age", "lab-age", { placeholder: "e.g. 32 years" })}
							</Field>
							<Field label="Sex">
								<Choice
									label="Sex"
									value={draft.sex as "Male" | "Female" | ""}
									options={["Male", "Female"] as const}
									onChange={(v) => set("sex", v)}
								/>
							</Field>
						</div>
						<div className="grid gap-3 sm:grid-cols-3">
							<Field label="District of residence" htmlFor="lab-district">
								{text("residenceDistrict", "lab-district")}
							</Field>
							<Field label="Sub-county" htmlFor="lab-subcounty">
								{text("residenceSubCounty", "lab-subcounty")}
							</Field>
							<Field label="Village" htmlFor="lab-village">
								{text("residenceVillage", "lab-village")}
							</Field>
						</div>
					</Section>

					<Section title="Clinical">
						<Field label="Clinical signs">
							<div className="flex flex-wrap gap-1.5">
								{draft.clinicalSigns.map((s) => (
									<span
										key={s}
										className="inline-flex items-center gap-1 rounded-md border border-uganda-red bg-uganda-red px-2 py-1 text-[11px] font-medium text-white"
									>
										{s}
										<button type="button" aria-label={`Remove ${s}`} onClick={() => removeSign(s)}>
											<X className="h-3 w-3" />
										</button>
									</span>
								))}
								{draft.clinicalSigns.length === 0 && (
									<span className="text-[11px] text-muted-foreground">
										None recorded on the signal — add at least one.
									</span>
								)}
							</div>
							<div className="flex gap-1.5">
								<Input
									value={otherSign}
									onChange={(e) => setOtherSign(e.target.value)}
									onKeyDown={(e) => {
										if (e.key === "Enter") {
											e.preventDefault();
											addSign();
										}
									}}
									maxLength={LAB_LIMITS.signLength}
									placeholder="Add a sign — type it and press Enter"
									className="h-8 text-xs"
								/>
								<Button
									type="button"
									variant="outline"
									size="sm"
									className="h-8"
									onClick={addSign}
									disabled={!otherSign.trim()}
								>
									<Plus className="h-3.5 w-3.5" />
								</Button>
							</div>
						</Field>
						<div className="grid gap-3 sm:grid-cols-3">
							<Field label="Symptom onset" htmlFor="lab-onset" optional>
								<Input
									id="lab-onset"
									type="date"
									value={draft.symptomOnsetDate}
									onChange={(e) => set("symptomOnsetDate", e.target.value)}
									className="h-8 text-xs"
								/>
							</Field>
							<Field label="Patient status">
								<Choice
									label="Patient status"
									value={draft.patientStatus}
									options={["Alive", "Dead"] as const}
									onChange={(v) => set("patientStatus", v)}
								/>
							</Field>
							<Field label="Provisional diagnosis" htmlFor="lab-diagnosis">
								<Input
									id="lab-diagnosis"
									value={draft.provisionalDiagnosis}
									onChange={(e) => {
										setDiagnosisEdited(true);
										set("provisionalDiagnosis", e.target.value);
									}}
									maxLength={LAB_LIMITS.text}
									placeholder="e.g. Suspected Ebola"
									className="h-8 text-xs"
								/>
							</Field>
						</div>

						<div className="grid gap-3 sm:grid-cols-[auto_1fr_1fr] sm:items-end">
							<Field label="Hospitalised more than 2 days?">
								<Choice
									label="Hospitalised more than 2 days"
									value={draft.hospitalized}
									options={YES_NO}
									onChange={(v: LabYesNo) => set("hospitalized", v)}
								/>
							</Field>
							{draft.hospitalized === "Yes" && (
								<>
									<Field label="Days in hospital" htmlFor="lab-days">
										{text("hospitalizationDays", "lab-days")}
									</Field>
									<Field label="Ward" htmlFor="lab-ward">
										{text("wardName", "lab-ward")}
									</Field>
								</>
							)}
						</div>
						<div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-end">
							<Field label="Transferred from another facility?">
								<Choice
									label="Transferred from another facility"
									value={draft.patientTransferred}
									options={YES_NO}
									onChange={(v: LabYesNo) => set("patientTransferred", v)}
								/>
							</Field>
							{draft.patientTransferred === "Yes" && (
								<Field label="Transferred from" htmlFor="lab-transferred">
									{text("transferredFrom", "lab-transferred")}
								</Field>
							)}
						</div>
						<div className="grid gap-3 sm:grid-cols-[auto_1fr_1fr] sm:items-end">
							<Field label="On antibiotics?">
								<Choice
									label="On antibiotics"
									value={draft.antibioticsUsed}
									options={YES_NO}
									onChange={(v: LabYesNo) => set("antibioticsUsed", v)}
								/>
							</Field>
							{draft.antibioticsUsed === "Yes" && (
								<>
									<Field label="Which antibiotics" htmlFor="lab-antibiotics">
										{text("antibioticsSpecify", "lab-antibiotics")}
									</Field>
									<Field label="For how long" htmlFor="lab-antibiotics-duration" optional>
										{text("antibioticsDuration", "lab-antibiotics-duration", {
											placeholder: "e.g. 2 days",
										})}
									</Field>
								</>
							)}
						</div>
					</Section>

					<Section title="Specimen">
						<div className="grid gap-3 sm:grid-cols-2">
							<Field label="Specimen type">
								<Select value={draft.sampleType} onValueChange={(v) => set("sampleType", v)}>
									<SelectTrigger className="h-8 text-xs">
										<SelectValue placeholder="Choose the specimen" />
									</SelectTrigger>
									<SelectContent>
										{[...LAB_SAMPLE_TYPES, LAB_OTHER].map((s) => (
											<SelectItem key={s} value={s} className="text-xs">
												{s}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								{draft.sampleType === LAB_OTHER && (
									<Input
										value={draft.sampleTypeOther}
										onChange={(e) => set("sampleTypeOther", e.target.value)}
										maxLength={LAB_LIMITS.sampleType}
										placeholder="Which specimen?"
										className="h-8 text-xs"
									/>
								)}
							</Field>
							<Field label="Collected at" htmlFor="lab-collected-at">
								<Input
									id="lab-collected-at"
									type="datetime-local"
									value={draft.collectedAt}
									onChange={(e) => set("collectedAt", e.target.value)}
									className="h-8 text-xs"
								/>
							</Field>
							<Field label="Collected by" htmlFor="lab-collected-by">
								{text("specimenCollectedBy", "lab-collected-by")}
							</Field>
							<Field label="Specimen ID / barcode" htmlFor="lab-specimen-id">
								{text("labSpecimenId", "lab-specimen-id", {
									placeholder: "The label on the tube — CPHL matches results to it",
								})}
							</Field>
						</div>
						<Field label="Notes for the lab" htmlFor="lab-notes" optional>
							<Textarea
								id="lab-notes"
								value={draft.clinicalNotes}
								onChange={(e) => set("clinicalNotes", e.target.value)}
								maxLength={LAB_LIMITS.notes}
								placeholder="e.g. contact of a confirmed case; sample kept at 4°C"
								className="min-h-[56px] text-xs"
							/>
						</Field>
					</Section>

					<Section title="Requesting officer">
						<p className="text-xs">
							{requester || "Your account"}
							<span className="text-muted-foreground"> — name and email from your account</span>
						</p>
						<div className="grid gap-3 sm:grid-cols-2">
							<Field label="Cadre" htmlFor="lab-cadre" optional>
								{text("requesterCadre", "lab-cadre", { placeholder: "e.g. Surveillance Officer" })}
							</Field>
							<Field label="Telephone" htmlFor="lab-phone" optional>
								{text("requesterPhone", "lab-phone", { placeholder: "So the lab can reach you" })}
							</Field>
						</div>
					</Section>

					{problems.length > 0 && (
						<ul className="space-y-0.5 rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-700">
							{problems.map((p) => (
								<li key={p}>{p}</li>
							))}
						</ul>
					)}
				</div>

				<div className="flex justify-end gap-2">
					<Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button size="sm" onClick={submit} disabled={saving || !signal}>
						{saving && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />}
						Send to CPHL
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}
