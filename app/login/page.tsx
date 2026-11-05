"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Field } from "@/components/ui/field";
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
import { AlertCircle, CheckCircle2 } from "lucide-react";
import Image from "next/image";

/** Why the last session ended, when the API ended it (?reason=). */
const SIGNED_OUT_BECAUSE: Record<string, string> = {
	inactive: "Your account has been deactivated. Ask an administrator to reactivate it.",
	no_role: "Your account has no access role assigned. Ask an administrator to assign one.",
};

export default function LoginPage() {
	const router = useRouter();
	const { isAuthenticated, isReady } = useAuthStatus();
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	// Read after mount: the page is prerendered without the query string.
	useEffect(() => {
		const reason = new URLSearchParams(window.location.search).get("reason") ?? "";
		if (SIGNED_OUT_BECAUSE[reason]) setError(SIGNED_OUT_BECAUSE[reason]);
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
				<CardContent className="px-6 pb-6">
					<form onSubmit={handleSubmit} className="space-y-4">
						{error && (
							<Alert role="alert" className="surface-danger">
								<AlertCircle className="h-4 w-4 text-destructive" aria-hidden />
								<AlertDescription className="font-medium text-destructive">
									{error}
								</AlertDescription>
							</Alert>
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
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
