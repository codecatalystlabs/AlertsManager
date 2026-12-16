"use client";

import { useMemo, useRef } from "react";
import { useSpotReport } from "@/hooks/workflows/use-spot-report";
import {
	Copy,
	FileDown,
	FileText,
	FileType2,
	ImagePlus,
	Loader2,
	Lock,
	RotateCcw,
	Siren,
	Trash2,
} from "lucide-react";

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
import { Field, FieldGroup, FormFooter } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RiskBadge } from "@/components/risk";
import { cn } from "@/lib/utils";
import { altCode } from "@/lib/alt-code";
import {
	SPOTREP_FIELDS,
	spotRepRows,
	toBulletLines,
	type SpotRepAlert,
	type SpotRepDraft,
	type SpotRepFieldKey,
} from "@/lib/spotrep";
import {
	SPOTREP_IMAGE_ACCEPT,
	SPOTREP_MAX_IMAGES,
	type SpotRepImage,
} from "@/lib/spotrep-images";

export function SpotRepDialog({
	open,
	onOpenChange,
	alert,
	loading,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** The signal this report is about. Null while the full record loads. */
	alert: SpotRepAlert | null;
	/** True while the page is fetching the complete alert. */
	loading?: boolean;
}) {
	const {
		draft,
		auto,
		restoredAt,
		images,
		setImages,
		tab,
		setTab,
		busy,
		alertId,
		district,
		mandated,
		confidential,
		setField,
		resetField,
		startFresh,
		markTouched,
		addImages,
		missing,
		ready,
		isInvalid,
		goToField,
		download,
		copyText,
	} = useSpotReport({ open, alert });
	const fileInput = useRef<HTMLInputElement>(null);

	const footerStatus =
		busy !== null ? (
			`Generating the ${busy === "pdf" ? "PDF" : "Word file"}…`
		) : missing.length > 0 ? (
			<>
				Still needed before you can issue it:{" "}
				{missing.map((label, i) => (
					<span key={label}>
						{i > 0 && ", "}
						<button
							type="button"
							onClick={() => goToField(label)}
							className="rounded-sm font-medium text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							{label}
						</button>
					</span>
				))}
				.
			</>
		) : (
			"Ready to issue."
		);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[92dvh] max-w-4xl flex-col">
				<DialogHeader className="space-y-1">
					<DialogTitle className="flex flex-wrap items-center gap-2 pr-6 text-base">
						<FileText aria-hidden className="h-4 w-4 shrink-0 text-primary" />
						Spot report — {altCode(alertId)}
						<RiskBadge level={alert?.riskLevel} />
					</DialogTitle>
					<DialogDescription className="sr-only">
						Review and issue the spot report.
					</DialogDescription>
				</DialogHeader>

				{loading || !draft ? (
					<div
						role="status"
						className="flex items-center gap-2 py-10 text-sm text-muted-foreground"
					>
						<Loader2 aria-hidden className="h-4 w-4 animate-spin" />
						Drafting the report from the signal record…
					</div>
				) : (
					<>
						<DialogBody className="space-y-3">
							{/* Why this report is being written. High and Very High events are
							    the ones the guidelines REQUIRE a spot report for; for a Low or
							    Moderate event the district is choosing to escalate, and saying
							    so is more useful than an identical banner on every report. */}
							<div
								className={cn(
									"flex items-start gap-2 rounded-lg border p-3 text-xs",
									mandated
										? "border-primary/30 bg-primary/5 text-primary"
										: "border-border bg-muted/40 text-muted-foreground"
								)}
							>
								<Siren aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
								<p className="leading-snug">
									{mandated ? (
										<>
											<strong>Spot report required.</strong> Address it to the Regional and National PHEOC.
										</>
									) : (
										<>
											Spot report optional for this {alert?.riskLevel || "unscored"} event.
										</>
									)}
								</p>
							</div>

							{/* A confidential signal's report: say so before anything is
							    issued, and say what the files will carry. */}
							{confidential && (
								<div
									role="note"
									className="flex items-start gap-2 rounded-lg border border-foreground/20 bg-muted p-3 text-xs text-foreground"
								>
									<Lock aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
									<p className="leading-snug">
										<strong>Confidential report.</strong> Exports are marked CONFIDENTIAL. Share only with intended recipients.
									</p>
								</div>
							)}

							{restoredAt && (
								<div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
									<span>
										Your unfinished draft from{" "}
										{new Date(restoredAt).toLocaleString()} was restored.
									</span>
									<Button
										variant="ghost"
										size="sm"
										className="h-7 px-2 text-xs text-amber-900 hover:bg-amber-100 hover:text-amber-950"
										onClick={startFresh}
									>
										Start fresh
									</Button>
								</div>
							)}

							<Tabs value={tab} onValueChange={setTab}>
								{/* Stays in view while the composer scrolls, so Preview is
								    one click away from any row. */}
								<div className="sticky top-0 z-10 bg-background py-1">
									<TabsList className="h-9">
										<TabsTrigger value="compose" className="h-7 px-3">
											Compose
										</TabsTrigger>
										<TabsTrigger value="preview" className="h-7 px-3">
											Preview
										</TabsTrigger>
									</TabsList>
								</div>

								<TabsContent value="compose" className="mt-3 space-y-5">
									{SPOTREP_FIELDS.filter(
										(f) => !f.key.startsWith("submitter")
									).map((field) => (
										<SpotRepField
											key={field.key}
											field={field}
											value={draft[field.key]}
											edited={Boolean(auto) && draft[field.key] !== auto![field.key]}
											invalid={isInvalid(field.key)}
											onChange={(value) => setField(field.key, value)}
											onBlur={() => markTouched(field.key)}
											onReset={() => resetField(field.key)}
										/>
									))}

									{/* The submitter — one row in the document, three inputs here
									    so the number is a field rather than something typed into
									    the end of a name and lost. */}
									<FieldGroup
										legend="Submitter"
									>
										<div className="grid gap-4 sm:grid-cols-3">
											<Field
												label="Name"
												htmlFor="spotrep-submitterName"
												required
												error={
													isInvalid("submitterName")
														? "Enter the name of the person accountable for this report."
														: undefined
												}
											>
												<Input
													value={draft.submitterName}
													onChange={(e) => setField("submitterName", e.target.value)}
													onBlur={() => markTouched("submitterName")}
												/>
											</Field>
											<Field label="Position" htmlFor="spotrep-submitterPosition" optional>
												<Input
													value={draft.submitterPosition}
													onChange={(e) =>
														setField("submitterPosition", e.target.value)
													}
													placeholder="e.g. DSFP"
												/>
											</Field>
											<Field
												label="Contact number"
												htmlFor="spotrep-submitterContact"
												optional
											>
												<Input
													value={draft.submitterContact}
													onChange={(e) =>
														setField("submitterContact", e.target.value)
													}
													type="tel"
													inputMode="tel"
													autoComplete="tel"
												/>
											</Field>
										</div>
									</FieldGroup>

									{/* Pictorials — the template's last row. */}
									<FieldGroup
										legend="Pictorials"
										optional
										hint={`Up to ${SPOTREP_MAX_IMAGES} photos.`}
									>
										<div className="space-y-3">
											<Button
												variant="outline"
												size="sm"
												disabled={images.length >= SPOTREP_MAX_IMAGES}
												onClick={() => fileInput.current?.click()}
											>
												<ImagePlus aria-hidden />
												{images.length > 0 ? "Attach more photos" : "Attach photos"}
											</Button>
											<input
												ref={fileInput}
												type="file"
												accept={SPOTREP_IMAGE_ACCEPT}
												multiple
												className="hidden"
												onChange={(e) => {
													void addImages(e.target.files);
													// Allow re-picking the same file after a removal.
													e.target.value = "";
												}}
											/>
											{images.length > 0 && (
												<ul className="grid gap-3 sm:grid-cols-2">
													{images.map((picture, index) => (
														// Keyed by position, not caption: a caption key
														// remounted the card on every keystroke and threw
														// focus out of the caption box.
														<li
															key={index}
															className="flex gap-3 rounded-md border border-border p-2"
														>
															{/* eslint-disable-next-line @next/next/no-img-element */}
															<img
																src={picture.dataUrl}
																alt={picture.caption.trim() || `Photo ${index + 1}`}
																className="h-16 w-16 shrink-0 rounded object-cover"
															/>
															<div className="min-w-0 flex-1 space-y-1.5">
																<Field
																	label={
																		<>
																			Caption
																			<span className="sr-only"> for photo {index + 1}</span>
																		</>
																	}
																	htmlFor={`spotrep-caption-${index}`}
																>
																	<Input
																		value={picture.caption}
																		onChange={(e) =>
																			setImages((prev) =>
																				prev.map((p, i) =>
																					i === index
																						? { ...p, caption: e.target.value }
																						: p
																				)
																			)
																		}
																		className="h-9"
																	/>
																</Field>
																<Button
																	variant="ghost-destructive"
																	size="sm"
																	className="-ml-2 h-8 px-2 text-xs"
																	onClick={() =>
																		setImages((prev) =>
																			prev.filter((_, i) => i !== index)
																		)
																	}
																>
																	<Trash2 aria-hidden />
																	Remove
																	<span className="sr-only"> photo {index + 1}</span>
																</Button>
															</div>
														</li>
													))}
												</ul>
											)}
										</div>
									</FieldGroup>
								</TabsContent>

								<TabsContent value="preview" className="mt-3">
									<SpotRepPreview
										draft={draft}
										district={district}
										images={images}
									/>
								</TabsContent>
							</Tabs>
						</DialogBody>

						<FormFooter status={footerStatus}>
							<div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
								<Button variant="outline" onClick={() => onOpenChange(false)}>
									Cancel
								</Button>
								<Button
									variant="ghost"
									onClick={copyText}
									disabled={!ready}
									title="Plain text, for a WhatsApp or SMS thread"
								>
									<Copy aria-hidden />
									Copy as text
								</Button>
								<Button
									variant="export"
									onClick={() => void download("pdf")}
									disabled={!ready || busy !== null}
									aria-busy={busy === "pdf" || undefined}
								>
									{busy === "pdf" ? (
										<Loader2 aria-hidden className="animate-spin" />
									) : (
										<FileDown aria-hidden />
									)}
									Download PDF
								</Button>
								<Button
									variant="export"
									onClick={() => void download("docx")}
									disabled={!ready || busy !== null}
									aria-busy={busy === "docx" || undefined}
								>
									{busy === "docx" ? (
										<Loader2 aria-hidden className="animate-spin" />
									) : (
										<FileType2 aria-hidden />
									)}
									Download Word
								</Button>
							</div>
						</FormFooter>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
}

/** One row of the composer. */
function SpotRepField({
	field,
	value,
	edited,
	invalid,
	onChange,
	onBlur,
	onReset,
}: {
	field: (typeof SPOTREP_FIELDS)[number];
	value: string;
	edited: boolean;
	/** Required, empty, and already left once — see `touched`. */
	invalid: boolean;
	onChange: (value: string) => void;
	onBlur: () => void;
	onReset: () => void;
}) {
	const id = `spotrep-${field.key}`;
	return (
		<Field
			label={field.label}
			htmlFor={id}
			required={field.required}
			hint={field.hint}
			error={
				invalid
					? `Fill in ${field.label} — the report cannot be issued without it.`
					: undefined
			}
			labelAside={
				<>
					{/* The rows nobody can look up say so on their face, so they are
					    not skipped as "another field the system filled in". */}
					{!field.derived && (
						<span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium leading-none text-amber-900">
							Yours to write
						</span>
					)}
					{field.derived && edited && (
						<Button
							variant="ghost"
							size="sm"
							className="-my-1 ml-auto h-6 px-2 text-xs text-muted-foreground"
							onClick={onReset}
						>
							<RotateCcw aria-hidden />
							Reset to record
							<span className="sr-only">: {field.label}</span>
						</Button>
					)}
				</>
			}
		>
			{field.multiline ? (
				<Textarea
					value={value}
					onChange={(e) => onChange(e.target.value)}
					onBlur={onBlur}
					rows={field.rows ?? 4}
					className="min-h-0 leading-relaxed"
				/>
			) : (
				<Input
					value={value}
					onChange={(e) => onChange(e.target.value)}
					onBlur={onBlur}
				/>
			)}
		</Field>
	);
}

/**
 * The report as it will be issued.
 *
 * Not decoration: a spot report is a document with a named submitter on it, and
 * "read it before you sign it" needs the thing to be readable AS a document
 * rather than as the form that produced it.
 */
function SpotRepPreview({
	draft,
	district,
	images,
}: {
	draft: SpotRepDraft;
	district: string;
	images: SpotRepImage[];
}) {
	const rows = useMemo(() => spotRepRows(draft), [draft]);
	return (
		<div className="rounded-lg border border-border bg-white p-4 text-xs leading-relaxed">
			<div className="mb-3 text-center">
				<p className="text-xs font-semibold text-muted-foreground">
					Republic of Uganda — Ministry of Health
				</p>
				<p className="text-xs font-bold uppercase text-primary">
					Office of the District Health Officer
					{district ? ` — ${district} District` : ""}
				</p>
			</div>
			<table className="w-full table-fixed border-collapse">
				<tbody>
					<tr>
						<td
							colSpan={2}
							className="border border-gray-300 bg-primary p-2 text-center text-sm font-bold text-primary-foreground"
						>
							{draft.title}
						</td>
					</tr>
					{rows.map((row) => (
						<tr key={row.label}>
							<td className="w-[26%] border border-gray-300 bg-gray-50 p-2 align-top font-semibold">
								{row.label}
							</td>
							<td className="border border-gray-300 p-2 align-top">
								{!row.value.trim() ? (
									<span className="italic text-muted-foreground">
										Not completed
									</span>
								) : row.bullets ? (
									<ul className="list-disc space-y-0.5 pl-4">
										{toBulletLines(row.value).map((line, i) => (
											<li key={i}>{line}</li>
										))}
									</ul>
								) : (
									row.value.split(/\n{2,}/).map((block, i) => (
										<p key={i} className={i > 0 ? "mt-2" : undefined}>
											{block.replace(/\n/g, " ")}
										</p>
									))
								)}
							</td>
						</tr>
					))}
					{images.length > 0 && (
						<tr>
							<td className="border border-gray-300 bg-gray-50 p-2 align-top font-semibold">
								Pictorials
							</td>
							<td className="border border-gray-300 p-2">
								<div className="flex flex-wrap gap-2">
									{images.map((picture, i) => (
										<figure key={i} className="w-32">
											{/* eslint-disable-next-line @next/next/no-img-element */}
											<img
												src={picture.dataUrl}
												alt={picture.caption}
												className="w-full rounded border border-gray-200"
											/>
											{picture.caption.trim() && (
												<figcaption className="mt-0.5 text-xs text-muted-foreground">
													{picture.caption}
												</figcaption>
											)}
										</figure>
									))}
								</div>
							</td>
						</tr>
					)}
				</tbody>
			</table>
		</div>
	);
}
