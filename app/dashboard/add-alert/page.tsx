"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangleIcon, ArrowLeft } from "lucide-react";
import { AuthService } from "@/lib/auth";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import {
	AddAlertForm,
	type AlertPayload,
} from "@/components/add-alert-form";

export default function DashboardAddAlertPage() {
	const router = useRouter();

	const submitAlert = async (payload: AlertPayload) => {
		const created = await AuthService.createAlert(payload);
		return created?.id ?? null;
	};

	return (
		<div className="mx-auto max-w-7xl space-y-2.5">
			<PageHeader
				title="Create New Alert"
				description="Add a new health alert to the system"
				actions={
					<Button variant="outline" size="sm" className="h-8 gap-1.5" asChild>
						<Link href="/dashboard/alerts">
							<ArrowLeft />
							Back to Alerts
						</Link>
					</Button>
				}
			/>

			<Card className="shadow-sm">
				<CardHeader className="border-b">
					<CardTitle className="flex items-center gap-2 text-base font-semibold">
						<AlertTriangleIcon className="h-5 w-5 text-primary" aria-hidden />
						Signal details
					</CardTitle>
				</CardHeader>
				<CardContent className="pt-3">
					<AddAlertForm
						audience="staff"
						submitAlert={submitAlert}
						successMessage="Alert created successfully! The alert has been added to the system."
						onSuccess={() => {
							setTimeout(() => {
								router.push("/dashboard/alerts");
							}, 2000);
						}}
						renderActions={(isSubmitting) => (
							<div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={() =>
										router.push("/dashboard/alerts")
									}
								>
									Cancel
								</Button>
								<Button
									type="submit"
									disabled={isSubmitting}
									size="sm"
									className="px-6"
								>
									{isSubmitting
										? "Saving…"
										: "Create alert"}
								</Button>
							</div>
						)}
					/>
				</CardContent>
			</Card>
		</div>
	);
}
