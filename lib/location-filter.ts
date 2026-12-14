/**
 * Region / District / Division filters take several picks each. These are the
 * pure rules every filter bar shares, so the Signal Register, View Alerts, the
 * dashboard, Facilities and the reports all read, send and describe a
 * multi-pick the same way.
 *
 * - State is a string[]; an empty list means "all" (no filter).
 * - On the wire it is ONE param, comma-separated ("Gulu District,Lira City"),
 *   under the param's existing singular name. The server splits it; a single
 *   name still works, so old links and bookmarks keep opening the right list.
 *   Region, district and subcounty names contain no commas.
 */

/** A list filter value → its query-param value; undefined for "all". */
export function toListParam(values: readonly string[] | undefined): string | undefined {
	const clean = cleanList(values);
	return clean.length ? clean.join(",") : undefined;
}

/**
 * A query-param value (or a legacy single-value state such as "all" or "")
 * → the list it stands for. Accepts a string, a list, or nothing.
 */
export function fromListParam(raw: string | readonly string[] | null | undefined): string[] {
	if (raw == null) return [];
	const parts = typeof raw === "string" ? raw.split(",") : raw;
	return cleanList(parts);
}

/** Trim, drop blanks and "all", de-duplicate; order kept. */
export function cleanList(values: readonly string[] | undefined): string[] {
	if (!values) return [];
	const out: string[] = [];
	const seen = new Set<string>();
	for (const raw of values) {
		const v = (raw ?? "").trim();
		if (!v || v.toLowerCase() === "all" || seen.has(v)) continue;
		seen.add(v);
		out.push(v);
	}
	return out;
}

/** True when two pick lists hold the same names, in any order. */
export function sameList(a: readonly string[], b: readonly string[]): boolean {
	if (a.length !== b.length) return false;
	const set = new Set(a);
	return b.every((v) => set.has(v));
}

/**
 * Keep only the picks a narrower parent still allows: after a region pick
 * changes, the districts outside the picked regions drop out, and so on down.
 * `allowed` undefined means the allowed set is not known yet (still loading),
 * so nothing is pruned — a slow network must never silently clear a filter.
 */
export function prunePicks(
	selected: readonly string[],
	allowed: readonly string[] | undefined
): string[] {
	if (!allowed) return [...selected];
	const set = new Set(allowed.map((v) => v.toLowerCase()));
	return selected.filter((v) => set.has(v.toLowerCase()));
}

/**
 * How a pick list reads in a sentence, a label or a file name: nothing for
 * "all", the names themselves for one or two, a count beyond that — so a
 * twelve-district pick does not push the date range off the end of an export
 * file name.
 *
 *   describePicks([], "district")              → ""
 *   describePicks(["Gulu"], "district")        → "Gulu"
 *   describePicks(["Gulu","Lira"], "district") → "Gulu, Lira"
 *   describePicks(["a","b","c"], "district")   → "3 districts"
 */
export function describePicks(
	values: readonly string[] | undefined,
	noun: string,
	options: { maxNamed?: number; separator?: string } = {}
): string {
	const clean = cleanList(values);
	const maxNamed = options.maxNamed ?? 2;
	if (clean.length === 0) return "";
	if (clean.length <= maxNamed) return clean.join(options.separator ?? ", ");
	return `${clean.length} ${pluralize(noun)}`;
}

function pluralize(noun: string): string {
	if (/[^aeiou]y$/i.test(noun)) return noun.slice(0, -1) + "ies";
	if (/(s|x|ch|sh)$/i.test(noun)) return noun + "es";
	return noun + "s";
}

/** The picked location lists a filter bar holds. */
export interface LocationPicks {
	regions: string[];
	districts: string[];
	divisions: string[];
}

export const NO_LOCATION_PICKS: LocationPicks = Object.freeze({
	regions: [],
	districts: [],
	divisions: [],
}) as LocationPicks;
