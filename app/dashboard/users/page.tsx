"use client";

import { useAccessPage, type AccessTab } from "@/hooks/access/use-access-page";
import { Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/ui/page-header";
import { accessKnown } from "@/lib/access";
import { AccessLogPanel } from "@/components/access/access-log-panel";
import { ConfidentialDistrictsPanel } from "@/components/access/confidential-districts-panel";
import { RolesPanel } from "@/components/access/roles-panel";
import { SsoPanel } from "@/components/access/sso-panel";
import { UsersPanel } from "@/components/access/users-panel";

/**
 * Users & Access: accounts, the roles they hold, the confidential districts
 * (who may open their signals), and the log of every change. Each tab shows
 * only when the account may use it; the page itself opens for any one of
 * users.view, roles.manage, audit.view or districts.confidential_manage
 * (lib/access.ts PAGE_ACCESS), and the API enforces every action regardless.
 */
export default function UsersAccessPage() {
	const {
		actor, tabs, tab, setTab, roles, catalogue, usersFilter, setUsersFilter, showMissingArea, showUsers,
	} = useAccessPage();

	// The permission alone on a regional or district role opens the page but
	// grants nothing (canManageConfidentialDistricts): say so, don't spin.
	if (actor && accessKnown(actor) && tabs.length === 0) {
		return (
			<div className="space-y-2.5">
				<PageHeader title="Users & Access" />
				<p className="text-sm text-muted-foreground">
					Your role has nothing to manage here. Confidential districts are managed from national accounts.
				</p>
			</div>
		);
	}

	if (!actor || !accessKnown(actor) || !tab) {
		return (
			<div className="flex h-64 items-center justify-center">
				<Loader2 className="h-8 w-8 animate-spin text-uganda-red" />
			</div>
		);
	}

	return (
		<div className="space-y-2.5">
			<PageHeader
				title="Users & Access"
			/>

			<Tabs value={tab} onValueChange={(v) => setTab(v as AccessTab)} className="w-full">
				<TabsList>
					{tabs.map((t) => (
						<TabsTrigger key={t.value} value={t.value}>
							{t.label}
						</TabsTrigger>
					))}
				</TabsList>
				<TabsContent value="users" className="mt-2.5">
					<UsersPanel
						actor={actor}
						roles={roles.data}
						filter={usersFilter}
						onFilterChange={setUsersFilter}
						onAccountsChanged={roles.reload}
					/>
				</TabsContent>
				<TabsContent value="roles" className="mt-2.5">
					<RolesPanel
						actor={actor}
						roles={roles.data}
						loading={roles.loading}
						error={roles.error}
						onReload={roles.reload}
						groups={catalogue.data}
						onShowMissingArea={showMissingArea}
					/>
				</TabsContent>
				<TabsContent value="sso" className="mt-2.5">
					<SsoPanel actor={actor} onShowUsers={showUsers} />
				</TabsContent>
				<TabsContent value="districts" className="mt-2.5">
					<ConfidentialDistrictsPanel actor={actor} />
				</TabsContent>
				<TabsContent value="log" className="mt-2.5">
					<AccessLogPanel actor={actor} groups={catalogue.data} />
				</TabsContent>
			</Tabs>
		</div>
	);
}
