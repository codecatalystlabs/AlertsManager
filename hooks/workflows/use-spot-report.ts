"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import hotToast from "react-hot-toast";
import { useCurrentUser } from "@/hooks/use-current-user";
import { userFullName } from "@/lib/user-name";
import { alertResponseLabel } from "@/lib/resolve-alert-response";
import {
	SPOTREP_FIELDS, spotRepAutoDraft, spotRepDistrict, spotRepFilename,
	spotRepIsConfidential, spotRepIsMandated, spotRepMissingRequired, spotRepPlainText,
	type SpotRepAlert, type SpotRepDraft, type SpotRepFieldKey,
} from "@/lib/spotrep";
import {
	SPOTREP_MAX_IMAGES, loadCrestDataUrl, readSpotRepImage, type SpotRepImage,
} from "@/lib/spotrep-images";

/* -------------------------------------------------------------------------
 * Unfinished drafts.
 *
 * Writing the Challenges section is the slow part of a spot report — it is the
 * one thing nobody can look up — and it is routinely interrupted by the event
 * the report is about. Losing it because a dialog closed is the difference
 * between a report filed tonight and one filed tomorrow, so the composer keeps
 * a per-signal draft in the browser.
 *
 * The subtlety is what to restore. Restoring EVERYTHING would freeze the report
 * at the state of the record when the draft was abandoned — a risk re-assessment
 * or a lab result landing in between would never reach the narrative. So the
 * snapshot of the auto-draft is stored alongside, and on reopen a field is
 * restored only where the submitter had actually changed it. Their words
 * survive; the record's own changes still flow through.
 *
 * Browser-local by design: this is one person's unfinished sentence, not a
 * record, and nothing here is the signal's audit trail.
 * ---------------------------------------------------------------------- */

const DRAFT_KEY = (alertId: number) => `spotrep-draft:${alertId}`;

interface StoredDraft {
	savedAt: string;
	values: Partial<SpotRepDraft>;
	auto: Partial<SpotRepDraft>;
}

function readStoredDraft(alertId: number): StoredDraft | null {
	try {
		const raw = window.localStorage.getItem(DRAFT_KEY(alertId));
		if (!raw) return null;
		const parsed = JSON.parse(raw) as StoredDraft;
		return parsed && parsed.values ? parsed : null;
	} catch {
		return null;
	}
}

function writeStoredDraft(alertId: number, stored: StoredDraft): void {
	try {
		window.localStorage.setItem(DRAFT_KEY(alertId), JSON.stringify(stored));
	} catch {
		// A full or blocked storage must never stop someone filing a report.
	}
}

function clearStoredDraft(alertId: number): void {
	try {
		window.localStorage.removeItem(DRAFT_KEY(alertId));
	} catch {
		/* see above */
	}
}

/**
 * The submitter's edits merged over a freshly drafted report.
 *
 * `restored` is false when the stored draft turned out to hold nothing the
 * submitter had actually written — every field still matching the auto-draft it
 * was saved against. That happens routinely, because the composer saves on every
 * keystroke and therefore also saves the untouched draft it opens with. Telling
 * someone their unfinished work was restored when nothing was is worse than
 * saying nothing: it invites them to trust a report they have not written.
 */
function mergeStoredDraft(
	auto: SpotRepDraft,
	stored: StoredDraft | null
): { draft: SpotRepDraft; restored: boolean } {
	if (!stored) return { draft: auto, restored: false };
	const merged = { ...auto };
	let restored = false;
	for (const key of Object.keys(auto) as (keyof SpotRepDraft)[]) {
		const saved = stored.values[key];
		if (saved == null) continue;
		// Unchanged from the draft it was made against ⇒ take today's draft.
		if (saved === stored.auto[key]) continue;
		merged[key] = saved;
		restored = true;
	}
	return { draft: merged, restored };
}

/** True when the submitter has written nothing the auto-draft did not already say. */
function isUntouched(draft: SpotRepDraft, auto: SpotRepDraft): boolean {
	return (Object.keys(auto) as (keyof SpotRepDraft)[]).every(
		(key) => draft[key] === auto[key]
	);
}

/* ------------------------------------------------------------------------- */

/** Owns a signal's editable spot report, local draft, images, and exports. */
export function useSpotReport({
	open,
	alert,
}: {
	open: boolean;
	alert: SpotRepAlert | null;
}) {
	const user = useCurrentUser();
	const [draft, setDraft] = useState<SpotRepDraft | null>(null);
	// The pristine draft this session started from — what "reset" restores, and
	// the baseline that decides which fields the submitter actually authored.
	const [auto, setAuto] = useState<SpotRepDraft | null>(null);
	const [restoredAt, setRestoredAt] = useState<string | null>(null);
	const [images, setImages] = useState<SpotRepImage[]>([]);
	const [tab, setTab] = useState("compose");
	const [busy, setBusy] = useState<"docx" | "pdf" | null>(null);
	// Required rows the person has left (or been sent to from the footer). An
	// empty required row only shows as a problem once touched — not the moment
	// the dialog opens on a blank Challenges row. Display only: what blocks
	// export is still spotRepMissingRequired().
	const [touched, setTouched] = useState<ReadonlySet<SpotRepFieldKey>>(() => new Set());

	const alertId = alert?.id ?? null;
	const district = alert ? spotRepDistrict(alert) : "";
	const mandated = spotRepIsMandated(alert?.riskLevel);
	const confidential = spotRepIsConfidential(alert);

	// Build the draft when the dialog opens on a signal. Keyed on the id so a
	// re-open on the SAME signal keeps what is on screen, while opening on a
	// different one starts over.
	const seededFor = useRef<number | null>(null);
	useEffect(() => {
		if (!open) {
			seededFor.current = null;
			return;
		}
		if (!alert || alertId == null || seededFor.current === alertId) return;
		seededFor.current = alertId;

		const fresh = spotRepAutoDraft(alert, {
			// The alert stores a response CODE; the label lives in @/constants,
			// which pulls in icon components — so it is resolved here and passed
			// in rather than imported by the pure module.
			eventName: alertResponseLabel(alert.response ?? ""),
			submitterName: userFullName(user),
			submitterPosition: user?.affiliation || titleCase(user?.level),
			submitterContact: "",
		});
		const { draft: seeded, restored } = mergeStoredDraft(fresh, readStoredDraft(alertId));
		setAuto(fresh);
		setDraft(seeded);
		setRestoredAt(restored ? (readStoredDraft(alertId)?.savedAt ?? null) : null);
		setImages([]);
		setTab("compose");
		setTouched(new Set());
		// `user` may arrive a tick after mount; re-seeding on it would wipe typing.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, alert, alertId]);

	// Persist on every edit, with the baseline it was made against. An untouched
	// draft is not saved — and clears any earlier one, so "Start fresh" stays
	// fresh on the next open instead of being immediately re-saved by this effect.
	useEffect(() => {
		if (!open || !draft || !auto || alertId == null) return;
		if (isUntouched(draft, auto)) {
			clearStoredDraft(alertId);
			return;
		}
		writeStoredDraft(alertId, {
			savedAt: new Date().toISOString(),
			values: draft,
			auto,
		});
	}, [open, draft, auto, alertId]);

	const setField = useCallback((key: SpotRepFieldKey, value: string) => {
		setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
	}, []);

	const resetField = useCallback(
		(key: SpotRepFieldKey) => {
			setDraft((prev) => (prev && auto ? { ...prev, [key]: auto[key] } : prev));
		},
		[auto]
	);

	const startFresh = useCallback(() => {
		if (!auto || alertId == null) return;
		clearStoredDraft(alertId);
		setDraft({ ...auto });
		setRestoredAt(null);
		setTouched(new Set());
	}, [auto, alertId]);

	const markTouched = useCallback((key: SpotRepFieldKey) => {
		setTouched((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));
	}, []);

	const addImages = useCallback(
		async (files: FileList | null) => {
			if (!files || files.length === 0) return;
			const room = SPOTREP_MAX_IMAGES - images.length;
			if (room <= 0) {
				hotToast.error(`A spot report carries at most ${SPOTREP_MAX_IMAGES} pictures`);
				return;
			}
			const picked = Array.from(files).slice(0, room);
			const read: SpotRepImage[] = [];
			for (const file of picked) {
				try {
					read.push(await readSpotRepImage(file));
				} catch (e) {
					hotToast.error(e instanceof Error ? e.message : "Could not read that image");
				}
			}
			if (read.length > 0) setImages((prev) => [...prev, ...read]);
		},
		[images.length]
	);

	const missing = draft ? spotRepMissingRequired(draft) : [];
	const ready = Boolean(draft) && missing.length === 0;
	const isInvalid = (key: SpotRepFieldKey): boolean =>
		touched.has(key) &&
		missing.includes(SPOTREP_FIELDS.find((f) => f.key === key)?.label ?? "");

	/** From the footer's "still needed" list to the row itself. */
	const goToField = (label: string) => {
		const field = SPOTREP_FIELDS.find((f) => f.label === label);
		if (!field) return;
		markTouched(field.key);
		setTab("compose");
		window.requestAnimationFrame(() => {
			const el = document.getElementById(`spotrep-${field.key}`);
			if (!el) return;
			el.scrollIntoView({ block: "center", behavior: "smooth" });
			el.focus({ preventScroll: true });
		});
	};

	const download = useCallback(
		async (format: "docx" | "pdf") => {
			if (!draft || !alert) return;
			setBusy(format);
			try {
				const crestDataUrl = await loadCrestDataUrl();
				const fileName = spotRepFilename(alert, format);
				if (format === "docx") {
					const { downloadSpotRepDocx } = await import("@/lib/spotrep-docx");
					await downloadSpotRepDocx({
						draft,
						fileName,
						district,
						crestDataUrl,
						images,
						confidential,
					});
				} else {
					const { downloadSpotRepPdf } = await import("@/lib/spotrep-pdf");
					await downloadSpotRepPdf({
						draft,
						fileName,
						district,
						crestDataUrl,
						images,
						confidential,
					});
				}
				hotToast.success(`${fileName} downloaded`);
			} catch (e) {
				console.error("Failed to generate the spot report", e);
				hotToast.error(
					e instanceof Error ? e.message : "Could not generate the spot report"
				);
			} finally {
				setBusy(null);
			}
		},
		[draft, alert, district, images, confidential]
	);

	const copyText = useCallback(async () => {
		if (!draft) return;
		try {
			await navigator.clipboard.writeText(spotRepPlainText(draft, { confidential }));
			hotToast.success("Spot report copied — paste it into WhatsApp or SMS");
		} catch {
			hotToast.error("Could not copy — your browser blocked clipboard access");
		}
	}, [draft, confidential]);

	return {
		draft,
		auto,
		restoredAt,
		images,
		setImages,
		tab,
		setTab,
		busy,
		alertId,
		district,
		mandated,
		confidential,
		setField,
		resetField,
		startFresh,
		markTouched,
		addImages,
		missing,
		ready,
		isInvalid,
		goToField,
		download,
		copyText,
	};
}

/** "district biostat" → "District Biostat", for the submitter's position. */
function titleCase(value?: string | null): string {
	return (value ?? "")
		.trim()
		.split(/\s+/)
		.filter(Boolean)
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
		.join(" ");
}
