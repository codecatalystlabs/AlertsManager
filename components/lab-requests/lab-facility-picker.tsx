"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
}) {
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
	const { page, loading, error } = useLabFacilities(query);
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
	if (error) empty = error;
	else if (page && !page.syncedAt)
		empty = page.lastError
			? `CPHL's facility list could not be downloaded yet (${page.lastError}). The server retries every 15 minutes.`
			: "CPHL's facility list is still downloading on the server (about two minutes). It appears here when it lands.";

	return (
		<div className="space-y-2">
			<Label className="text-xs">
				{label}
				{required && (
					<span className="ml-0.5 text-red-600" aria-hidden="true">
						*
					</span>
				)}
			</Label>

			<div className="flex flex-wrap items-center gap-2">
				<Select value={district} onValueChange={setDistrict} disabled={disabled}>
					<SelectTrigger className="h-8 w-[160px] text-xs" aria-label="District">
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
						<Check className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-600" />
					) : (
						<Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
					)}
					<Input
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						placeholder={placeholder}
						disabled={disabled}
						aria-required={required}
						aria-label={label}
						className={cn(
							"h-8 pl-7 pr-7 text-xs",
							chosen && "border-emerald-500 font-medium text-emerald-800"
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
							className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-gray-100 hover:text-gray-700"
						>
							<X className="h-3.5 w-3.5" />
						</button>
					)}
				</div>
			</div>

			<div className="max-h-56 overflow-y-auto rounded-md border border-gray-200">
				{loading && facilities.length === 0 ? (
					<p className="px-3 py-4 text-center text-xs text-muted-foreground">
						<Loader2 className="mr-1.5 inline h-3.5 w-3.5 animate-spin" />
						Searching…
					</p>
				) : facilities.length === 0 ? (
					<p className={cn("px-3 py-4 text-center text-xs", error ? "text-destructive" : "text-muted-foreground")}>
						{empty}
					</p>
				) : (
					<ul className="divide-y divide-gray-100">
						{facilities.map((f) => {
							const selected = f.id === facilityId;
							const usable = Boolean(f.dhis2Uid);
							return (
								<li key={f.id}>
									<button
										type="button"
										disabled={disabled || !usable}
										onClick={() => pick(f)}
										title={usable ? undefined : "CPHL has no DHIS2 code for this facility, so it cannot be named on a request"}
										className={cn(
											"flex w-full items-start justify-between gap-2 px-3 py-1.5 text-left text-xs transition-colors",
											usable ? "hover:bg-gray-50" : "cursor-not-allowed opacity-60",
											selected && "bg-uganda-red/5"
										)}
									>
										<span className="min-w-0">
											<span className="block truncate font-medium text-gray-900">{f.name}</span>
											<span className="block truncate text-[11px] text-muted-foreground">
												{usable
													? [f.facilityType, f.district, f.hub].filter(Boolean).join(" · ")
													: `${f.district ? `${f.district} · ` : ""}No DHIS2 code at CPHL — cannot be used`}
											</span>
										</span>
										{selected && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-uganda-red" />}
									</button>
								</li>
							);
						})}
					</ul>
				)}
			</div>

			<p className="text-[11px] text-muted-foreground">
				{page && page.total > facilities.length && (
					<>
						Showing {facilities.length} of {page.total.toLocaleString()} — narrow by district or
						search.{" "}
					</>
				)}
				{page?.syncedAt && <>CPHL&apos;s list, updated {formatTableDateTime(page.syncedAt)}.</>}
			</p>
		</div>
	);
}
