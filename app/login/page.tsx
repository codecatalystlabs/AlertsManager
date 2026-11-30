"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Field } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AuthLoading } from "@/components/auth-loading";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { AuthService } from "@/lib/auth";
import { firstOpenPath } from "@/lib/access";
import { startSsoSignIn, useAuthConfig } from "@/lib/sso";
import { cn } from "@/lib/utils";
import { AlertCircle, ArrowLeft, CheckCircle2, Info, Loader2, ShieldAlert } from "lucide-react";
import Image from "next/image";

type Tone = "danger" | "warning" | "info";

/**
 * Why the visitor is back on this page (?reason=): the API ended the session,
 * or a MoH sign-in did not complete. Each names what to do next.
 */
const REASONS: Record<string, { text: string; tone: Tone }> = {
	inactive: { tone: "danger", text: "Your account has been deactivated. Ask an administrator to reactivate it." },
	no_role: { tone: "danger", text: "Your account has no access role assigned. Ask an administrator to assign one." },
	not_linked: {
		tone: "warning",
		text: "Your MoH account is not linked to an account in this system yet. It is now on the administrators' list to link — ask your administrator, then sign in again.",
	},
	reauth_required: { tone: "info", text: "Sign-in has moved to your MoH account. Please sign in again." },
	sso_cancelled: { tone: "info", text: "MoH sign-in was cancelled." },
	sso_expired: {
		tone: "warning",
		text: "That sign-in took too long, or was finished in a different browser. Please sign in again.",
	},
	sso_failed: { tone: "danger", text: "MoH sign-in could not be completed. Please try again; if it keeps failing, tell your administrator." },
};

const TONE: Record<Tone, { surface: string; icon: typeof AlertCircle; iconClass: string; text: string }> = {
	danger: { surface: "surface-danger", icon: AlertCircle, iconClass: "text-destructive", text: "text-destructive" },
	warning: { surface: "surface-warning", icon: ShieldAlert, iconClass: "text-warning", text: "text-foreground" },
	info: { surface: "surface-info", icon: Info, iconClass: "text-foreground", text: "text-foreground" },
};

function Notice({ tone, children }: { tone: Tone; children: React.ReactNode }) {
	const t = TONE[tone];
	const Icon = t.icon;
	return (
		<Alert role={tone === "danger" ? "alert" : "status"} className={t.surface}>
			<Icon className={cn("h-4 w-4", t.iconClass)} aria-hidden />
			<AlertDescription className={cn("font-medium", t.text)}>{children}</AlertDescription>
		</Alert>
	);
}

interface PageParams {
	reason: string;
	/** ?local=1: the administrators' password form while MoH sign-in is on. */
	local: boolean;
}

export default function LoginPage() {
	const router = useRouter();
	const { isAuthenticated, isReady } = useAuthStatus();
	const { config } = useAuthConfig();
	const [params, setParams] = useState<PageParams | null>(null);
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [redirecting, setRedirecting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	// Read after mount: the page is prerendered without the query string.
	useEffect(() => {
		const sp = new URLSearchParams(window.location.search);
		setParams({ reason: sp.get("reason") ?? "", local: sp.get("local") === "1" });
	}, []);

	useEffect(() => {
		if (isReady && isAuthenticated) {
			router.replace(firstOpenPath(AuthService.getUser()));
		}
	}, [isReady, isAuthenticated, router]);

	const handleSubmit = async (e: React.SubmitEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError(null);
		setSuccess(null);

		try {
			const response = await AuthService.login({ username, password });

			if (response.token) {
				setSuccess("Signed in. Opening your dashboard…");
				// Land on the first page this account may open.
				router.replace(firstOpenPath(response.user ?? null));
			} else {
				setError("Login failed. No token received.");
			}
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "An error occurred during login"
			);
		} finally {
			setIsLoading(false);
		}
	};

	if (isReady && isAuthenticated) {
		return <AuthLoading message="Opening your dashboard…" />;
	}

	const ssoMode = config?.provider === "keycloak";
	const emergency = ssoMode && params?.local === true;
	const reason = params ? REASONS[params.reason] : undefined;

	let body: React.ReactNode;
	if (!config || !params) {
		// Don't flash the password form at someone who will sign in with MoH.
		body = (
			<div className="space-y-3" role="status" aria-busy="true">
				<span className="sr-only">Loading sign-in…</span>
				<Skeleton className="h-10 w-full" />
				<Skeleton className="mx-auto h-4 w-3/4" />
			</div>
		);
	} else if (ssoMode && !emergency) {
		body = (
			<div className="space-y-4">
				{reason && <Notice tone={reason.tone}>{reason.text}</Notice>}
				<Button
					type="button"
					className="h-10 w-full font-semibold"
					disabled={redirecting}
					onClick={() => {
						setRedirecting(true);
						startSsoSignIn(config);
					}}
				>
					{redirecting ? (
						<>
							<Loader2 className="h-4 w-4 animate-spin" aria-hidden />
							Opening MoH sign-in…
						</>
					) : (
						"Sign in with MoH account"
					)}
				</Button>
				<p className="text-pretty text-center text-xs leading-relaxed text-muted-foreground">
					Use the Ministry of Health account you use for other MoH systems. Forgotten your password? Reset it
					on the MoH sign-in page.
				</p>
			</div>
		);
	} else if (emergency && !config.localFallback) {
		body = (
			<div className="space-y-4">
				<Notice tone="info">
					Emergency password sign-in is switched off. Sign in with your MoH account.
				</Notice>
				<Button asChild variant="outline" className="h-10 w-full">
					<Link href="/login">
						<ArrowLeft className="h-4 w-4" aria-hidden />
						Back to MoH sign-in
					</Link>
				</Button>
			</div>
		);
	} else {
		body = (
			<form onSubmit={handleSubmit} className="space-y-4">
				{emergency && (
					<div className="surface-warning space-y-0.5 rounded-md border px-3 py-2">
						<p className="text-sm font-semibold text-foreground">Administrator emergency sign-in</p>
						<p className="text-xs leading-relaxed text-foreground">
							Only for when MoH sign-in is unavailable. Administrator accounts only; every use is
							recorded.
						</p>
					</div>
				)}

				{error ? (
					<Notice tone="danger">{error}</Notice>
				) : (
					reason && !emergency && <Notice tone={reason.tone}>{reason.text}</Notice>
				)}

				{success && (
					<Alert role="status" className="surface-success">
						<CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
						<AlertDescription className="font-medium text-foreground">
							{success}
						</AlertDescription>
					</Alert>
				)}

				<Field
					label="Username"
					htmlFor="username"
					hint="Your username, not your email address."
				>
					<Input
						type="text"
						value={username}
						onChange={(e) => setUsername(e.target.value)}
						required
						disabled={isLoading}
						autoComplete="username"
						autoCapitalize="none"
						autoCorrect="off"
						spellCheck={false}
						className="h-10"
					/>
				</Field>
				<Field label="Password" htmlFor="password">
					<PasswordInput
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						required
						disabled={isLoading}
						autoComplete="current-password"
						className="h-10"
					/>
				</Field>
				{/* Enabled whenever it is not busy: the fields are
				    `required`, so the browser still stops an empty
				    submit — and a password manager's autofill, which
				    doesn't always fire onChange, no longer leaves the
				    button looking dead. */}
				<Button
					type="submit"
					className="h-10 w-full font-semibold"
					disabled={isLoading}
				>
					{isLoading ? "Signing In…" : "Sign In"}
				</Button>
				{emergency && (
					<Link
						href="/login"
						className="flex items-center justify-center gap-1 rounded-sm text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
					>
						<ArrowLeft className="h-3.5 w-3.5" aria-hidden />
						Back to MoH sign-in
					</Link>
				)}
			</form>
		);
	}

	return (
		<div className="relative flex min-h-screen items-center justify-center bg-cover bg-center">
			{/* Background Image */}
			<div className="absolute inset-0 z-0">
				<Image
					src="/covid.jpg"
					alt="Uganda Health Ministry Background"
					fill
					className="object-cover opacity-20"
				/>
				<div className="absolute inset-0 bg-gradient-to-br from-uganda-black/30 via-uganda-red/40 to-uganda-yellow/40"></div>
			</div>

			{/* Login Form */}
			<Card className="z-10 mx-4 w-full max-w-sm border-0 bg-white/95 shadow-2xl backdrop-blur-sm">
				{/* Stacked, not side by side: a 150px logo beside the title
				    squeezed the title into a sliver on phones. */}
				<CardHeader className="items-center space-y-2 px-6 pb-2 pt-6 text-center">
					<Image
						src="/logo.png"
						alt="Uganda Ministry of Health logo"
						width={84}
						height={84}
						priority
					/>
					<div>
						<CardTitle className="text-lg text-foreground">
							Ministry of Health Uganda
						</CardTitle>
						<CardDescription className="mt-0.5 text-sm">
							Alert Management Portal
						</CardDescription>
					</div>
				</CardHeader>
				<CardContent className="px-6 pb-6">{body}</CardContent>
			</Card>
		</div>
	);
}
