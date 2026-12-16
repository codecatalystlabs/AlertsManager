"use client";

import { altCode } from "@/lib/alt-code";
import {
	useAlertEditForm,
	type AlertEditFormOptions,
} from "@/hooks/workflows/use-alert-edit-form";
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
} from "@/components/ui/field";
import { getLocalDateString } from "@/lib/utils";
import { alertStatus } from "@/constants";
import { CaseLocationSelect } from "@/components/case-location-select";

// One control height for the whole dialog.
const CONTROL = "h-9";

export function AlertEditDialog({
	isOpen,
	onClose,
	alert,
	onEditComplete,
}: AlertEditFormOptions) {
	const {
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
	} = useAlertEditForm({ isOpen, onClose, alert, onEditComplete });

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
					<DialogDescription className="sr-only">
						Edit the signal’s reported details.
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
