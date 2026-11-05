"use client";

import { useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { accessKnown, canOpen } from "@/lib/access";
import { useCurrentUser } from "@/hooks/use-current-user";
import { cn } from "@/lib/utils";
import {
	LayoutDashboard,
	BellPlus,
	Siren,
	UsersRound,
	Building2,
	ListTree,
	X,
	RadioTower,
	Headset,
	CircleUser,
	FileBarChart,
	Map as MapIcon,
	Stethoscope,
	PlaneLanding,
	MessageCircleReply,
	ShieldQuestion,
	ShieldCheck,
	Archive,
	FlaskConical,
} from "lucide-react";
import { MohLogo } from "@/components/moh-logo";

interface NavigationItem {
	name: string;
	href: string;
	icon: React.ComponentType<{ className?: string }>;
	badge?: string | null;
}

interface NavigationGroup {
	label: string;
	items: NavigationItem[];
}

/**
 * Navigation follows the EBS steps, not the transports signals arrive on.
 *
 * It used to list one destination per source — 6767, eCHIS, POE, the register —
 * which answers "where did this come from?" A person opening the app needs the
 * other question answered: "what do I work next?" So the spine is now the
 * guideline's own sequence of gates (§3), each entry a live queue, and the
 * source pages are demoted to what they actually are: feed inspectors used for
 * reconciliation, not inboxes.
 */
const navigationGroups: NavigationGroup[] = [
	{
		label: "Main",
		items: [
			{ name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
			{ name: "Add Alert", href: "/add-alert", icon: BellPlus },
		],
	},
	{
	
		label: "Signal Pipeline",
		items: [
			{ name: "Raw Information", href: "/dashboard/signal-logs", icon: RadioTower },
		
			{
				name: "Signal Register (Triaged)",
				href: "/dashboard/signal-logs?stage=verification",
				icon: ShieldQuestion,
			},
			{
				name: "Verified",
				href: "/dashboard/signal-logs?stage=risk",
				icon: ShieldCheck,
			},
			{
				name: "Risk Assessed",
				href: "/dashboard/signal-logs?stage=feedback",
				icon: MessageCircleReply,
			},
			{ name: "Alerts", href: "/dashboard/alerts", icon: Siren },
			// The pipeline's other exit. The guideline's rule is "discard AND
			// record", so a discarded signal is a decision that was taken, not a
			// row that vanished — at triage, desk verification or field
			// verification. Removed on 2026-08-28 and restored on 2026-10-05:
			// without it nothing in the app reached the ~10,000 discards, and
			// nobody could see them.
			{
				name: "Discarded Events",
				href: "/dashboard/signal-logs?stage=discarded",
				icon: Archive,
			},
			// Not a gate of its own: samples are taken for signals at any step,
			// and this is where their requests and results are followed up.
			{ name: "Lab Requests", href: "/dashboard/lab-requests", icon: FlaskConical },
		],
	},
	{
		// Feed inspectors. A signal only enters the pipeline when it is linked
		// or forwarded from here, which is why these stay reachable.
		label: "Sources",
		items: [
			{ name: "6767 Signals", href: "/dashboard/eidsr-alerts", icon: Headset },
			{ name: "eCHIS Signals", href: "/dashboard/echis-alerts", icon: Stethoscope },
			{ name: "POE Signals", href: "/dashboard/poe-alerts", icon: PlaneLanding },
		],
	},
	{
		label: "Insights",
		items: [
			{ name: "Map", href: "/dashboard/map", icon: MapIcon },
			{
				name: "Summaries / Reports",
				href: "/dashboard/reports",
				icon: FileBarChart,
			},
		],
	},
	{
		label: "Administration",
		items: [
			{ name: "Users & Access", href: "/dashboard/users", icon: UsersRound },
			{
				name: "Dropdown Options",
				href: "/dashboard/dropdown-options",
				icon: ListTree,
			},
			// Everyone signed in may LOOK UP a facility (a district biostat needs
			// the list for their district); the page hides its add/edit/delete
			// controls without facilities.manage, and the API enforces that.
			{
				name: "Health Facilities",
				href: "/dashboard/facilities",
				icon: Building2,
			},
			{ name: "Profile", href: "/dashboard/profile", icon: CircleUser },
		],
	},
];

interface ModernSidebarProps {
	mobileOpen: boolean;
	onMobileClose: () => void;
	collapsed: boolean;
}

export function ModernSidebar({
	mobileOpen,
	onMobileClose,
	collapsed,
}: ModernSidebarProps) {
	const pathname = usePathname();
	// The pipeline queues are the same page under different ?stage= values, so
	// the active item cannot be decided on pathname alone — without the search
	// string every queue would highlight "Raw Information".
	const searchParams = useSearchParams();
	const currentUrl = useMemo(() => {
		const query = searchParams?.toString();
		return query ? `${pathname}?${query}` : pathname;
	}, [pathname, searchParams]);
	const mobilePanelRef = useRef<HTMLDivElement>(null);
	const closeButtonRef = useRef<HTMLButtonElement>(null);


	useEffect(() => {
		if (!mobileOpen) return;

		const previousFocus = document.activeElement as HTMLElement | null;
		closeButtonRef.current?.focus();

		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") onMobileClose();
		};
		document.addEventListener("keydown", onKeyDown);
		document.body.style.overflow = "hidden";

		return () => {
			document.removeEventListener("keydown", onKeyDown);
			document.body.style.overflow = "";
			previousFocus?.focus();
		};
	}, [mobileOpen, onMobileClose]);

	const getBadgeValue = (item: NavigationItem): string | null => {
		return item.badge ?? null;
	};

	const contentProps = {
		currentUrl,
		getBadgeValue,
	};

	return (
		<>
			{/* Mobile drawer */}
			<div
				className={cn(
					"fixed inset-0 z-50 lg:hidden transition-opacity duration-300",
					mobileOpen
						? "pointer-events-auto opacity-100"
						: "pointer-events-none opacity-0"
				)}
				role="dialog"
				aria-modal="true"
				aria-hidden={!mobileOpen}
				aria-label="Navigation menu"
				id="mobile-sidebar"
			>
				<button
					type="button"
					className="fixed inset-0 bg-gray-900/70 backdrop-blur-sm"
					onClick={onMobileClose}
					aria-label="Close navigation menu"
					tabIndex={mobileOpen ? 0 : -1}
				/>
				<div
					ref={mobilePanelRef}
					className={cn(
						"fixed inset-y-0 left-0 flex w-[min(14rem,80vw)] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out",
						mobileOpen ? "translate-x-0" : "-translate-x-full"
					)}
				>
					<SidebarContent {...contentProps} collapsed={false} onNavigate={onMobileClose} />
					<div className="absolute right-2 top-2">
						<Button
							ref={closeButtonRef}
							variant="ghost"
							size="icon"
							onClick={onMobileClose}
							className="h-8 w-8 text-muted-foreground hover:bg-muted hover:text-foreground"
							aria-label="Close navigation menu"
						>
							<X className="h-5 w-5" aria-hidden />
						</Button>
					</div>
				</div>
			</div>

			{/* Desktop sidebar */}
			<aside
				id="desktop-sidebar"
				className={cn(
					"hidden lg:fixed lg:inset-y-0 lg:z-30 lg:flex lg:flex-col transition-[width] duration-300 ease-in-out",
					collapsed ? "lg:w-14" : "lg:w-56"
				)}
				aria-label="Main navigation"
			>
				<SidebarContent {...contentProps} collapsed={collapsed} />
			</aside>
		</>
	);
}

function NavLink({
	item,
	currentUrl,
	getBadgeValue,
	collapsed,
	onNavigate,
}: {
	item: NavigationItem;
	currentUrl: string;
	getBadgeValue: (item: NavigationItem) => string | null;
	collapsed: boolean;
	onNavigate?: () => void;
}) {
	// Exact match including the query, so /signal-logs and
	// /signal-logs?stage=triage are different destinations — which they are.
	const isActive = currentUrl === item.href;
	const badge = getBadgeValue(item);

	return (
		<Link
			href={item.href}
			onClick={onNavigate}
			title={collapsed ? item.name : undefined}
			aria-current={isActive ? "page" : undefined}
			className={cn(
				// 32px rows: a comfortable pointer and touch target (the old
				// 25px rows sat right on the WCAG 2.5.8 floor) that still fits
				// every group on a 900px-tall screen without scrolling.
				"group relative flex items-center rounded-md text-[13px] leading-tight outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
				collapsed ? "mx-auto h-9 w-9 justify-center" : "h-8 gap-2.5 px-2.5",
				isActive
					? "bg-primary/10 font-semibold text-primary"
					: "font-medium text-foreground/85 hover:bg-muted hover:text-foreground"
			)}
		>
			<item.icon
				aria-hidden
				className={cn(
					"h-4 w-4 shrink-0 transition-colors",
					isActive
						? "text-primary"
						: "text-muted-foreground group-hover:text-foreground"
				)}
			/>
			{!collapsed && (
				<>
					<span className="truncate">{item.name}</span>
					{badge && (
						<Badge
							variant="secondary"
							className={cn(
								"ml-auto h-4 px-1 text-[10px] font-semibold",
								isActive
									? "bg-primary/15 text-primary"
									: badge === "New"
										? "bg-uganda-yellow text-uganda-black"
										: "bg-muted text-foreground"
							)}
						>
							{badge}
						</Badge>
					)}
				</>
			)}
			{collapsed && badge && (
				<span
					className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-uganda-red px-1 text-[10px] font-semibold text-white"
					aria-label={`${item.name}: ${badge}`}
				>
					{badge.length > 2 ? "•" : badge}
				</span>
			)}
		</Link>
	);
}

function SidebarContent({
	currentUrl,
	getBadgeValue,
	collapsed,
	onNavigate,
}: {
	currentUrl: string;
	getBadgeValue: (item: NavigationItem) => string | null;
	collapsed: boolean;
	onNavigate?: () => void;
}) {
	// Each entry shows only if the account may open its page — the same
	// PAGE_ACCESS table the page guard uses (lib/access.ts), so the rail never
	// offers a page that would answer "no access". Resolved after mount
	// (localStorage is client-only) and again whenever the session refreshes;
	// a session stored by an older release shows the full rail until its
	// permissions arrive, like the page guard. The API enforces every
	// permission independently; this is UX.
	const user = useCurrentUser();
	const visibleGroups = useMemo(
		() =>
			navigationGroups
				.map((group) => ({
					...group,
					items: !user
						? []
						: accessKnown(user)
							? group.items.filter((item) => canOpen(user, item.href))
							: group.items,
				}))
				.filter((group) => group.items.length > 0),
		[user]
	);

	return (
		<div className="flex h-full flex-col overflow-hidden border-r border-border bg-white">
			{/* Brand header */}
			<div
				className={cn(
					// Same height as the topbar it sits beside (h-12 in the dashboard
					// layout), so the brand block and the page title share a baseline
					// instead of the sidebar overhanging it.
					"flex h-12 shrink-0 items-center border-b border-border",
					collapsed ? "justify-center px-1.5" : "gap-2 px-2.5",
					// The phone drawer pins its close button over this row.
					onNavigate && "pr-12"
				)}
			>
				<MohLogo size="sm" className="border-gray-200" />
				{!collapsed && (
					<div className="min-w-0">
						<p className="truncate text-sm font-bold leading-tight tracking-wide text-foreground">
							HEALTH ALERT
						</p>
						<p className="truncate text-[11px] font-medium text-muted-foreground">
							Ministry of Health Uganda
						</p>
					</div>
				)}
			</div>

			{/* Navigation */}
			<ScrollArea className="flex-1">
				<nav
					className={cn("space-y-4 py-3", collapsed ? "px-1.5" : "px-2")}
					aria-label="Sidebar navigation"
				>
					{visibleGroups.map((group, groupIndex) => (
						<div key={group.label} className="space-y-0.5">
							{collapsed
								? groupIndex > 0 && (
									<div className="mx-1.5 mb-2 border-t border-border" aria-hidden />
								)
								: (
									// A plain label, not a heading: these name groups of links,
									// and an h3 under the page's own h1 broke the outline.
									<p className="px-2.5 pb-1 text-[11px] font-semibold leading-none text-muted-foreground">
										{group.label}
									</p>
								)}
							{group.items.map((item) => (
								<NavLink
									key={item.name}
									item={item}
									currentUrl={currentUrl}
									getBadgeValue={getBadgeValue}
									collapsed={collapsed}
									onNavigate={onNavigate}
								/>
							))}
						</div>
					))}
				</nav>
			</ScrollArea>
		</div>
	);
}
