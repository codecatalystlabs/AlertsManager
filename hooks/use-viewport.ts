"use client";

import { useEffect, useState } from "react";

export function useViewport() {
	const [size, setSize] = useState({ w: 1280, h: 720 });
	useEffect(() => {
		const read = () => setSize({ w: window.innerWidth, h: window.innerHeight });
		read();
		window.addEventListener("resize", read);
		return () => window.removeEventListener("resize", read);
	}, []);
	return size;
}

