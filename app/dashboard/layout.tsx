"use client";

import type React from "react";

import { Button } from "@/components/ui/button";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { ModernSidebar } from "@/components/modern-sidebar";
import { AuthWrapper } from "@/components/auth-wrapper";
import {
	useSidebarState,
	getMainContentPaddingClass,
} from "@/hooks/use-sidebar-state";
import { cn } from "@/lib/utils";
import { ApiBackendStatus } from "@/components/api-backend-status";
import { UserMenu } from "@/components/user-menu";
import { NotificationBell } from "@/components/notification-bell";
import { PageAccessGate } from "@/components/page-access-gate";

export default function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const {
		mobileOpen,
		openMobile,
		closeMobile,
		collapsed,
		toggleCollapsed,
		hydrated,
	} = useSidebarState();

	return (
		<AuthWrapper>
			<div className="min-h-screen bg-gray-50/50">
				<ModernSidebar
					mobileOpen={mobileOpen}
					onMobileClose={closeMobile}
					collapsed={collapsed}
				/>

				<div
					className={cn(
						"transition-[padding] duration-300 ease-in-out",
						hydrated
							? getMainContentPaddingClass(collapsed)
							: "lg:pl-56"
					)}
				>
					<div className="sticky top-0 z-40 flex h-12 items-center gap-x-3 border-b border-gray-200/50 bg-white/80 backdrop-blur-xl px-3 shadow-sm sm:gap-x-4 sm:px-4">
						<Button
							variant="ghost"
							size="sm"
							className="lg:hidden"
							onClick={openMobile}
							aria-expanded={mobileOpen}
							aria-controls="mobile-sidebar"
							aria-label="Open navigation menu"
						>
							<Menu className="h-5 w-5" />
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className="hidden lg:inline-flex"
							onClick={toggleCollapsed}
							aria-expanded={!collapsed}
							aria-controls="desktop-sidebar"
							aria-label={
								collapsed
									? "Expand sidebar"
									: "Collapse sidebar"
							}
						>
							{collapsed ? (
								<PanelLeftOpen className="h-5 w-5" />
							) : (
								<PanelLeftClose className="h-5 w-5" />
							)}
						</Button>
						{/* min-w-0 lets the title truncate; without it the row's min-content
						    (the full title) pushed phone layouts out to ~600px wide. */}
						<div className="flex min-w-0 flex-1 gap-x-4 self-stretch lg:gap-x-6">
							<div className="flex flex-1 items-center min-w-0">
								{/* A paragraph, not an h1: each page carries its own h1, and
								    two per page muddled the outline. Short name on phones —
								    the full one only ever showed as "Uganda Health Alert Ma…". */}
								<p className="truncate text-base font-semibold text-foreground sm:text-lg">
									<span className="sm:hidden">alertsMIS</span>
									<span className="hidden sm:inline">
										Uganda Health Alert Management System (alertsMIS)
									</span>
								</p>
							</div>
							<div className="flex items-center gap-x-3 shrink-0 sm:gap-x-4">
								{process.env.NODE_ENV === "development" ? (
									<ApiBackendStatus />
								) : (
									<div className="hidden sm:flex sm:items-center sm:space-x-2">
										<div className="h-2 w-2 bg-success rounded-full animate-pulse" />
										<span className="text-sm text-gray-700">
											System Online
										</span>
									</div>
								)}
								<NotificationBell />
								<div className="h-6 w-px bg-gray-200" aria-hidden />
								<UserMenu />
							</div>
						</div>
					</div>

					<main className="py-3">
						<div className="mx-auto max-w-[1600px] px-3 sm:px-4 lg:px-5 2xl:max-w-none">
							<PageAccessGate>{children}</PageAccessGate>
						</div>
					</main>
				</div>
			</div>
		</AuthWrapper>
	);
}
