"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, Phone, PlaneLanding } from "lucide-react";

import { Field, NoteBlock, SectionHeader } from "@/components/alerts/detail-section";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/use-current-user";
import { usePoeRecord } from "@/hooks/use-poesgo";
import { signalActions } from "@/lib/access";
import { formatTableDateTime } from "@/lib/format-date";
import {
	POESGO_LANDED_ASSESSED,
	POESGO_LANDED_VERIFIED,
	poeFeedbackStatus,
	resendPoeFeedback,
	poesgoCodeLabel,
	poesgoDispositionLabel,
	poesgoSampleLabel,
	poesgoStatusLabel,
	poesgoVitalsLabel,
	type PoeFeedbackMessage,
	type PoeRecord,
	type PoesgoEvent,
} from "@/lib/poesgo";

/** Only an http(s) address becomes a link: the URL comes from another system. */
function safeHref(url: string | undefined): string | null {
	const value = (url ?? "").trim();
	return /^https?:\/\//i.test(value) ? value : null;
}

const clean = (value: string | null | undefined) => (value ?? "").trim();

/** "14:41" on the same day as `reference`, the full date and time otherwise. */
function timeOnDayOf(value: string | undefined, reference: string | undefined): string {
	if (!value) return "";
	const full = formatTableDateTime(value);
	const day = formatTableDateTime(reference ?? "").split(", ")[0];
	return day && full.startsWith(`${day}, `) ? full.slice(day.length + 2) : full;
}

/** A value that may run long (names from another system, lists): wraps. */
function LongField({ label, children }: { label: string; children: ReactNode }) {
	return (
		<Field label={label}>
			<p className="mt-0.5 text-sm leading-snug text-foreground [overflow-wrap:anywhere]">
				{children}
			</p>
		</Field>
	);
}

function referralSentence(event: PoesgoEvent, raisedAt: string): string {
	const referral = event.referral;
	const hospital = clean(referral?.hospital?.name);
	if (!hospital) return "";
	const parts = [hospital];
	const modes = (referral?.transport_modes ?? []).map((m) => poesgoCodeLabel(m).toLowerCase()).filter(Boolean);
	if (modes.length) parts.push(`by ${modes.join(" and ")}`);
	const dispatched = timeOnDayOf(referral?.dispatched_at, raisedAt);
	if (dispatched) parts.push(`dispatched ${dispatched}`);
	return parts.join(", ");
}

function arrivalSentence(event: PoesgoEvent, raisedAt: string): string {
	const travel = event.travel;
	if (!travel) return "";
	const parts: string[] = [];
	const when = timeOnDayOf(travel.arrival_at, raisedAt);
	if (when) parts.push(when);
	const vehicle = [poesgoCodeLabel(travel.conveyance_type).toLowerCase(), clean(travel.conveyance_identifier)]
		.filter(Boolean)
		.join(" ");
	if (vehicle) parts.push(`by ${vehicle}`);
	const from = clean(travel.embarkation_port_city);
	if (from) parts.push(`from ${from}`);
	return parts.join(" ");
}

function findingsSentence(event: PoesgoEvent): string {
	const clinical = event.clinical;
	if (!clinical) return "";
	const parts = [poesgoVitalsLabel(clinical.vitals)];
	const appearance = poesgoCodeLabel(clinical.general_appearance);
	if (appearance) parts.push(appearance);
	if (clinical.emergency_signs_present) parts.push("Emergency signs present");
	return parts.filter(Boolean).join(" · ");
}

/** What the reader should take from the panel before reading it. */
function arrivalNote(record: PoeRecord, officer: string): string {
	const poe = clean(record.poeName) || "the point of entry";
	if (record.landedStage === POESGO_LANDED_ASSESSED) {
		return `Triage, field verification and risk assessment were done at ${poe}${officer ? ` by ${officer}` : ""} and recorded here when the alert arrived. Feedback is the district's step, and it is sent back to the point of entry.`;
	}
	if (record.landedStage === POESGO_LANDED_VERIFIED) {
		return `Triage and field verification were done at ${poe}${officer ? ` by ${officer}` : ""} and recorded here when the alert arrived. Risk assessment is the district's step.`;
	}
	return `Sent by poesGo from ${poe}. The officer's triage and verification are shown here for context; they were not recorded as decisions on this signal.`;
}

/** Whether the district's feedback reached the point of entry. */
function FeedbackSent({ alertId, messages, onSent }: { alertId: number; messages: PoeFeedbackMessage[]; onSent: () => void }) {
	const can = signalActions(useCurrentUser()).feedback;
	const [sending, setSending] = useState(false);
	const [problem, setProblem] = useState("");
	if (messages.length === 0) return null;
	// A send takes under a minute; a message still pending after that was cut off.
	const unsent = messages.some(
		(m) => m.status !== "sent" && (m.status !== "pending" || Date.now() - Date.parse(m.createdAt) > 60_000)
	);

	const resend = async () => {
		setSending(true);
		setProblem("");
		try {
			await resendPoeFeedback(alertId);
			onSent();
		} catch (error) {
			setProblem(error instanceof Error ? error.message : "The feedback could not be sent.");
		} finally {
			setSending(false);
		}
	};

	return (
		<div className="space-y-1">
			<p className="text-xs font-medium text-muted-foreground">Feedback to the point of entry</p>
			<ul className="space-y-0.5">
				{messages.map((message) => (
					<li key={message.eventId} className="text-sm text-foreground [overflow-wrap:anywhere]">
						{poeFeedbackStatus(message)}
						<span className="text-muted-foreground">
							, {formatTableDateTime(message.sentAt ?? message.createdAt, "")}
						</span>
					</li>
				))}
			</ul>
			{unsent && can && (
				<Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" disabled={sending} onClick={() => void resend()}>
					{sending ? "Sending…" : "Send to poesGo again"}
				</Button>
			)}
			<p role="alert" className="text-xs text-destructive [overflow-wrap:anywhere]">
				{problem}
			</p>
		</div>
	);
}

/**
 * The point-of-entry record behind a signal poesGo sent: who screened the
 * traveller and where, what they found, what they did, and the link back to
 * the alert in poesGo.
 *
 * It repeats nothing the register's own sections already show (the traveller's
 * name, age and sex are under Case Information), and it is read-only: the POE's
 * decisions are history here, and risk assessment is recorded on its own form.
 */
export function PoeRecordPanel({ alertId, enabled = true }: { alertId: number; enabled?: boolean }) {
	const { record, loaded, loading, error, retry } = usePoeRecord(enabled ? alertId : null);

	const header = (aside?: ReactNode) => (
		<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
			<SectionHeader icon={PlaneLanding} title="Point of Entry Record" />
			{aside}
		</div>
	);

	if (loading || (!loaded && !error)) {
		return (
			<section className="space-y-1.5" aria-busy="true">
				{header()}
				<span className="sr-only">Loading the point-of-entry record…</span>
				<Skeleton className="h-9 w-full" />
				<div className="grid grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-3">
					{[0, 1, 2, 3, 4, 5].map((i) => (
						<Skeleton key={i} className="h-8" />
					))}
				</div>
			</section>
		);
	}

	if (error) {
		return (
			<section className="space-y-1.5">
				{header()}
				<div role="alert" className="flex flex-wrap items-center gap-2 text-xs text-destructive">
					<span className="min-w-0 [overflow-wrap:anywhere]">
						The point-of-entry record did not load. {error}
					</span>
					<Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={retry}>
						Try again
					</Button>
				</div>
			</section>
		);
	}

	if (!record) {
		return (
			<section className="space-y-1.5">
				{header()}
				<p className="text-xs text-muted-foreground">
					This signal came from poesGo, but this server holds no point-of-entry record for it.
					The officer&apos;s account is in the notes below.
				</p>
			</section>
		);
	}

	const event = record.event ?? {};
	const officer = clean(event.reporter?.name);
	const officerPhone = clean(event.reporter?.phone);
	const href = safeHref(event.alert?.url);
	const poesgoRef = record.poesgoAlertId ? `poesGo #${record.poesgoAlertId}` : "poesGo";
	const referral = referralSentence(event, record.raisedAt);
	const arrival = arrivalSentence(event, record.raisedAt);
	const findings = findingsSentence(event);
	const suspected = (event.clinical?.suspected_diseases ?? [])
		.slice()
		.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
		.map((d) => clean(d.name) || poesgoCodeLabel(d.code))
		.filter(Boolean);
	const exposures = (event.clinical?.exposures ?? [])
		.filter((e) => clean(e.response).toUpperCase() === "YES")
		.map((e) => clean(e.label) || poesgoCodeLabel(e.code))
		.filter(Boolean);
	const samples = (event.samples ?? []).map(poesgoSampleLabel);
	const status = clean(record.poesgoStatus).toUpperCase();
	const closeCategory = poesgoCodeLabel(event.alert?.close_category).toLowerCase();

	return (
		<section className="space-y-1.5">
			{header(
				href ? (
					<a
						href={href}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
					>
						Open {poesgoRef}
						<ExternalLink className="h-3.5 w-3.5" aria-hidden />
						<span className="sr-only">(opens poesGo in a new tab)</span>
					</a>
				) : (
					<span className="text-xs text-muted-foreground">{poesgoRef}</span>
				)
			)}

			<p
				role="note"
				className="rounded-md border border-foreground/15 bg-muted px-2.5 py-2 text-xs text-foreground text-pretty"
			>
				{arrivalNote(record, officer)}
			</p>

			<div className="grid grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-3">
				<LongField label="Point of Entry">
					{clean(record.poeName) || "—"}
					{clean(record.poeCode) && (
						<span className="text-muted-foreground"> ({record.poeCode})</span>
					)}
				</LongField>
				<Field label="POE Officer">
					<p className="mt-0.5 text-sm leading-snug text-foreground [overflow-wrap:anywhere]">
						{officer || "—"}
					</p>
					{officerPhone && (
						<p className="flex items-center gap-1.5 text-xs text-muted-foreground">
							<Phone className="h-3 w-3 shrink-0" aria-hidden />
							<a
								href={`tel:${officerPhone.replace(/[^\d+]/g, "")}`}
								className="rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
							>
								{officerPhone}
							</a>
						</p>
					)}
				</Field>
				<Field label="Raised at the POE" value={formatTableDateTime(record.raisedAt, "")} />
				<Field label="POE Screening Risk" value={poesgoCodeLabel(record.poesgoRiskLevel)} />
				<LongField label="Outcome at the POE">
					{poesgoDispositionLabel(event.clinical?.final_disposition) || "—"}
				</LongField>
				{referral && <LongField label="Referred to">{referral}</LongField>}
				{arrival && <LongField label="Arrived">{arrival}</LongField>}
				{findings && <LongField label="Findings">{findings}</LongField>}
				{suspected.length > 0 && <LongField label="Suspected">{suspected.join(", ")}</LongField>}
				{exposures.length > 0 && <LongField label="Exposures">{exposures.join("; ")}</LongField>}
				{samples.length > 0 && <LongField label="Samples">{samples.join("; ")}</LongField>}
			</div>

			<NoteBlock
				label={officer ? `Verification Note, ${officer}` : "Verification Note"}
				value={clean(event.assessment?.verification?.note)}
			/>
			<NoteBlock label="Handover Note to the Hospital" value={clean(event.referral?.handover_note)} />
			<FeedbackSent alertId={alertId} messages={record.feedback ?? []} onSent={retry} />

			{status && status !== "OPEN" && (
				<p className="text-xs text-muted-foreground">
					In poesGo this alert is now {poesgoStatusLabel(status).toLowerCase()}
					{closeCategory ? ` (${closeCategory})` : ""}, as of{" "}
					{formatTableDateTime(record.lastEventAt, "its last update")}. That does not change the
					signal here.
				</p>
			)}
		</section>
	);
}
