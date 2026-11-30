"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { firstOpenPath } from "@/lib/access";
import { AuthService } from "@/lib/auth";

/**
 * The end of a MoH sign-in. The server's callback sends the browser here with
 * a one-time code in the URL fragment (never sent to a server or kept in a
 * Referer); this page swaps it for a session once, then opens the app.
 */
export default function CompleteSignInPage() {
	const router = useRouter();
	const [error, setError] = useState<string | null>(null);
	const started = useRef(false);

	useEffect(() => {
		// Strict mode mounts twice; the code works only once.
		if (started.current) return;
		started.current = true;

		const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
		const code = fragment.get("code");
		const next = fragment.get("next");
		// Drop the code from the address bar and history straight away.
		window.history.replaceState(null, "", window.location.pathname);

		if (!code) {
			setError("This sign-in link is incomplete. Please sign in again.");
			return;
		}
		AuthService.completeSsoSignIn(code)
			.then((session) => {
				const safeNext = next && next.startsWith("/dashboard") && !next.startsWith("//") ? next : null;
				router.replace(safeNext ?? firstOpenPath(session.user ?? null));
			})
			.catch((err) => setError(err instanceof Error ? err.message : "Sign-in could not be completed."));
	}, [router]);

	return (
		<main className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
			{error ? (
				<div
					role="alert"
					className="w-full max-w-sm space-y-4 rounded-xl border bg-card p-6 text-center shadow-sm"
				>
					<AlertCircle className="mx-auto h-8 w-8 text-destructive" aria-hidden />
					<div className="space-y-1">
						<h1 className="text-base font-semibold text-foreground">Sign-in not completed</h1>
						<p className="text-pretty text-sm text-muted-foreground">{error}</p>
					</div>
					<Button asChild className="h-10 w-full font-semibold">
						<Link href="/login">Sign in again</Link>
					</Button>
				</div>
			) : (
				<div role="status" aria-live="polite" className="flex flex-col items-center gap-3">
					<Loader2 className="h-10 w-10 animate-spin text-uganda-red motion-reduce:animate-none" aria-hidden />
					<p className="text-sm text-muted-foreground">Finishing sign-in…</p>
				</div>
			)}
		</main>
	);
}
