"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useViewport } from "@/hooks/use-viewport";

/** Fullscreen, keyboard, timer and controls lifecycle for a mounted presentation. */
export function useDeckPresenter({ total, start, onClose, onIndexChange }: {
	total: number;
	start: number;
	onClose: () => void;
	onIndexChange?: (index: number) => void;
}) {
	const [index, setIndex] = useState(Math.min(start, Math.max(0, total - 1)));
	const [notes, setNotes] = useState(false);
	const [black, setBlack] = useState(false);
	const [chrome, setChrome] = useState(true);
	const [isFull, setIsFull] = useState(false);
	const [elapsed, setElapsed] = useState(0);
	const rootRef = useRef<HTMLDivElement>(null);
	const startedAt = useRef(Date.now());
	const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const wasFull = useRef(false);
	const vp = useViewport();
	// Effects below must not re-run when the parent re-renders with a new
	// callback identity (that would bounce fullscreen), so read it via a ref.
	const closeRef = useRef(onClose);
	useEffect(() => {
		closeRef.current = onClose;
	}, [onClose]);

	const go = useCallback(
		(d: number) =>
			setIndex((i) => {
				const next = Math.max(0, Math.min(total - 1, i + d));
				return next;
			}),
		[total]
	);

	useEffect(() => onIndexChange?.(index), [index, onIndexChange]);

	useEffect(() => {
		const t = setInterval(() => setElapsed(Date.now() - startedAt.current), 1000);
		return () => clearInterval(t);
	}, []);

	const toggleFull = useCallback(() => {
		if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
		else void rootRef.current?.requestFullscreen?.().catch(() => {});
	}, []);

	// Enter fullscreen on open; leaving fullscreen (Esc) ends the show.
	useEffect(() => {
		void rootRef.current?.requestFullscreen?.().catch(() => {});
		const onChange = () => {
			const full = Boolean(document.fullscreenElement);
			setIsFull(full);
			if (full) wasFull.current = true;
			else if (wasFull.current) closeRef.current();
		};
		document.addEventListener("fullscreenchange", onChange);
		const prevOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.removeEventListener("fullscreenchange", onChange);
			document.body.style.overflow = prevOverflow;
			if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
		};
	}, []);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.altKey || e.ctrlKey || e.metaKey) return;
			switch (e.key) {
				case "ArrowRight":
				case "ArrowDown":
				case "PageDown":
				case " ":
				case "Enter":
					e.preventDefault();
					setBlack(false);
					go(1);
					break;
				case "ArrowLeft":
				case "ArrowUp":
				case "PageUp":
				case "Backspace":
					e.preventDefault();
					setBlack(false);
					go(-1);
					break;
				case "Home":
					setIndex(0);
					break;
				case "End":
					setIndex(total - 1);
					break;
				case "n":
				case "N":
					setNotes((v) => !v);
					break;
				case "b":
				case "B":
				case ".":
					setBlack((v) => !v);
					break;
				case "f":
				case "F":
					toggleFull();
					break;
				case "Escape":
					// Usually the browser eats Esc to leave fullscreen (handled by
					// fullscreenchange); when it reaches us, end the show directly.
					closeRef.current();
					break;
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [go, toggleFull, total]);

	const poke = () => {
		setChrome(true);
		if (hideTimer.current) clearTimeout(hideTimer.current);
		hideTimer.current = setTimeout(() => setChrome(false), 2500);
	};
	useEffect(() => {
		poke();
		return () => {
			if (hideTimer.current) clearTimeout(hideTimer.current);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return { index, notes, setNotes, black, setBlack, chrome, isFull, elapsed, rootRef, vp, go, toggleFull, poke };
}
