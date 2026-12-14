/**
 * How every dropdown in the app matches what someone types against its
 * options — the Select primitive, the multi-selects and the searchable
 * pickers all call this, so a word that finds an option in one finds it in
 * all of them.
 *
 * The rules, each from a real list in the system:
 *  - Case and accents do not matter ("busia" finds "Busia", "e" finds "é").
 *  - "ng" finds the Luganda "ŋ" (and "ŋ" finds "ng"): most people type place
 *    and person names on an English keyboard.
 *  - Every word typed must appear, in any order: "city mbale" finds
 *    "Mbale City", "west nile" finds "West Nile". Partial words count, so
 *    "kamp" finds "Kampala".
 *  - Punctuation is ignored, so "CH1" finds "CH1 — Unexplained bleeding…".
 */

/** The text of an option or a query, reduced to what matching compares. */
export function normalizeForSearch(text: string): string {
	return text
		.normalize("NFKD")
		.replace(/\p{M}/gu, "")
		.toLowerCase()
		.replace(/ŋ/g, "ng")
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();
}

/** The words of a query, normalized; empty when nothing searchable was typed. */
export function searchTokens(query: string): string[] {
	const q = normalizeForSearch(query);
	return q === "" ? [] : q.split(" ");
}

/**
 * True when `text` holds every word of `query`. An empty query matches
 * everything, so a list with nothing typed shows in full.
 */
export function matchesSearch(text: string, query: string | string[]): boolean {
	const tokens = Array.isArray(query) ? query : searchTokens(query);
	if (tokens.length === 0) return true;
	const haystack = normalizeForSearch(text);
	return tokens.every((t) => haystack.includes(t));
}

/**
 * A cmdk `filter` built on the same rule, for the Command-based pickers:
 * 1 shows the item, 0 hides it. cmdk passes the item's `value` and
 * `keywords`; both are searched.
 */
export function commandFilter(value: string, search: string, keywords?: string[]): number {
	const text = keywords && keywords.length ? `${value} ${keywords.join(" ")}` : value;
	return matchesSearch(text, search) ? 1 : 0;
}
