"use client";

import { useCallback, useEffect, useState } from "react";

/** Fullscreen keeps portalled map dialogs visible and restores body scrolling on exit. */
export function useMapFullscreen() {
	const [expanded, setExpanded] = useState(false);
	// The whole document goes full screen and the explorer pins itself over
	// the page: fullscreening just the map would hide every portalled dialog
	// and toast, which render outside it.
	const setExpandedMode = useCallback((next: boolean) => {
		setExpanded(next);
		try {
			if (next && !document.fullscreenElement) {
				void document.documentElement.requestFullscreen?.().catch(() => undefined);
			} else if (!next && document.fullscreenElement) {
				void document.exitFullscreen?.().catch(() => undefined);
			}
		} catch {
			/* Fullscreen API unavailable — the pinned view still works */
		}
	}, []);
	useEffect(() => {
		const onChange = () => {
			if (!document.fullscreenElement) setExpanded(false);
		};
		document.addEventListener("fullscreenchange", onChange);
		return () => document.removeEventListener("fullscreenchange", onChange);
	}, []);
	useEffect(() => {
		if (!expanded) return;
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = prev;
		};
	}, [expanded]);

	return { expanded, setExpandedMode };
}
