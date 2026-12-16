"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Width of an element, tracked with a ResizeObserver. */
export function useElementWidth<T extends HTMLElement>(): [(el: T | null) => void, number] {
	const [width, setWidth] = useState(0);
	const observer = useRef<ResizeObserver | null>(null);
	const ref = useCallback((el: T | null) => {
		observer.current?.disconnect();
		if (!el) return;
		setWidth(el.clientWidth);
		observer.current = new ResizeObserver((entries) => {
			const w = entries[0]?.contentRect.width;
			if (w) setWidth(Math.floor(w));
		});
		observer.current.observe(el);
	}, []);
	useEffect(() => () => observer.current?.disconnect(), []);
	return [ref, width];
}

