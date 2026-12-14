/**
 * The trauma question: "Was the death due to trauma?", asked beside a Dead
 * patient status — on the add-alert form at intake, and at verification for
 * signals that came in from 6767, eCHIS and POE (whose feeds never ask it).
 *
 * Stored as alerts.is_trauma_death: true, false, or NULL for "not recorded".
 * NULL is never a "No": an unanswered question is reported as such, so a count
 * of non-trauma deaths only ever holds deaths someone said were non-trauma.
 * The server clears it whenever the status is not Dead.
 */

/** The answer as a form holds it: unanswered, yes or no. */
export type TraumaAnswer = "" | "yes" | "no";

/** The stored isTraumaDeath as a form's radio value ("" when not recorded). */
export function traumaAnswerOf(value: unknown): TraumaAnswer {
	return value === true ? "yes" : value === false ? "no" : "";
}

/**
 * What to send as isTraumaDeath beside a status. The verify endpoints write
 * the two together, so this goes out whenever the status does: the answer for
 * a death, null ("not known") for an unanswered one or for anyone not dead.
 */
export function traumaDeathPayload(status: string, answer: TraumaAnswer): boolean | null {
	if (status !== "Dead" || answer === "") return null;
	return answer === "yes";
}

/** True when a status reads as Dead, whatever its case or padding. */
export function isDeadStatus(status: unknown): boolean {
	return String(status ?? "").trim().toLowerCase() === "dead";
}

/**
 * The answer as a report or download states it: "Yes", "No" or "Not
 * recorded" for a death, and "" for anyone not recorded as dead (the question
 * was never theirs to answer).
 */
export function traumaDeathLabel(status: unknown, isTraumaDeath: boolean | null | undefined): string {
	if (!isDeadStatus(status)) return "";
	if (isTraumaDeath == null) return "Not recorded";
	return isTraumaDeath ? "Yes" : "No";
}

/**
 * The status with the trauma answer folded in, for prose: "Dead (trauma
 * death)", "Dead (non-trauma death)", or the status as stored.
 */
export function statusWithTrauma(status: unknown, isTraumaDeath: boolean | null | undefined): string {
	const s = String(status ?? "").trim();
	if (!isDeadStatus(s) || isTraumaDeath == null) return s;
	return `${s} (${isTraumaDeath ? "trauma" : "non-trauma"} death)`;
}
