"use client";

import { useEffect, useId, useRef, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { accessKnown, canOpen, isSuperAdminOnlyPage } from "@/lib/access";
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
	ChevronDown,
	KeyRound,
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
	// The built-in administrator only (lib/access.ts superAdminOnly): what lets
	// partner systems write into the register.
	{
		label: "System configuration",
		items: [{ name: "API keys", href: "/dashboard/system/api-keys", icon: KeyRound }],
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
						"fixed inset-y-0 left-0 flex w-[min(14rem,80vw)] flex-col bg-card shadow-2xl transition-transform duration-300 ease-out",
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

/** Paths that several entries share under different queries, like ?stage=. */
const queryRoutedPaths = new Set(
	navigationGroups.flatMap((group) =>
		group.items.filter((item) => item.href.includes("?")).map((item) => item.href.split("?")[0]),
	),
);

/** An entry without a query matches its page under any query, unless queues share that page. */
function matchesOwnPage(href: string, currentUrl: string) {
	if (href.includes("?")) return false;
	const path = currentUrl.split("?")[0];
	return path === href && !queryRoutedPaths.has(path);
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
	// A page no queue shares (POE Signals with ?source=poesgo, say) stays
	// active whatever its own query says.
	const isActive = currentUrl === item.href || matchesOwnPage(item.href, currentUrl);
	const badge = getBadgeValue(item);

	return (
		<Link
			href={item.href}
			onClick={onNavigate}
			title={collapsed ? item.name : undefined}
			aria-current={isActive ? "page" : undefined}
			className={cn(
				"relative flex items-center rounded-md text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
				collapsed ? "mx-auto h-9 w-9 justify-center" : "gap-2.5 px-2",
				!collapsed && (onNavigate ? "h-9" : "h-8"),
				isActive
					? "bg-primary/10 font-semibold text-primary hover:bg-primary/10 hover:text-primary before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
					: "text-muted-foreground hover:bg-muted hover:text-foreground"
			)}
		>
			<item.icon
				aria-hidden
				className="h-4 w-4 shrink-0"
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

function SidebarGroup({
	group,
	first,
	currentUrl,
	getBadgeValue,
	collapsed,
	onNavigate,
}: {
	group: NavigationGroup;
	first: boolean;
	currentUrl: string;
	getBadgeValue: (item: NavigationItem) => string | null;
	collapsed: boolean;
	onNavigate?: () => void;
}) {
	const labelId = useId();
	const listId = useId();
	const [open, setOpen] = useState(true);
	const labelled = group.label !== "Main";
	const shown = collapsed || !labelled || open;
	const holdsCurrent = group.items.some(
		(item) => currentUrl === item.href || matchesOwnPage(item.href, currentUrl)
	);

	// Reopen the destination's group using Alerts' query-aware route rules.
	useEffect(() => {
		if (holdsCurrent) setOpen(true);
	}, [currentUrl, holdsCurrent]);

	return (
		<div className={cn(
			"flex flex-col gap-0.5",
			(collapsed ? !first : labelled) && "border-t border-border pt-3"
		)}>
			{labelled && !collapsed && (
				<button
					type="button"
					aria-expanded={open}
					aria-controls={listId}
					onClick={() => setOpen((value) => !value)}
					className="flex h-7 w-full items-center rounded-md px-2 text-xs font-bold uppercase tracking-wider text-foreground hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
				>
					<span id={labelId} className="flex-1 text-left">{group.label}</span>
					<ChevronDown
						aria-hidden
						className={cn(
							"h-4 w-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none",
							!open && "-rotate-90"
						)}
					/>
				</button>
			)}
			<ul
				id={listId}
				hidden={!shown}
				aria-labelledby={labelled && !collapsed ? labelId : undefined}
				aria-label={collapsed ? group.label : undefined}
				className={cn("flex-col gap-0.5", shown ? "flex" : "hidden")}
			>
				{group.items.map((item) => (
					<li key={item.href}>
						<NavLink
							item={item}
							currentUrl={currentUrl}
							getBadgeValue={getBadgeValue}
							collapsed={collapsed}
							onNavigate={onNavigate}
						/>
					</li>
				))}
			</ul>
		</div>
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
							: // Until permissions arrive, show the rest of the rail but
								// never the administrator-only pages.
								group.items.filter((item) => !isSuperAdminOnlyPage(item.href)),
				}))
				.filter((group) => group.items.length > 0),
		[user]
	);

	return (
		<div className="flex h-full flex-col overflow-hidden border-r border-border bg-card font-sans">
			{/* Brand header */}
			<div
				className={cn(
					// Same height as the topbar it sits beside (h-12 in the dashboard
					// layout), so the brand block and the page title share a baseline
					// instead of the sidebar overhanging it.
					"flex h-12 shrink-0 items-center border-b border-border",
					collapsed ? "justify-center px-1.5" : "gap-2.5 px-3",
					// The phone drawer pins its close button over this row.
					onNavigate && "pr-12"
				)}
			>
				<MohLogo size="sm" className="h-9 w-9" />
				{!collapsed && (
					<div className="min-w-0">
						<p className="truncate text-sm font-semibold leading-tight text-foreground">
							HEALTH ALERT
						</p>
						<p className="truncate text-xs text-muted-foreground">
							Ministry of Health Uganda
						</p>
					</div>
				)}
			</div>

			{/* Navigation */}
			<ScrollArea className="min-h-0 flex-1">
				<nav
					className={cn("flex flex-col gap-3 py-3", collapsed ? "px-1.5" : "px-2")}
					aria-label="Sidebar navigation"
				>
					{visibleGroups.map((group, groupIndex) => (
						<SidebarGroup
							key={group.label}
							group={group}
							first={groupIndex === 0}
							currentUrl={currentUrl}
							getBadgeValue={getBadgeValue}
							collapsed={collapsed}
							onNavigate={onNavigate}
						/>
					))}
				</nav>
			</ScrollArea>
		</div>
	);
}
