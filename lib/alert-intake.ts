/**
 * Parse the estimated number affected. Returns null for blank or nonsense so an
 * unanswered field never lands in the database as 0 — "I don't know" and "none"
 * are different answers, and only one of them means the event is over.
 */
export function parseNumberAffected(value: string): number | null {
  const n = Number.parseInt(value.trim(), 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
