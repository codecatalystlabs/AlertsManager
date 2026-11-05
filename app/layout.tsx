import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Providers } from "./providers";

// Public Sans — the US Web Design System's free typeface for government
// services: neutral, sturdy strokes that stay legible at the small sizes a
// dense surveillance UI runs at.
//
// Self-hosted (Fontsource's unhinted variable build, app/fonts/) rather than
// next/font/google: the copy Google serves to next/font is TrueType-hinted,
// and on Linux FreeType that hinting snaps glyph widths at 10–14px, opening a
// visible gap after every capital T ("INSIGHT S", "PAT RIQUE"). One variable
// file, clamped to the four weights the UI uses (400/500/600/700). Latin
// Extended (ŋ and friends) is a separate unicode-range face in globals.css.
const publicSans = localFont({
	src: [
		{
			path: "./fonts/public-sans-latin-wght.woff2",
			weight: "400 700",
			style: "normal",
		},
	],
	variable: "--font-sans",
	display: "swap",
	fallback: ["ui-sans-serif", "system-ui", "Segoe UI", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
	title: "Uganda Health Alert System - Ministry of Health",
	description:
		"Report health alerts and monitor disease surveillance in Uganda",
	generator: "Uganda Health Alert System",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" className={publicSans.variable} suppressHydrationWarning>
			<body className="font-sans">
				<Providers>{children}</Providers>
				<Toaster />
			</body>
		</html>
	);
}
