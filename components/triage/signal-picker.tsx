"use client";

import { useEffect, useId, useMemo, useState } from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { RadioMark } from "@/components/ui/radio-group";
import {
	ChoiceGroup,
	Field,
	FieldGroup,
	FieldHintText,
	RequiredMark,
} from "@/components/ui/field";
import { cn } from "@/lib/utils";
import {
	SIGNAL_DOMAIN_LABEL,
	SIGNAL_SETTING_LABEL,
	findSignal,
	normalizeSignalCode,
	signalMatches,
	type EbsSignal,
	type SignalDomain,
	type SignalSetting,
} from "@/lib/ebs-signals";
import { useEbsSignals } from "@/hooks/use-lookup-options";

/**
 * Picks the Annex I / Annex II signal a report matches.
 *
 * Naming the signal is what makes a report countable by TYPE — "how many CH1
 * signals did this district report" is unanswerable while the classification
 * lives only in free text. Triage is where it belongs: it is the first moment
 * someone reads the report against the list.
 *
 * Two deliberate properties:
 *
 *   - It is required (user's call, 2026-09-29): a report forwarded without a
 *     code never counts as a SIGNAL — the regional performance report measured
 *     695 forwarded-but-unnamed reports in 1–22 Sep alone. The guidelines still
 *     call the list a non-prescriptive guide, which is why each annex carries
 *     a catch-all for anything unusual (CH4 community, FH1 facility) and the
 *     copy points operators at it instead of at leaving the field blank.
 *   - The full definition is shown, not just the code. Operators pick the
 *     wording they recognise; a grid of bare codes would be guessed at.
 *
 * The setting is asked FIRST, as its own question, and the matching list is
 * rendered underneath the answer. Annex I and Annex II are two different lists
 * for two different detection points — a health worker reading case notes, a
 * VHT hearing something in a village — and an operator knows which one they are
 * in before they know which line of it they want. Showing all 34 entries at
 * once made them scroll past half a list that could not apply.
 */
/** Annex I and II are a guide, not a closed set; this is where an unusual
 * report that fits no specific line goes now that a signal is required. */
const CATCH_ALL_HINT =
	"Nothing specific fits? Use the catch-all for anything unusual — CH4 (community) or FH1 (health facility).";

export function SignalPicker({
	value,
	onChange,
	className,
}: {
	value: string | null;
	onChange: (code: string | null) => void;
	className?: string;
}) {
	const [query, setQuery] = useState("");
	const [setting, setSetting] = useState<SignalSetting | null>(null);
	// Admin-managed list (Administration -> Dropdown Options -> EBS Signals).
	// Retired signals are already excluded, so they can't be picked for new work.
	const signals = useEbsSignals();
	const uid = useId().replace(/:/g, "");
	const headingId = `sp${uid}-heading`;
	const hintId = `sp${uid}-hint`;

	const selected = normalizeSignalCode(value);
	const selectedSetting = findSignal(value)?.setting ?? null;

	// A re-triage arrives with a code already on the row: open on that code's own
	// list rather than back at a question the operator has already answered.
	useEffect(() => {
		if (selectedSetting) setSetting(selectedSetting);
	}, [selectedSetting]);

	// Grouped by domain within the chosen setting, so an animal-health signal is
	// never hunted for among twenty human ones.
	const groups = useMemo(() => {
		const matching = signals.filter(
			(s) => s.setting === setting && signalMatches(s, query),
		);
		const order: SignalDomain[] = ["human", "animal", "environment"];
		return order
			.map((domain) => ({
				domain,
				signals: matching.filter((s) => s.domain === domain),
			}))
			.filter((g) => g.signals.length > 0);
	}, [signals, query, setting]);

	const chooseSetting = (next: SignalSetting) => {
		setSetting(next);
		setQuery("");
		// The code on show must belong to the list on show, so
		// switching setting drops a pick from the other annex.
		if (selectedSetting && selectedSetting !== next) {
			onChange(null);
		}
	};

	return (
		<section aria-labelledby={headingId} className={cn("space-y-4", className)}>
			<div className="flex items-center justify-between gap-2">
				<h3
					id={headingId}
					className="text-sm font-semibold leading-6 text-foreground"
				>
					EBS signal
					<RequiredMark />
				</h3>
				{selected && (
					<button
						type="button"
						onClick={() => onChange(null)}
						className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>
						<X aria-hidden className="h-3.5 w-3.5" />
						Clear signal
					</button>
				)}
			</div>

			<FieldGroup
				legend={<span id={`sp${uid}-setting`}>Where was this signal detected?</span>}
			>
				<ChoiceGroup<SignalSetting>
					aria-labelledby={`sp${uid}-setting`}
					layout="grid"
					value={setting}
					onValueChange={chooseSetting}
					options={[
						{
							value: "community",
							label: "Community",
							description: "Annex II — VHT, village, school",
						},
						{
							value: "facility",
							label: "Health facility",
							description: "Annex I — clinician, health worker",
						},
					]}
				/>
			</FieldGroup>

			{setting === null ? (
				<FieldHintText>
					Pick a setting, then the signal this report matches. {CATCH_ALL_HINT}
				</FieldHintText>
			) : (
				<>
					<Field label="Search the signal list">
						{(control) => (
							<div className="relative">
								<Search
									aria-hidden
									className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
								/>
								<Input
									{...control}
									type="search"
									autoComplete="off"
									value={query}
									onChange={(e) => setQuery(e.target.value)}
									placeholder="e.g. bleeding, CH1, animal"
									className="pl-9"
								/>
							</div>
						)}
					</Field>

					{/* A real radio group (Tab in, arrow keys between signals), in the
					    dialog's own scroll rather than a second scroll box inside it.
					    Clicking the chosen signal again still clears it, as before. */}
					{groups.length === 0 ? (
						<p
							role="status"
							className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground text-pretty"
						>
							Nothing in {SIGNAL_SETTING_LABEL[setting]} matches “{query}”.
							Try another word, or clear the search and pick the catch-all for
							anything unusual.
						</p>
					) : (
						<RadioGroupPrimitive.Root
							value={selected ?? ""}
							onValueChange={(code) => onChange(code)}
							aria-labelledby={headingId}
							aria-describedby={hintId}
							aria-required
							className="space-y-4"
						>
							{groups.map((group) => {
								const groupId = `sp${uid}-${group.domain}`;
								return (
									<div
										key={group.domain}
										role="group"
										aria-labelledby={groupId}
										className="space-y-1"
									>
										<p
											id={groupId}
											className="text-xs font-semibold text-muted-foreground"
										>
											{SIGNAL_DOMAIN_LABEL[group.domain]}
										</p>
										{group.signals.map((signal) => (
											<SignalOption
												key={signal.code}
												signal={signal}
												selected={selected === signal.code}
												onDeselect={() => onChange(null)}
											/>
										))}
									</div>
								);
							})}
						</RadioGroupPrimitive.Root>
					)}

					<FieldHintText id={hintId}>{CATCH_ALL_HINT}</FieldHintText>
				</>
			)}
		</section>
	);
}

function SignalOption({
	signal,
	selected,
	onDeselect,
}: {
	signal: EbsSignal;
	selected: boolean;
	onDeselect: () => void;
}) {
	return (
		<RadioGroupPrimitive.Item
			value={signal.code}
			// Radix never un-checks a radio; picking the chosen signal again
			// clears it, which is how this list has always behaved.
			onClick={() => {
				if (selected) onDeselect();
			}}
			// A Carbon radio per line: the ring says which one is chosen, the
			// neutral row fill makes it findable again in a 20-line list.
			className={cn(
				"group flex w-full cursor-pointer items-start gap-3 rounded-md px-2 py-[7px] text-left outline-none transition-colors",
				"hover:bg-muted/60 data-[state=checked]:bg-muted",
			)}
		>
			<RadioMark />
			<span translate="no" className="w-10 shrink-0 font-mono text-xs font-semibold leading-[18px] tabular-nums text-muted-foreground group-data-[state=checked]:text-foreground">
				{signal.code}
			</span>
			<span className="min-w-0 flex-1 text-sm leading-[18px] text-foreground">
				{signal.label}
			</span>
		</RadioGroupPrimitive.Item>
	);
}
