"use client";

import { altCode } from "@/lib/alt-code";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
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
	CalendarIcon,
	CheckCircleIcon,
	FileText,
	HeartPulse,
	Loader2,
	MapPinIcon,
	PencilLine,
	UserIcon,
	XCircleIcon,
} from "lucide-react";
import {
	ChoiceGroup,
	Field,
	FieldGroup,
	FormErrorSummary,
	FormFooter,
	FormSection,
	RequiredLegend,
	focusFirstInvalid,
} from "@/components/ui/field";
import { AuthService, type Alert as ApiAlert } from "@/lib/auth";
import { getLocalDateString } from "@/lib/utils";
import { alertStatus } from "@/constants";
import { CaseLocationSelect } from "@/components/case-location-select";
import { parseNumberAffected } from "@/components/add-alert-form";
import {
	useChannelOfReportingOptions,
	useSourceOfAlertOptions,
} from "@/hooks/use-lookup-options";
import { useToast } from "@/hooks/use-toast";
import { HIDDEN_AFTER_SAVE_TEXT } from "@/lib/confidential";

/** Fields the edit form requires — unchanged; listed once for the per-field messages. */
const EDIT_REQUIRED = [
	"date",
	"time",
	"status",
	"personReporting",
	"contactNumber",
	"sourceOfAlert",
	"alertCaseName",
	"alertCaseAge",
	"alertCaseSex",
	"history",
] as const;
type EditField = (typeof EDIT_REQUIRED)[number];
const EDIT_MISSING: Record<EditField, string> = {
	date: "Enter the date the signal was detected.",
	time: "Enter the time it was detected.",
	status: "Choose the patient's status — Alive, Dead or Unknown.",
	personReporting: "Enter the reporter's name.",
	contactNumber: "Enter the reporter's phone number.",
	sourceOfAlert: "Choose where the signal came from.",
	alertCaseName: "Enter the patient's name.",
	alertCaseAge: "Enter the patient's age.",
	alertCaseSex: "Choose the patient's sex.",
	history: "Describe the signal.",
};

// One control height for the whole dialog.
const CONTROL = "h-9";

interface AlertEditDialogProps {
	isOpen: boolean;
	onClose: () => void;
	alert: ApiAlert;
	onEditComplete: () => void;
}

export function AlertEditDialog({
	isOpen,
	onClose,
	alert,
	onEditComplete,
}: AlertEditDialogProps) {
	const { toast } = useToast();
	// Admin-managed lists (Administration -> Dropdown Options).
	const sourceOptions = useSourceOfAlertOptions();
	const channelOptions = useChannelOfReportingOptions();
	// EXACTLY the fields the add-alert form collects, and nothing else.
	//
	// Editing a signal means correcting what was REPORTED — a misheard phone
	// number, the wrong subcounty, a name spelt wrong. Everything a signal
	// acquires afterwards (triage, verification, risk assessment, feedback) is
	// the output of a stage, recorded by the person who did that stage on the
	// form built for it, with its own audit entry and its own timestamps. This
	// dialog used to carry all of it — CIF number, response type, lab samples,
	// symptoms, and a whole Verification & Lab section — which meant anyone with
	// edit rights could rewrite a verification decision without going through
	// verification, and nothing recorded that they had.
	//
	// Keep this list in step with AlertFormValues in add-alert-form.tsx.
	const [formData, setFormData] = useState({
		date: "",
		time: "",
		callTaker: "",
		alertReportedBefore: "",
		personReporting: "",
		contactNumber: "",
		status: "",
		region: "",
		alertCaseDistrict: "",
		subCounty: "",
		alertCaseVillage: "",
		alertCaseParish: "",
		sourceOfAlert: "",
		channelOfReporting: "",
		alertCaseName: "",
		alertCaseAge: "",
		numberAffected: "",
		alertCaseSex: "",
		alertCaseOccupation: "",
		/** "" (not answered), "Yes" or "No". */
		alertCaseHistoryOfTravel: "",
		alertCaseTravelDetails: "",
		pointOfContactName: "",
		pointOfContactPhone: "",
		history: "",
	});

	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [showErrors, setShowErrors] = useState(false);
	const formRef = useRef<HTMLFormElement>(null);
	// Per-instance ids: this dialog can be open over a page that also renders
	// the add form, and bare "yes"/"male" ids would collide.
	const uid = useId().replace(/:/g, "");
	const fid = (name: string) => `edit${uid}-${name}`;

	// Initialize form data when alert changes
	useEffect(() => {
		if (isOpen && alert) {
			// Format date and time for input fields
			const alertDate = alert.date
				? new Date(alert.date).toISOString().split("T")[0]
				: "";
			const alertTime = alert.time
				? new Date(alert.time).toTimeString().slice(0, 5)
				: "";

			setFormData({
				date: alertDate,
				time: alertTime,
				callTaker: alert.callTaker || "",
				alertReportedBefore: alert.alertReportedBefore || "",
				personReporting: alert.personReporting || "",
				contactNumber: alert.contactNumber || "",
				status: alert.status || "",
				region: alert.region || "",
				alertCaseDistrict: alert.alertCaseDistrict || "",
				subCounty: alert.subCounty || "",
				alertCaseVillage: alert.alertCaseVillage || "",
				alertCaseParish: alert.alertCaseParish || "",
				sourceOfAlert: alert.sourceOfAlert || "",
				channelOfReporting: alert.channelOfReporting || "",
				alertCaseName: alert.alertCaseName || "",
				alertCaseAge:
					alert.alertCaseAge != null
						? alert.alertCaseAge.toString()
						: "",
				// Blank stays blank: "nobody recorded a number" and "zero people
				// are affected" are different answers, and only one means the
				// event is over.
				numberAffected:
					alert.numberAffected != null
						? String(alert.numberAffected)
						: "",
				alertCaseSex: alert.alertCaseSex || "",
				alertCaseOccupation: alert.alertCaseOccupation || "",
				alertCaseHistoryOfTravel:
					alert.alertCaseHistoryOfTravel === "Yes" || alert.alertCaseHistoryOfTravel === "No"
						? alert.alertCaseHistoryOfTravel
						: "",
				alertCaseTravelDetails: alert.alertCaseTravelDetails || "",
				pointOfContactName: alert.pointOfContactName || "",
				pointOfContactPhone: alert.pointOfContactPhone || "",
				history: alert.history || "",
			});
			setError(null);
			setSuccess(null);
			setShowErrors(false);
		}
	}, [isOpen, alert]);

	// The same required set as before — see the note in handleSubmit on why
	// geography is not part of it — now checked per field so each blank one
	// can say so where it is.
	const missingFields = useMemo(
		() => EDIT_REQUIRED.filter((f) => !formData[f]),
		[formData]
	);
	const errorFor = (field: EditField) =>
		showErrors && missingFields.includes(field) ? EDIT_MISSING[field] : undefined;

	const handleInputChange = (field: string, value: string) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		setIsSubmitting(true);
		setError(null);

		try {
			// The FIELDS match the add-alert form; the required set deliberately
			// does NOT adopt its geography rules.
			//
			// The add form requires region, district and subcounty of a NEW
			// signal, which is right at intake. Applying that to edits would
			// strand the records already here: 3,030 of 6,039 live alerts carry
			// no region and 3,928 no subcounty, so more than half the register
			// would refuse to save a corrected phone number until somebody
			// invented geography for a signal logged years ago. An edit is a
			// correction of what exists, not a re-creation of it.
			//
			// Status is required because nothing is missing one, so it costs
			// nothing and the label already says so.
			if (missingFields.length > 0) {
				setShowErrors(true);
				requestAnimationFrame(() => focusFirstInvalid(formRef.current));
				throw new Error(
					missingFields.length === 1
						? "One required field is still empty."
						: `${missingFields.length} required fields are still empty.`
				);
			}

			// Helper function to format time properly
			const formatTime = (timeString: string): string => {
				if (!timeString) return new Date().toISOString();

				// If it's in HH:MM format, create a proper date with today's date
				if (timeString.match(/^\d{2}:\d{2}$/)) {
					const today = new Date();
					const [hours, minutes] = timeString.split(":");
					today.setHours(
						parseInt(hours, 10),
						parseInt(minutes, 10),
						0,
						0
					);
					return today.toISOString();
				}

				// Fallback to current time
				return new Date().toISOString();
			};

			// ONLY the intake fields go up. Nothing is spread from `alert` first:
			// PUT /alerts/:id loads the row and parses the body ON TOP of it, so
			// a field the body omits keeps its stored value, while a field sent
			// as null would overwrite it. Spreading the whole alert object would
			// therefore push every stage's output back to the server on every
			// edit — and any of them the list response had dropped would be
			// written back as null.
			const alertData: Partial<ApiAlert> = {
				date: formData.date
					? new Date(formData.date).toISOString()
					: alert.date || new Date().toISOString(),
				time: formatTime(formData.time),
				callTaker: formData.callTaker,
				alertReportedBefore:
					formData.alertReportedBefore === "Yes" ? "Yes" : "No",
				personReporting: formData.personReporting,
				contactNumber: formData.contactNumber,
				status: formData.status || "Pending",
				region: formData.region,
				alertCaseDistrict: formData.alertCaseDistrict,
				subCounty: formData.subCounty,
				alertCaseVillage: formData.alertCaseVillage,
				alertCaseSubCounty: formData.subCounty,
				alertCaseParish: formData.alertCaseParish,
				sourceOfAlert: formData.sourceOfAlert,
				channelOfReporting: formData.channelOfReporting,
				alertCaseName: formData.alertCaseName,
				alertCaseAge: parseInt(formData.alertCaseAge) || 0,
				numberAffected: parseNumberAffected(formData.numberAffected),
				alertCaseSex: formData.alertCaseSex,
				alertCaseOccupation: formData.alertCaseOccupation.trim(),
				// Clearing the answer clears it on the server too (null = not answered).
				alertCaseHistoryOfTravel: formData.alertCaseHistoryOfTravel || null,
				alertCaseTravelDetails:
					formData.alertCaseHistoryOfTravel === "Yes"
						? formData.alertCaseTravelDetails.trim()
						: "",
				pointOfContactName: formData.pointOfContactName,
				pointOfContactPhone: formData.pointOfContactPhone,
				history: formData.history,
			};

			const saved = await AuthService.updateAlert(alert.id as number, alertData);

			setSuccess("Alert updated.");

			// Moved into a confidential district whose list does not name this
			// account: it is closed to them from now on, and they should know why
			// the row turns into a lock.
			toast({
				title: "Alert updated",
				description: saved?.hiddenAfterSave
					? `${altCode(alert.id)} has been updated. ${HIDDEN_AFTER_SAVE_TEXT}`
					: `${altCode(alert.id)} has been updated.`,
				duration: saved?.hiddenAfterSave ? 9000 : 5000,
			});

			setTimeout(() => {
				onEditComplete();
				onClose();
			}, 2000);
		} catch (err) {
			const errorMessage =
				err instanceof Error
					? err.message
					: "The alert could not be updated. Check your connection and try again.";

			setError(errorMessage);

			// Show error toast
			toast({
				title: "Update failed",
				description: errorMessage,
				variant: "destructive",
				duration: 5000,
			});
		} finally {
			setIsSubmitting(false);
		}
	};

	const problems = showErrors
		? missingFields.map((f) => ({ message: EDIT_MISSING[f], fieldId: fid(f) }))
		: [];

	return (
		<Dialog
			open={isOpen}
			onOpenChange={onClose}
		>
			<DialogContent className="flex max-h-[92dvh] max-w-4xl flex-col">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<PencilLine className="h-5 w-5 text-primary" aria-hidden />
						Edit {altCode(alert?.id)}
					</DialogTitle>
					<DialogDescription>
						Correct what was reported for this signal. Triage,
						verification, risk assessment and feedback are recorded
						on their own forms as the signal moves through the
						pipeline — they are not edited here.
					</DialogDescription>
				</DialogHeader>

				<form
					ref={formRef}
					onSubmit={handleSubmit}
					className="flex min-h-0 flex-1 flex-col gap-4"
				>
					<DialogBody className="space-y-5 pb-1">
						<RequiredLegend />

						<FormSection icon={CalendarIcon} title="Basic information">
							<div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-4">
								<Field label="Date detected" htmlFor={fid("date")} required error={errorFor("date")}>
									<Input
										type="date"
										max={getLocalDateString()}
										value={formData.date}
										onChange={(e) => handleInputChange("date", e.target.value)}
										required
										className={CONTROL}
									/>
								</Field>
								<Field label="Time detected" htmlFor={fid("time")} required error={errorFor("time")}>
									<Input
										type="time"
										value={formData.time}
										onChange={(e) => handleInputChange("time", e.target.value)}
										required
										className={CONTROL}
									/>
								</Field>
								<Field label="Call taker" htmlFor={fid("callTaker")} optional>
									<Input
										value={formData.callTaker}
										onChange={(e) => handleInputChange("callTaker", e.target.value)}
										placeholder="Officer's name"
										className={CONTROL}
									/>
								</Field>
								{/* Not part of the required set: a blank answer is saved as "No". */}
								<FieldGroup legend="Reported before?" optional>
									<ChoiceGroup
										value={formData.alertReportedBefore}
										onValueChange={(value) => handleInputChange("alertReportedBefore", value)}
										onClear={() => handleInputChange("alertReportedBefore", "")}
										options={[
											{ value: "Yes", label: "Yes" },
											{ value: "No", label: "No" },
										]}
									/>
								</FieldGroup>
							</div>
						</FormSection>

						<FormSection icon={UserIcon} title="Person reporting the signal" divided>
							<div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
								<Field label="Reporter name" htmlFor={fid("personReporting")} required error={errorFor("personReporting")}>
									<Input
										value={formData.personReporting}
										onChange={(e) => handleInputChange("personReporting", e.target.value)}
										required
										placeholder="Reporter's full name"
										autoComplete="off"
										className={CONTROL}
									/>
								</Field>
								<Field label="Reporter phone" htmlFor={fid("contactNumber")} required error={errorFor("contactNumber")}>
									<Input
										value={formData.contactNumber}
										onChange={(e) => handleInputChange("contactNumber", e.target.value)}
										required
										type="tel"
										inputMode="tel"
										autoComplete="off"
										placeholder="e.g. 0701 234567"
										className={CONTROL}
									/>
								</Field>
								<Field label="Source of signal" htmlFor={fid("sourceOfAlert")} required error={errorFor("sourceOfAlert")}>
									{(control) => (
										<Select
											onValueChange={(value) => handleInputChange("sourceOfAlert", value)}
											value={formData.sourceOfAlert}
										>
											<SelectTrigger {...control} className={CONTROL}>
												<SelectValue placeholder="Choose the signal source" />
											</SelectTrigger>
											<SelectContent>
												{sourceOptions.map((source) => (
													<SelectItem key={source} value={source}>
														{source}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									)}
								</Field>
								<Field label="Channel of reporting" htmlFor={fid("channelOfReporting")} optional>
									{(control) => (
										<Select
											onValueChange={(value) => handleInputChange("channelOfReporting", value)}
											value={formData.channelOfReporting}
										>
											<SelectTrigger {...control} className={CONTROL}>
												<SelectValue placeholder="Choose the channel" />
											</SelectTrigger>
											<SelectContent>
												{channelOptions.map((channel) => (
													<SelectItem key={channel} value={channel}>
														{channel}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									)}
								</Field>
								{/* The person's condition (Alive / Dead / Unknown), not a
								    workflow state — it was labelled "Signal Status". */}
								<Field label="Patient status" htmlFor={fid("status")} required error={errorFor("status")}>
									{(control) => (
										<Select
											onValueChange={(value) => handleInputChange("status", value)}
											value={formData.status}
										>
											<SelectTrigger {...control} className={CONTROL}>
												<SelectValue placeholder="Alive, dead or unknown" />
											</SelectTrigger>
											<SelectContent>
												{alertStatus?.map((status) => (
													<SelectItem key={status.name} value={status.name}>
														{status.name}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									)}
								</Field>
							</div>
						</FormSection>

						<FormSection icon={MapPinIcon} title="Signal location" divided>
							<div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
								<CaseLocationSelect
									idPrefix={fid("loc")}
									value={{
										region: formData.region,
										district: formData.alertCaseDistrict,
										subcounty: formData.subCounty,
									}}
									onChange={(loc) =>
										setFormData((prev) => ({
											...prev,
											region: loc.region,
											alertCaseDistrict: loc.district,
											subCounty: loc.subcounty,
										}))
									}
									triggerClassName={CONTROL}
								/>
								<Field label="Village" htmlFor={fid("alertCaseVillage")} optional>
									<Input
										value={formData.alertCaseVillage}
										onChange={(e) => handleInputChange("alertCaseVillage", e.target.value)}
										placeholder="Village name"
										className={CONTROL}
									/>
								</Field>
								<Field label="Parish" htmlFor={fid("alertCaseParish")} optional>
									<Input
										value={formData.alertCaseParish}
										onChange={(e) => handleInputChange("alertCaseParish", e.target.value)}
										placeholder="Parish name"
										className={CONTROL}
									/>
								</Field>
							</div>
						</FormSection>

						<FormSection icon={HeartPulse} title="Person affected" divided>
							<div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-4">
								<Field label="Patient name" htmlFor={fid("alertCaseName")} required error={errorFor("alertCaseName")}>
									<Input
										value={formData.alertCaseName}
										onChange={(e) => handleInputChange("alertCaseName", e.target.value)}
										required
										placeholder="Full name"
										autoComplete="off"
										className={CONTROL}
									/>
								</Field>
								<Field label="Patient age" htmlFor={fid("alertCaseAge")} required error={errorFor("alertCaseAge")}>
									<Input
										type="number"
										inputMode="numeric"
										value={formData.alertCaseAge}
										onChange={(e) => handleInputChange("alertCaseAge", e.target.value)}
										required
										placeholder="Years"
										min="0"
										max="150"
										className={CONTROL}
									/>
								</Field>
								<Field label="Number affected" htmlFor={fid("numberAffected")} optional hint="People or animals. An estimate is fine.">
									<Input
										type="number"
										inputMode="numeric"
										value={formData.numberAffected}
										onChange={(e) => handleInputChange("numberAffected", e.target.value)}
										placeholder="e.g. 3"
										min="0"
										max="1000000"
										className={CONTROL}
									/>
								</Field>
								<FieldGroup legend="Patient sex" required error={errorFor("alertCaseSex")}>
									<ChoiceGroup
										value={formData.alertCaseSex}
										onValueChange={(value) => handleInputChange("alertCaseSex", value)}
										aria-required
										aria-invalid={Boolean(errorFor("alertCaseSex"))}
										options={[
											{ value: "Male", label: "Male" },
											{ value: "Female", label: "Female" },
										]}
									/>
								</FieldGroup>
								<Field label="Occupation" htmlFor={fid("alertCaseOccupation")} optional className="sm:col-span-1 lg:col-span-2">
									<Input
										value={formData.alertCaseOccupation}
										onChange={(e) => handleInputChange("alertCaseOccupation", e.target.value)}
										placeholder="e.g. farmer, trader, health worker"
										autoComplete="off"
										maxLength={255}
										className={CONTROL}
									/>
								</Field>
								<FieldGroup legend="History of travel" optional className="sm:col-span-1 lg:col-span-2">
									<ChoiceGroup
										value={formData.alertCaseHistoryOfTravel}
										onValueChange={(value) => handleInputChange("alertCaseHistoryOfTravel", value)}
										onClear={() => handleInputChange("alertCaseHistoryOfTravel", "")}
										options={[
											{ value: "Yes", label: "Yes" },
											{ value: "No", label: "No" },
										]}
									/>
								</FieldGroup>
								{formData.alertCaseHistoryOfTravel === "Yes" && (
									<Field
										label="Travel details"
										htmlFor={fid("alertCaseTravelDetails")}
										optional
										className="col-span-full"
										hint="Where they went, when, and how long they stayed."
									>
										<Textarea
											value={formData.alertCaseTravelDetails}
											onChange={(e) => handleInputChange("alertCaseTravelDetails", e.target.value)}
											rows={2}
											placeholder="e.g. Kasese to Goma, DRC, 2–9 December; came back by bus"
											className="min-h-16"
										/>
									</Field>
								)}
								<Field label="Next of kin name" htmlFor={fid("pointOfContactName")} optional className="sm:col-span-1 lg:col-span-2">
									<Input
										value={formData.pointOfContactName}
										onChange={(e) => handleInputChange("pointOfContactName", e.target.value)}
										placeholder="Full name"
										autoComplete="off"
										className={CONTROL}
									/>
								</Field>
								<Field label="Next of kin phone" htmlFor={fid("pointOfContactPhone")} optional className="sm:col-span-1 lg:col-span-2">
									<Input
										value={formData.pointOfContactPhone}
										onChange={(e) => handleInputChange("pointOfContactPhone", e.target.value)}
										type="tel"
										inputMode="tel"
										autoComplete="off"
										placeholder="e.g. 0701 234567"
										className={CONTROL}
									/>
								</Field>
							</div>
						</FormSection>

						<FormSection icon={FileText} title="What happened" divided>
							<Field
								label="Signal description"
								htmlFor={fid("history")}
								required
								error={errorFor("history")}
								hint="The suspected condition, signs and symptoms, date of onset, and the age and sex of those affected."
							>
								<Textarea
									value={formData.history}
									onChange={(e) => handleInputChange("history", e.target.value)}
									required
									rows={4}
									placeholder="What happened, when it started, and anything else that helps verification"
									className="min-h-24 text-sm"
								/>
							</Field>
						</FormSection>
					</DialogBody>

					{/* Messages sit beside Save, where the person is looking. */}
					<div className="space-y-2">
						<FormErrorSummary problems={problems} title="Fill in these fields to save" />
						{error && problems.length === 0 && (
							<Alert role="alert" className="surface-danger py-2">
								<XCircleIcon className="h-4 w-4 text-destructive" aria-hidden />
								<AlertDescription className="font-medium text-destructive">
									{error}
								</AlertDescription>
							</Alert>
						)}
						{success && (
							<Alert role="status" className="surface-success py-2">
								<CheckCircleIcon className="h-4 w-4 text-success" aria-hidden />
								<AlertDescription className="font-medium text-foreground">
									{success}
								</AlertDescription>
							</Alert>
						)}
					</div>

					<FormFooter className="-mx-6 -mb-1 px-6 sm:-mx-7 sm:px-7">
						<Button type="button" variant="outline" onClick={onClose}>
							Cancel
						</Button>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
									Saving…
								</>
							) : (
								"Save changes"
							)}
						</Button>
					</FormFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
