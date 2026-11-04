import React, { memo } from "react";
import { Layers, Lock } from "lucide-react";
import { FilterChipGroup, type FilterChip } from "./filter-chip-group";

export type ConfidentialFilter = "all" | "yes";

export function parseConfidentialFilter(value: string | null | undefined): ConfidentialFilter {
	return value === "yes" ? "yes" : "all";
}

interface ConfidentialChipsProps {
	value: ConfidentialFilter;
	onChange: (value: ConfidentialFilter) => void;
	/** Signals in the current view; null while loading. */
	total: number | null;
	/** Confidential signals in the current view; null while loading. */
	confidential: number | null;
}

/**
 * "Confidential" — the district's own confidential signals, one click away.
 * Shown only to accounts that can see them (lib/access.ts seesConfidential):
 * for anyone else a confidential signal is a locked row, and a chip listing
 * them would be a list of rows they cannot open.
 */
export const ConfidentialChips = memo<ConfidentialChipsProps>(
	({ value, onChange, total, confidential }) => {
		const chips: FilterChip<ConfidentialFilter>[] = [
			{
				value: "all",
				label: "All",
				hint: "Every signal in this view, confidential or not.",
				count: total,
				Icon: Layers,
			},
			{
				value: "yes",
				label: "Confidential",
				hint: "Only the signals marked confidential. National and regional accounts see these as locked rows.",
				count: confidential,
				Icon: Lock,
			},
		];
		return (
			<FilterChipGroup
				label="Visibility"
				ariaLabel="Filter by confidential mark"
				chips={chips}
				value={value}
				allValue="all"
				onChange={onChange}
			/>
		);
	}
);

ConfidentialChips.displayName = "ConfidentialChips";
