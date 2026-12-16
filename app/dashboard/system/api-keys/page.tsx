"use client";

import { Loader2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ApiKeysPanel } from "@/components/system/api-keys-panel";
import { useCurrentUser } from "@/hooks/use-current-user";
import { accessKnown } from "@/lib/access";

/**
 * System configuration → API keys: the keys partner systems send to
 * alertsMIS. The built-in administrator only — the page guard answers
 * everyone else from lib/access.ts (superAdminOnly), and the API refuses them
 * whatever their role holds.
 */
export default function ApiKeysPage() {
	const actor = useCurrentUser();

	// Nothing is fetched until the session says who this is: a session from an
	// older release carries no permissions until AuthWrapper refreshes it.
	if (!actor || !accessKnown(actor) || actor.isSuperAdmin !== true) {
		return (
			<div className="flex h-64 items-center justify-center" aria-busy="true" aria-label="Loading">
				<Loader2 className="h-8 w-8 animate-spin text-uganda-red" aria-hidden />
			</div>
		);
	}

	return (
		<div className="space-y-2.5">
			<PageHeader
				title="API keys"
			/>
			<ApiKeysPanel />
		</div>
	);
}
