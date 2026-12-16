"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GeoTimeline } from "@/lib/fetch-geo";

/** Playback: one frame per second at 1×. */
const FRAME_MS = 1_000;

/** Index of the last frame with any signal, or the last frame if none has one. */
function lastActiveFrame(values: number[] | null | undefined, n: number): number {
	if (values) for (let i = Math.min(values.length, n) - 1; i >= 0; i--) if (values[i] > 0) return i;
	return n - 1;
}

/** Timeline selection and playback, including deferred jumps before the timeline opens. */
export function useMapTimeline({ tl, timelineOpen, onTimelineOpenChange }: {
	tl: GeoTimeline | undefined;
	timelineOpen: boolean;
	onTimelineOpenChange: (open: boolean) => void;
}) {
	const [frame, setFrame] = useState(0);
	const [playing, setPlaying] = useState(false);
	const [speed, setSpeed] = useState(1);
	const [cumulative, setCumulative] = useState(false);

	const frameCount = tl?.buckets.length ?? 0;
	const frameIdx = Math.min(frame, Math.max(0, frameCount - 1));
	const timelineActive = timelineOpen && frameCount > 0;

	// Opening the timeline (or loading a new window) lands on the latest frame
	// that has signals in the area on screen — an all-time window ends on
	// today's barely-begun month, which would open on an empty map — unless a
	// specific frame was asked for (a sparkline click).
	const pendingFrame = useRef<number | null>(null);
	const areaValuesRef = useRef<number[] | null>(null);
	useEffect(() => {
		if (!timelineOpen || !tl) return;
		const n = tl.buckets.length;
		const area = areaValuesRef.current;
		const latest = lastActiveFrame(area && area.some((v) => v > 0) ? area : tl.totals, n);
		setFrame(pendingFrame.current !== null ? Math.min(pendingFrame.current, n - 1) : latest);
		pendingFrame.current = null;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [timelineOpen, tl?.from, tl?.to, tl?.granularity]);

	useEffect(() => {
		if (!timelineOpen) setPlaying(false);
	}, [timelineOpen]);

	useEffect(() => {
		if (!playing || !timelineActive) return;
		const id = setInterval(
			() => setFrame((i) => Math.min(i + 1, frameCount - 1)),
			FRAME_MS / speed
		);
		return () => clearInterval(id);
	}, [playing, speed, frameCount, timelineActive]);

	useEffect(() => {
		if (playing && frameIdx >= frameCount - 1) setPlaying(false);
	}, [playing, frameIdx, frameCount]);

	const togglePlay = useCallback(() => {
		if (!timelineActive) return;
		if (!playing && frameIdx >= frameCount - 1) setFrame(0);
		setPlaying((p) => !p);
	}, [timelineActive, playing, frameIdx, frameCount]);

	const openTimelineAt = useCallback(
		(index: number) => {
			setPlaying(false);
			if (timelineOpen) setFrame(index);
			else {
				pendingFrame.current = index;
				onTimelineOpenChange(true);
			}
		},
		[timelineOpen, onTimelineOpenChange]
	);

	return {
		frameCount, frameIdx, timelineActive, playing, setPlaying, speed, setSpeed,
		cumulative, setCumulative, setFrame, areaValuesRef, togglePlay, openTimelineAt,
	};
}
