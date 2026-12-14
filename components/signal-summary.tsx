"use client";

import { useId, useMemo } from "react";

import { cn } from "@/lib/utils";

/** One read-only fact about the signal being worked. */
interface SummaryItem {
	label: string;
	value: string;
	/** Free text that reads as a paragraph: takes the card's full width and
	 *  keeps the reporter's line breaks. */
	wide?: boolean;
}

/** First-strong isolate: a part keeps its own direction when joined, so an
 *  Arabic name never drags the phone number after it into right-to-left. */
const isolate = (s: string) => `\u2068${s}\u2069`;

const COUNT = new Intl.NumberFormat("en-UG");
/** "1234567" → "1,234,567"; anything that is not a plain count stays as typed. */
const count = (s: string) => (/^\d+$/.test(s) ? COUNT.format(Number(s)) : s);

/** Past this a "short" fact reads as a sentence and gets the full width. */
const LONG_VALUE = 48;

function text(value: unknown): string {
	if (value == null) return "";
	const s = String(value).trim();
	// "0" is how an unset numeric field arrives from the API — a count of zero
	// affected people is not a fact worth a row.
	return s === "0" ? "" : s;
}

/** "Yes — Goma, DRC, 2–9 Dec", a bare "Yes"/"No", or "" when not answered. */
function travel(a: Record<string, unknown>): string {
	const answer = text(a.alertCaseHistoryOfTravel);
	if (answer !== "Yes") return answer === "No" ? "No" : "";
	const details = text(a.alertCaseTravelDetails);
	return details ? `Yes — ${details}` : "Yes";
}

/**
 * The read-only facts of a signal, in the order someone reads them: who, where,
 * from whom, and what was actually reported.
 *
 * Empty fields are dropped rather than shown blank, so the block is short on a
 * thin SMS report and long on a full one.
 */
export function buildSignalSummary(alert: unknown): SummaryItem[] {
	if (!alert) return [];
	const a = alert as Record<string, unknown>;

	const place = [
		text(a.alertCaseVillage) || text(a.village),
		text(a.alertCaseSubCounty) || text(a.subCounty),
		text(a.alertCaseDistrict),
	]
		.filter(Boolean)
		.map(isolate)
		.join(", ");

	const reporter = [text(a.personReporting), text(a.contactNumber)]
		.filter(Boolean)
		.map(isolate)
		.join(" · ");

	const items: SummaryItem[] = [
		{ label: "Signal", value: text(a.signalReported).replaceAll("_", " ") },
		{ label: "Case", value: text(a.alertCaseName) },
		{ label: "Location", value: place },
		{ label: "Reported by", value: reporter },
		{ label: "Source", value: text(a.sourceOfAlert) },
		{ label: "Number affected", value: count(text(a.numberAffected)) },
		{ label: "Occupation", value: text(a.alertCaseOccupation) },
		{ label: "Travel", value: travel(a) },
		{ label: "Symptoms", value: text(a.symptoms), wide: true },
		{
			label: "Description",
			value:
				text(a.briefDescription) || text(a.history) || text(a.narrative),
			wide: true,
		},
		{
			label: "Additional information",
			value: text(a.additionalInformation),
			wide: true,
		},
	];

	return items
		.filter((i) => i.value)
		.map((i) => ({ ...i, wide: i.wide || i.value.length > LONG_VALUE }));
}

/**
 * "The signal" card — what is being decided about, read-only.
 *
 * Every gate of the pipeline is a judgement about a report, so the report has
 * to be legible without leaving the dialog. Nothing here is editable: correcting
 * case data is the edit dialog's job, and conflating the two is what turned the
 * verification form into a case investigation in the first place.
 *
 * Shared by the verification and triage dialogs so the two gates show the same
 * facts in the same order — an operator moving between them is reading one
 * report, not learning two layouts.
 */
export function SignalSummaryCard({
	alert,
	className,
}: {
	alert: unknown;
	className?: string;
}) {
	const items = useMemo(() => buildSignalSummary(alert), [alert]);
	const headingId = `ss${useId().replace(/:/g, "")}`;
	if (items.length === 0) return null;

	// Carbon read-only fields: label (12/16, secondary) above value (14/18),
	// short facts flowing into as many columns as the dialog is wide, free
	// text full-width underneath. A fill, not a border, marks it read-only.
	return (
		<section
			aria-labelledby={headingId}
			className={cn("rounded-lg bg-muted/60 px-4 py-3.5", className)}
		>
			<h3 id={headingId} className="text-sm font-semibold leading-[18px] text-foreground">
				The signal
			</h3>
			<dl className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-x-8 gap-y-3">
				{items.map((item) => (
					<div
						key={item.label}
						className={cn("min-w-0", item.wide && "col-span-full")}
					>
						<dt className="text-xs leading-4 tracking-[0.32px] text-muted-foreground">
							{item.label}
						</dt>
						<dd
							className={cn(
								"mt-1 break-words text-sm leading-[18px] text-foreground",
								item.wide && "max-w-[75ch] whitespace-pre-line text-pretty",
							)}
						>
							{item.value}
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
