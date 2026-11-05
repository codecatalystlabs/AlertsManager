/**
 * Confidential signals, as the web app shows them.
 *
 * The API decides who sees what (alertsMIS services/confidential.go): a
 * confidential signal reaches only district accounts of its own district that
 * hold signals.confidential_view. Everyone else — national accounts including
 * the built-in Admin, and regional ones — receives a PLACEHOLDER
 * (`restricted: true`) carrying the id, the dates, the district and the
 * pipeline position. It still counts in every total; it cannot be opened.
 *
 * Inside the district a signal can be narrowed further, to named people
 * ("Only these people", alertsMIS services/confidential_people.go). A
 * colleague left off the list gets the same placeholder, flagged
 * `confidentialPeopleOnly` so the lock can say why.
 *
 * This module only names the two states and the words used for them, so
 * every table, dialog and document says the same thing. Pure: no React.
 */

/** The fields every confidential-aware row carries. */
export interface ConfidentialFlags {
	/** The signal is confidential (the viewer may or may not see it whole). */
	isConfidential?: boolean | null;
	/** The viewer received a placeholder: the signal is outside their reach. */
	restricted?: boolean | null;
	/** Feed rows (6767, eCHIS, PoE) say the same thing with this flag. */
	confidential?: boolean | null;
	/** Limited to named people of its district, not everyone there. */
	confidentialPeopleOnly?: boolean | null;
}

/** Limited to named people (whether or not the viewer is one of them). */
export function isPeopleOnly(row: ConfidentialFlags | null | undefined): boolean {
	return row?.confidentialPeopleOnly === true;
}

/** A locked placeholder the viewer cannot open. */
export function isRestricted(row: ConfidentialFlags | null | undefined): boolean {
	return row?.restricted === true;
}

/** Confidential, whether or not the viewer can see it whole. */
export function isConfidentialRow(row: ConfidentialFlags | null | undefined): boolean {
	return row?.isConfidential === true || row?.restricted === true;
}

/** A source-feed record behind a confidential signal the viewer cannot see. */
export function isLockedFeedRow(row: ConfidentialFlags | null | undefined): boolean {
	return row?.confidential === true;
}

export const CONFIDENTIAL_LABEL = "Confidential";

/**
 * "Mbale district accounts" for a bare name, "Mbale District accounts" for an
 * official one — never "Mbale District district". Stored districts come both
 * ways ("Mbale", "Mbale District", "Mbale City").
 */
export function districtAccounts(district?: string | null): string {
	const where = district?.trim();
	if (!where) return "accounts of its own district";
	return /\s(district|city)$/i.test(where) ? `${where} accounts` : `${where} district accounts`;
}

/**
 * What a locked row says. `peopleOnly` is set only for a colleague of the
 * signal's own district left off its list: nobody outside the district is told
 * whether a list exists.
 */
export function restrictedHint(district?: string | null, peopleOnly = false): string {
	return peopleOnly
		? `Confidential signal. Only selected ${districtAccounts(district)} can open it. It still counts in every total.`
		: `Confidential signal. Only ${districtAccounts(district)} can open it. It still counts in every total.`;
}

/** What the badge says to a district account that can see it. */
export function confidentialHint(district?: string | null, peopleOnly = false): string {
	return peopleOnly
		? "Confidential: only the people chosen can see this signal. Everyone else, in the district and beyond, sees a locked row."
		: `Confidential: only ${districtAccounts(district)} can see this signal. National and regional accounts see a locked row.`;
}

/** The "everyone" setting, by name: "All Mbale district accounts with confidential access". */
export function everyoneInDistrictLabel(district?: string | null): string {
	return `All ${districtAccounts(district)} with confidential access`;
}

export const PEOPLE_ONLY_LABEL = "Only these people";

/** One account on (or offered for) a signal's people list. */
export interface ConfidentialViewer {
	id: number;
	name: string;
	username: string;
	role: string;
	district: string;
	/** Can open the signal right now (false: deactivated, moved, or lost the permission). */
	eligible: boolean;
}

/** Who may open one confidential signal — GET /alerts/:id/confidential. */
export interface ConfidentialAccess {
	confidential: boolean;
	district: string;
	peopleOnly: boolean;
	/** Limited to people, none of whom can open it any more: the district can, for now. */
	fallback: boolean;
	viewers: ConfidentialViewer[];
}

/** "Amina Okello, Peter Wafula and 2 others" — the list in a sentence. */
export function viewerSentence(names: string[], max = 3): string {
	if (names.length === 0) return "";
	if (names.length === 1) return names[0];
	if (names.length <= max) return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
	const rest = names.length - max;
	return `${names.slice(0, max).join(", ")} and ${rest} other${rest === 1 ? "" : "s"}`;
}

/** The locked line feed screens show in place of a record's content. */
export const LOCKED_FEED_TEXT = "Linked to a confidential signal: details are visible only in its district.";

/**
 * The stamp every document produced from a confidential signal carries
 * (SPOTREP, alert PDF, Word, spreadsheet). It warns whoever the file reaches.
 * Worded for every recipient a district may deliberately send it to — a
 * SPOTREP goes to the regional and national PHEOC — rather than "district
 * only", which the SPOTREP itself would contradict.
 */
export const CONFIDENTIAL_STAMP = "CONFIDENTIAL — handle in confidence. Share only with those who need it; do not forward.";

/**
 * The one-line prefix for plain-text copies (the WhatsApp / SMS SPOTREP). No
 * asterisks: WhatsApp would bold them, SMS would print them.
 */
export const CONFIDENTIAL_TEXT_PREFIX = "CONFIDENTIAL — handle in confidence. Do not forward.";

/**
 * The Confidential cell of an exported placeholder row: says why every other
 * cell of the row is empty. Shared by the full-record export and the table's
 * own quick export.
 */
export const CONFIDENTIAL_RESTRICTED_VALUE = "Yes (details restricted)";
