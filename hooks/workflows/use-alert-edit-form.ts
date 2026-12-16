"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { altCode } from "@/lib/alt-code";
import { AuthService, type Alert as ApiAlert } from "@/lib/auth";
import { parseNumberAffected } from "@/lib/alert-intake";
import { focusFirstInvalid } from "@/components/ui/field";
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

export interface AlertEditFormOptions {
	isOpen: boolean;
	onClose: () => void;
	alert: ApiAlert;
	onEditComplete: () => void;
}

/** Owns intake-field editing, validation, focus targets, and saving corrections. */
export function useAlertEditForm({
	isOpen,
	onClose,
	alert,
	onEditComplete,
}: AlertEditFormOptions) {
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

	const handleInputChange = (field: keyof typeof formData, value: string) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
	};

	const handleSubmit = async (e: FormEvent) => {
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

	return {
		sourceOptions,
		channelOptions,
		formData,
		setFormData,
		isSubmitting,
		error,
		success,
		formRef,
		fid,
		errorFor,
		handleInputChange,
		handleSubmit,
		problems,
	};
}
