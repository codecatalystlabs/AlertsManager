"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangleIcon, LogIn, Home, FileDown, Loader2, Send, Phone } from "lucide-react";
import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import {
	downloadAlertConfirmationPdf,
	type AlertPdfData,
} from "@/lib/alert-pdf";
import Link from "next/link";
import {
	AddAlertForm,
	PUBLIC_DEFAULTS,
	type AlertFormValues,
	type AlertPayload,
} from "@/components/add-alert-form";
import { getLocalDateString, getLocalTimeString } from "@/lib/utils";
import { MohLogo } from "@/components/moh-logo";
import { FlagStripe } from "@/components/flag-stripe";
import { useIsAuthenticated } from "@/hooks/use-auth-status";

async function submitPublicAlert(
	payload: AlertPayload
): Promise<number | null> {
	const response = await fetch(`${getClientApiBaseUrl()}/alerts/create`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(payload),
	});

	if (!response.ok) {
		let errorMessage = "Failed to submit alert. Please try again.";
		try {
			const errorData = await response.json();
			errorMessage =
				errorData.message || errorData.error || errorMessage;
		} catch (e) {
			// Use default error message
		}
		throw new Error(errorMessage);
	}

	try {
		const created = await response.json();
		return created?.id ?? null;
	} catch (e) {
		// Created successfully, but no/invalid body — leave id null.
		return null;
	}
}

function toPdfData(
	values: AlertFormValues,
	createdId: number | null
): AlertPdfData {
	return {
		referenceId: createdId,
		submittedAt: new Date(),
		// The public form no longer asks for these — it submits "now" and the
		// PUBLIC_DEFAULTS intake labels. The receipt has to show what was
		// actually recorded, not the blank form fields.
		date: values.date || getLocalDateString(),
		time: values.time || getLocalTimeString(),
		status: values.status || PUBLIC_DEFAULTS.status,
		isTraumaDeath:
			values.status === "Dead" && values.traumaDeath !== ""
				? values.traumaDeath === "yes"
				: null,
		callTaker: values.callTaker || PUBLIC_DEFAULTS.callTaker,
		alertReportedBefore:
			values.alertReportedBefore === "yes"
				? "Yes"
				: values.alertReportedBefore === "no"
					? "No"
					: "",
		personReporting: values.personReporting,
		contactNumber: values.contactNumber,
		sourceOfAlert: values.sourceOfAlert || PUBLIC_DEFAULTS.sourceOfAlert,
		region: values.region,
		district: values.district,
		subCounty: values.subcounty,
		village: values.village,
		parish: values.parish,
		caseName: values.caseName,
		caseAge: values.caseAge,
		caseSex: values.caseSex,
		caseOccupation: values.caseOccupation,
		historyOfTravel:
			values.historyOfTravel === "yes"
				? "Yes"
				: values.historyOfTravel === "no"
					? "No"
					: "",
		travelDetails: values.historyOfTravel === "yes" ? values.travelDetails : "",
		nextOfKinName: values.nextOfKinName,
		nextOfKinPhone: values.nextOfKinPhone,
		caseDescription: values.caseDescription,
	};
}

export default function PublicAddAlertPage() {
	// Snapshot of the just-submitted alert, kept so the reporter can download
	// a PDF copy after the form has been reset.
	const [submittedAlert, setSubmittedAlert] = useState<AlertPdfData | null>(
		null
	);
	const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
	const [pdfError, setPdfError] = useState("");
	const isAuthenticated = useIsAuthenticated();

	const submitAlert = async (payload: AlertPayload) => {
		if (isAuthenticated) {
			const created = await AuthService.createAlert(payload);
			return created?.id ?? null;
		}
		return submitPublicAlert(payload);
	};

	const handleDownloadPdf = async () => {
		if (!submittedAlert) return;
		setIsDownloadingPdf(true);
		setPdfError("");
		try {
			await downloadAlertConfirmationPdf(submittedAlert);
		} catch (err) {
			setPdfError(
				err instanceof Error
					? err.message
					: "Could not generate the PDF. Please try again."
			);
		} finally {
			setIsDownloadingPdf(false);
		}
	};

	return (
		<div className="min-h-screen bg-gray-50">
			{/* Header */}
			<div className="bg-primary text-primary-foreground shadow-sm">
				<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
					<div className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between">
						<div className="flex min-w-0 items-center space-x-3">
							<MohLogo className="h-9 w-9" />
							<div className="min-w-0">
								<h1 className="text-base font-bold leading-tight">
									Uganda Health Alert System
								</h1>
								<p className="text-xs text-white/90">
									Ministry of Health Uganda
								</p>
							</div>
						</div>
						<div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
							{isAuthenticated ? (
								<>
									<Button asChild variant="inverse" size="sm" className="h-8">
										<Link href="/dashboard">
											<Home className="w-4 h-4" />
											Dashboard
										</Link>
									</Button>
									<Button
										variant="inverse"
										size="sm"
										className="h-8"
										onClick={() =>
											AuthService.signOutAndLeave("/add-alert")
										}
									>
										<LogIn className="w-4 h-4 rotate-180" />
										Logout
									</Button>
								</>
							) : (
								<>
									<Button asChild variant="inverse" size="sm" className="h-8">
										<Link href="/evd-definition" target="_blank">
											<Home className="w-4 h-4" />
											EVD Definition
										</Link>
									</Button>
									<Button asChild variant="inverse" size="sm" className="h-8">
										<Link href="/login">
											<LogIn className="w-4 h-4" />
											Login
										</Link>
									</Button>
								</>
							)}
						</div>
					</div>
				</div>
			</div>
			<FlagStripe />

			<div className="mx-auto max-w-7xl px-4 py-3 pb-20 sm:px-6 lg:px-8">
				{/* Main Form */}
				{/* The flag-gradient band is the page header above; a second
				    gradient bar on the card only repeated it. */}
				<Card>
					<CardHeader className="border-b">
						<CardTitle className="flex items-center gap-2 text-base font-semibold">
							<AlertTriangleIcon className="h-5 w-5 text-primary" aria-hidden />
							Report Health Alert
						</CardTitle>
					</CardHeader>
					<CardContent className="pt-3">
						<AddAlertForm
							submitAlert={submitAlert}
							successMessage="Alert submitted successfully."
							onSubmitStart={() => {
								setSubmittedAlert(null);
								setPdfError("");
							}}
							onSuccess={(values, createdId) =>
								setSubmittedAlert(
									toPdfData(values, createdId)
								)
							}
							successExtra={
								submittedAlert && (
									<>
										<div className="mt-2 flex flex-col gap-2 rounded-lg surface-success px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
											<p className="text-sm text-success">
												Keep a PDF copy for your records.
											</p>
											<Button
												type="button"
												onClick={handleDownloadPdf}
												disabled={isDownloadingPdf}
												aria-busy={isDownloadingPdf || undefined}
												variant="export"
												size="sm"
											>
												{isDownloadingPdf ? (
													<Loader2 className="animate-spin" aria-hidden />
												) : (
													<FileDown aria-hidden />
												)}
												{isDownloadingPdf
													? "Preparing PDF…"
													: "Download PDF copy"}
											</Button>
										</div>
										{pdfError && (
											<p className="mt-2 text-sm text-destructive">
												{pdfError}
											</p>
										)}
									</>
								)
							}
							renderActions={(isSubmitting) => (
								<div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur">
									<div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center sm:justify-end sm:px-6 lg:px-8">
										<Button
											type="submit"
											disabled={isSubmitting}
											className="w-full sm:w-auto"
										>
											<Send aria-hidden="true" />
											{isSubmitting
												? "Sending signal…"
												: "Send signal"}
										</Button>
									</div>
								</div>
							)}
						/>
					</CardContent>
				</Card>

				<aside
					aria-labelledby="emergency-heading"
					className="mt-4 rounded-lg border border-border bg-card p-4"
				>
					<div className="flex items-start gap-3">
						<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
							<Phone className="h-4 w-4" aria-hidden />
						</div>
						<div className="min-w-0">
							<h2 id="emergency-heading" className="text-sm font-semibold text-foreground">
								Medical emergency?
							</h2>
							<p className="mt-1 text-sm leading-relaxed text-muted-foreground">
								Call{" "}
								<a
									href="tel:0800100066"
									className="whitespace-nowrap rounded-sm font-medium text-foreground underline decoration-border-strong underline-offset-4 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
								>
									0800-100-066
								</a>{" "}
								(toll-free), SMS{" "}
								<a
									href="sms:6767"
									className="rounded-sm font-medium text-foreground underline decoration-border-strong underline-offset-4 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
								>
									6767
								</a>{" "}
								or{" "}
								<a
									href="sms:912"
									className="rounded-sm font-medium text-foreground underline decoration-border-strong underline-offset-4 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
								>
									912
								</a>
								, or go to the nearest health facility.
							</p>
						</div>
					</div>
				</aside>
			</div>
		</div>
	);
}
