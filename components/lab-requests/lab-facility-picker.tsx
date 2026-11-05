"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Loader2, Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldHintText, FieldMessage, RequiredMark } from "@/components/ui/field";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatTableDateTime } from "@/lib/format-date";
import { useLabFacilities } from "@/hooks/use-lab-requests";
import type { LabFacility } from "@/lib/lab-requests-api";

/**
 * A signal's district as CPHL names it: CPHL drops the " District" suffix and
 * files a city under its district ("Mbarara City" is in "Mbarara").
 */
function matchCphlDistrict(district: string | undefined, districts: string[]): string {
	const want = (district ?? "")
		.trim()
		.replace(/\s+(district|city)$/i, "")
		.toLowerCase();
	if (!want) return "";
	return districts.find((d) => d.toLowerCase() === want) ?? "";
}

/**
 * Pick the requesting facility from CPHL's own facility register
 * (GET /lab-facilities, synced daily from CPHL's GET /api/facilities).
 *
 * Not the Master Facility List: CPHL identifies the facility by the DHIS2 code
 * on ITS register, under its own names. A facility CPHL has no DHIS2 code for
 * is shown — so a person searching for it learns why — but cannot be picked.
 *
 * Like FacilityPicker, the search box doubles as the selection display, and
 * editing the text away from the chosen name drops the selection, so the form
 * never sends a facility the person can no longer see.
 *
 * Labelled like a kit `Field`: the label names the search box (htmlFor), the
 * list status and freshness line describe it, and `error` marks it invalid.
 */
export function LabFacilityPicker({
	value,
	facilityId,
	onChange,
	/** Seeds the district filter — usually the signal's own district. */
	defaultDistrict,
	label = "Requesting facility",
	required,
	placeholder = "Search CPHL's facility list…",
	disabled,
	id,
	error,
}: {
	/** The selected facility's name, or "" for none. */
	value: string;
	facilityId: number | null;
	onChange: (name: string, id: number | null) => void;
	defaultDistrict?: string;
	label?: string;
	required?: boolean;
	placeholder?: string;
	disabled?: boolean;
	/** Id of the search box, so a form's error summary can link to it. */
	id?: string;
	/** The problem and the fix, shown under the list. */
	error?: ReactNode;
}) {
	const autoId = useId().replace(/:/g, "");
	const inputId = id ?? `lab-facility-${autoId}`;
	const statusId = `${inputId}-status`;
	const hintId = `${inputId}-hint`;
	const errorId = `${inputId}-error`;

	const [search, setSearch] = useState(value);
	const [debounced, setDebounced] = useState("");
	const [district, setDistrict] = useState("all");
	const seeded = useRef(false);

	useEffect(() => {
		const id = setTimeout(() => setDebounced(search.trim()), 300);
		return () => clearTimeout(id);
	}, [search]);

	const query = useMemo(
		() => ({ search: debounced, district: district === "all" ? "" : district, limit: 25 }),
		[debounced, district]
	);
	const { page, loading, error: loadError } = useLabFacilities(query);
	const facilities = page?.facilities ?? [];
	const districts = page?.districts ?? [];

	// Seed the district from the signal once CPHL's districts are known; a
	// district CPHL does not list leaves the filter on "All districts".
	useEffect(() => {
		if (seeded.current || districts.length === 0) return;
		seeded.current = true;
		if (facilityId) return;
		const match = matchCphlDistrict(defaultDistrict, districts);
		if (match) setDistrict(match);
	}, [districts, defaultDistrict, facilityId]);

	// Editing the text away from the chosen facility drops the selection.
	useEffect(() => {
		if (value && search.trim() !== value) onChange("", null);
		// onChange is the parent's setter; re-running on its identity would fight
		// the parent's own re-renders.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [search, value]);

	const pick = (f: LabFacility) => {
		onChange(f.name, f.id);
		setSearch(f.name);
	};
	const chosen = Boolean(value) && search.trim() === value;

	let empty = "No facilities match. Try a different district or search term.";
	if (loadError) empty = loadError;
	else if (page && !page.syncedAt)
		empty = page.lastError
			? `CPHL's facility list could not be downloaded yet (${page.lastError}). The server retries every 15 minutes.`
			: "CPHL's facility list is still downloading on the server (about two minutes). It appears here when it lands.";

	const showsHint = Boolean(page && (page.total > facilities.length || page.syncedAt));
	const describedBy =
		[error ? errorId : "", statusId, showsHint ? hintId : ""].filter(Boolean).join(" ") ||
		undefined;

	return (
		<div className="min-w-0 space-y-1.5">
			<div className="flex min-h-4 items-center">
				<Label htmlFor={inputId} className="leading-tight">
					{label}
					{required && <RequiredMark />}
				</Label>
			</div>

			<div className="flex flex-wrap items-center gap-2">
				<Select value={district} onValueChange={setDistrict} disabled={disabled}>
					<SelectTrigger className="w-full sm:w-[170px]" aria-label="Filter facilities by district">
						<SelectValue placeholder="All districts" />
					</SelectTrigger>
					<SelectContent className="max-h-72">
						<SelectItem value="all">All districts</SelectItem>
						{districts.map((d) => (
							<SelectItem key={d} value={d}>
								{d}
							</SelectItem>
						))}
					</SelectContent>
				</Select>

				<div className="relative min-w-[180px] flex-1">
					{chosen ? (
						<Check
							aria-hidden
							className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700"
						/>
					) : (
						<Search
							aria-hidden
							className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
						/>
					)}
					<Input
						id={inputId}
						autoComplete="off"
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						placeholder={placeholder}
						disabled={disabled}
						aria-required={required || undefined}
						aria-invalid={error ? true : undefined}
						aria-describedby={describedBy}
						className={cn(
							"pl-9 pr-9",
							chosen && "border-emerald-600 font-medium text-emerald-800"
						)}
					/>
					{search && (
						<button
							type="button"
							onClick={() => {
								setSearch("");
								onChange("", null);
							}}
							disabled={disabled}
							aria-label="Clear facility"
							className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
						>
							<X aria-hidden className="h-4 w-4" />
						</button>
					)}
				</div>
			</div>

			<div className="max-h-56 overflow-y-auto overscroll-contain rounded-md border border-border">
				{loading && facilities.length === 0 ? (
					<p
						id={statusId}
						role="status"
						className="flex items-center justify-center gap-1.5 px-3 py-4 text-xs text-muted-foreground"
					>
						<Loader2 aria-hidden className="h-4 w-4 animate-spin" />
						Searching…
					</p>
				) : facilities.length === 0 ? (
					<p
						id={statusId}
						role="status"
						className={cn(
							"px-3 py-4 text-center text-xs",
							loadError ? "text-destructive" : "text-muted-foreground"
						)}
					>
						{empty}
					</p>
				) : (
					<>
						<p id={statusId} className="sr-only" role="status">
							{facilities.length} {facilities.length === 1 ? "facility" : "facilities"} listed below.
						</p>
						<ul className="divide-y divide-border" aria-label="Matching facilities">
							{facilities.map((f) => {
								const selected = f.id === facilityId;
								const usable = Boolean(f.dhis2Uid);
								return (
									<li key={f.id}>
										<button
											type="button"
											disabled={disabled || !usable}
											onClick={() => pick(f)}
											aria-pressed={selected}
											title={usable ? undefined : "CPHL has no DHIS2 code for this facility, so it cannot be named on a request"}
											className={cn(
												"flex w-full items-start justify-between gap-2 px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
												usable ? "hover:bg-muted/60" : "cursor-not-allowed bg-muted/30",
												selected && "bg-primary/5"
											)}
										>
											<span className="min-w-0">
												<span
													className={cn(
														"block truncate font-medium",
														usable ? "text-foreground" : "text-muted-foreground"
													)}
												>
													{f.name}
												</span>
												<span className="block truncate text-xs text-muted-foreground">
													{usable
														? [f.facilityType, f.district, f.hub].filter(Boolean).join(" · ")
														: `${f.district ? `${f.district} · ` : ""}No DHIS2 code at CPHL — cannot be used`}
												</span>
											</span>
											{selected && (
												<Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
											)}
										</button>
									</li>
								);
							})}
						</ul>
					</>
				)}
			</div>

			{error && <FieldMessage id={errorId}>{error}</FieldMessage>}
			{showsHint && (
				<FieldHintText id={hintId}>
					{page && page.total > facilities.length && (
						<>
							Showing {facilities.length} of {page.total.toLocaleString()} — narrow by district or
							search.{" "}
						</>
					)}
					{page?.syncedAt && <>CPHL&apos;s list, updated {formatTableDateTime(page.syncedAt)}.</>}
				</FieldHintText>
			)}
		</div>
	);
}
