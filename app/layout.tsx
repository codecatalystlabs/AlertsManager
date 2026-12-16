import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Providers } from "./providers";

// Typeface: the system font stack shared with the POE frontend (poesGo) —
// --font-sans in app/globals.css. Nothing to download on slow field
// connections, and the platform faces cover Luganda (ŋ), Arabic and Chinese
// names without a fallback swap.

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
		<html lang="en" suppressHydrationWarning>
			<body className="font-sans antialiased">
				<Providers>{children}</Providers>
				<Toaster />
			</body>
		</html>
	);
}
