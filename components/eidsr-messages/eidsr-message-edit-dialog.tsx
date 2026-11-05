"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Field, FormFooter, FormSection } from "@/components/ui/field";
import { AlertCircle, Loader2 } from "lucide-react";
import type { EidsrMessage } from "@/lib/eidsr-message-normalize";
import {
	eidsrMessageToEditForm,
	mergeEidsrMessages,
	resolveEidsrVerifyId,
	type EidsrMessageEditForm,
} from "@/lib/eidsr-message-normalize";
import { getEidsr6767ById } from "@/lib/fetch-eidsr-6767";
import { updateEidsrMessage } from "@/lib/fetch-eidsr-messages";
import { DistrictSelect } from "@/components/district-select";
import { useToast } from "@/hooks/use-toast";

interface EidsrMessageEditDialogProps {
	isOpen: boolean;
	onClose: () => void;
	message: EidsrMessage | null;
	onSaved: (message: EidsrMessage) => void;
}

const EMPTY_FORM: EidsrMessageEditForm = {
	personReporting: "",
	contactNumber: "",
	messageText: "",
	status: "",
	alertCaseDistrict: "",
	village: "",
	subCounty: "",
	symptoms: "",
	actions: "",
	feedback: "",
	sourceOfAlert: "",
	response: "",
	alertCaseName: "",
	alertCaseAge: "",
	alertCaseSex: "",
};

export function EidsrMessageEditDialog({
	isOpen,
	onClose,
	message,
	onSaved,
}: EidsrMessageEditDialogProps) {
	const { toast } = useToast();
	const [saving, setSaving] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [loadedMessage, setLoadedMessage] = useState<EidsrMessage | null>(
		null
	);
	const [form, setForm] = useState<EidsrMessageEditForm>(EMPTY_FORM);

	useEffect(() => {
		if (!isOpen || !message) {
			setLoadedMessage(null);
			setForm(EMPTY_FORM);
			setError(null);
			return;
		}

		let cancelled = false;
		setLoading(true);
		setError(null);
		setForm(eidsrMessageToEditForm(message));
		setLoadedMessage(message);

		void (async () => {
			try {
				const { message: fresh } = await getEidsr6767ById(message.id);
				if (cancelled) return;
				const merged = mergeEidsrMessages(message, fresh);
				setLoadedMessage(merged);
				setForm(eidsrMessageToEditForm(merged));
			} catch (err) {
				if (cancelled) return;
				const msg =
					err instanceof Error
						? err.message
						: "Could not load full record";
				setError(msg);
				setForm(eidsrMessageToEditForm(message));
				setLoadedMessage(message);
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();

		return () => {
			cancelled = true;
		};
	}, [isOpen, message]);

	const update = (field: keyof EidsrMessageEditForm, value: string) => {
		setForm((prev) => ({ ...prev, [field]: value }));
	};

	const handleSubmit = async () => {
		const target = loadedMessage ?? message;
		if (!target) return;
		setSaving(true);
		setError(null);
		try {
			const payload: Record<string, unknown> = { ...form };
			if (form.alertCaseAge.trim() !== "") {
				const age = Number(form.alertCaseAge);
				if (Number.isNaN(age)) {
					setError("Age must be a number");
					setSaving(false);
					return;
				}
				payload.alertCaseAge = age;
			} else {
				delete payload.alertCaseAge;
			}

			const updated = await updateEidsrMessage(
				resolveEidsrVerifyId(target),
				payload,
				target
			);
			toast({
				title: "Message updated",
				description: "6767 record saved successfully.",
			});
			onSaved(updated);
			onClose();
		} catch (err) {
			const msg =
				err instanceof Error ? err.message : "Failed to update message";
			setError(msg);
			toast({ title: "Update failed", description: msg, variant: "destructive" });
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="flex max-h-[92dvh] max-w-3xl flex-col">
				<DialogHeader>
					<DialogTitle>Edit 6767 record #{message?.id}</DialogTitle>
					<DialogDescription>
						Correct the details of this SMS (6767) record. Text fields are
						saved exactly as typed.
					</DialogDescription>
				</DialogHeader>

				<DialogBody className="space-y-5">
					{loading && (
						<p
							role="status"
							className="flex items-center gap-2 py-4 text-sm text-muted-foreground"
						>
							<Loader2 aria-hidden className="h-4 w-4 animate-spin" />
							Loading the full record…
						</p>
					)}

					{!loading && (
						<>
							<FormSection title="Report">
								<div className="grid gap-4 sm:grid-cols-2">
									<Field label="Reporter">
										<Input
											value={form.personReporting}
											onChange={(e) =>
												update("personReporting", e.target.value)
											}
											autoComplete="off"
										/>
									</Field>
									<Field label="Phone">
										<Input
											type="tel"
											inputMode="tel"
											autoComplete="off"
											value={form.contactNumber}
											onChange={(e) =>
												update("contactNumber", e.target.value)
											}
										/>
									</Field>
									<Field
										label="Status"
										hint="Saved exactly as typed. Keep the spelling the record already uses."
									>
										<Input
											value={form.status}
											onChange={(e) => update("status", e.target.value)}
											autoComplete="off"
											spellCheck={false}
										/>
									</Field>
									<Field label="Source of alert">
										<Input
											value={form.sourceOfAlert}
											onChange={(e) =>
												update("sourceOfAlert", e.target.value)
											}
											autoComplete="off"
										/>
									</Field>
								</div>
							</FormSection>

							<FormSection title="Case" divided>
								<div className="grid gap-4 sm:grid-cols-2">
									<Field label="Case name / disease" className="sm:col-span-2">
										<Input
											value={form.alertCaseName}
											onChange={(e) =>
												update("alertCaseName", e.target.value)
											}
											autoComplete="off"
										/>
									</Field>
									<Field label="Age" hint="Numbers only.">
										<Input
											type="number"
											inputMode="numeric"
											min={0}
											value={form.alertCaseAge}
											onChange={(e) =>
												update("alertCaseAge", e.target.value)
											}
										/>
									</Field>
									<Field
										label="Sex"
										hint="Saved exactly as typed, e.g. Male or Female."
									>
										<Input
											value={form.alertCaseSex}
											onChange={(e) =>
												update("alertCaseSex", e.target.value)
											}
											autoComplete="off"
										/>
									</Field>
								</div>
							</FormSection>

							<FormSection title="Location" divided>
								<div className="grid gap-4 sm:grid-cols-2">
									<Field label="Location / district" className="sm:col-span-2">
										{(control) => (
											<DistrictSelect
												id={control.id}
												value={form.alertCaseDistrict}
												onValueChange={(v) =>
													update("alertCaseDistrict", v)
												}
											/>
										)}
									</Field>
									<Field label="Village">
										<Input
											value={form.village}
											onChange={(e) => update("village", e.target.value)}
											autoComplete="off"
										/>
									</Field>
									<Field label="Sub-county">
										<Input
											value={form.subCounty}
											onChange={(e) => update("subCounty", e.target.value)}
											autoComplete="off"
										/>
									</Field>
								</div>
							</FormSection>

							<FormSection title="Notes" divided>
								<Field label="Symptoms / notes">
									<Textarea
										value={form.symptoms}
										onChange={(e) => update("symptoms", e.target.value)}
										rows={2}
									/>
								</Field>
								<Field label="Actions">
									<Input
										value={form.actions}
										onChange={(e) => update("actions", e.target.value)}
										autoComplete="off"
									/>
								</Field>
								<Field label="Feedback">
									<Input
										value={form.feedback}
										onChange={(e) => update("feedback", e.target.value)}
										autoComplete="off"
									/>
								</Field>
								<Field label="Message text">
									<Textarea
										value={form.messageText}
										onChange={(e) =>
											update("messageText", e.target.value)
										}
										rows={4}
									/>
								</Field>
							</FormSection>
						</>
					)}
				</DialogBody>

				<div className="space-y-3">
					{error && (
						<Alert variant="destructive">
							<AlertCircle aria-hidden className="h-4 w-4" />
							<AlertDescription>{error}</AlertDescription>
						</Alert>
					)}
					<FormFooter
						status={
							loading ? "You can save once the record has loaded." : undefined
						}
					>
						<Button variant="outline" onClick={onClose} disabled={saving}>
							Cancel
						</Button>
						<Button onClick={handleSubmit} disabled={saving || loading}>
							{saving && <Loader2 aria-hidden className="animate-spin" />}
							{saving ? "Saving…" : "Save changes"}
						</Button>
					</FormFooter>
				</div>
			</DialogContent>
		</Dialog>
	);
}
