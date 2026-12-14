import * as React from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
} from "moh-alerts-ui";
import {
  FileBarChart,
  FlaskConical,
  Headset,
  LayoutDashboard,
  Map as MapIcon,
  PlaneLanding,
  RadioTower,
  ShieldQuestion,
  Siren,
  Stethoscope,
  UsersRound,
} from "lucide-react";

// The app's tailwind theme has no `sidebar` colour utilities (bg-sidebar,
// bg-sidebar-accent… are never generated), so the shell is coloured with the
// same tokens the app's own rail uses (components/modern-sidebar.tsx).
const SHELL = "border-r border-border bg-card text-foreground";
const ACTIVE = "bg-primary/10 font-semibold text-primary hover:bg-primary/10 hover:text-primary";
const IDLE = "font-medium text-foreground/85 hover:bg-muted hover:text-foreground [&>svg]:text-muted-foreground";
const LABEL = "h-7 text-[11px] font-semibold text-muted-foreground";

type NavItem = { name: string; icon: React.ComponentType; badge?: string };
const GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "Main", items: [{ name: "Dashboard", icon: LayoutDashboard }] },
  {
    label: "Signal Pipeline",
    items: [
      { name: "Raw Information", icon: RadioTower, badge: "87" },
      { name: "Signal Register", icon: ShieldQuestion },
      { name: "Lab Requests", icon: FlaskConical },
    ],
  },
  {
    label: "Sources",
    items: [
      { name: "6767 Messages", icon: Headset },
      { name: "eCHIS", icon: Stethoscope },
      { name: "PoE", icon: PlaneLanding },
    ],
  },
  {
    label: "Insights",
    items: [
      { name: "Signals Map", icon: MapIcon },
      { name: "Reports", icon: FileBarChart },
    ],
  },
  { label: "Administration", items: [{ name: "Users & Access", icon: UsersRound }] },
];

const Shell = ({ width, children }: { width: string; children: React.ReactNode }) => (
  <SidebarProvider
    style={{ "--sidebar-width": width, minHeight: 0, height: 660 } as React.CSSProperties}
    className="overflow-hidden rounded-lg border border-border"
  >
    {children}
  </SidebarProvider>
);

const Brand = ({ compact = false }: { compact?: boolean }) => (
  <SidebarHeader className={compact ? "h-12 items-center justify-center border-b border-border p-0" : "h-12 flex-row items-center gap-2 border-b border-border px-2.5"}>
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
      <Siren className="h-4 w-4" aria-hidden />
    </div>
    {!compact && (
      <div className="min-w-0">
        <p className="truncate text-sm font-bold leading-tight tracking-wide text-foreground">HEALTH ALERT</p>
        <p className="truncate text-[11px] font-medium text-muted-foreground">Ministry of Health Uganda</p>
      </div>
    )}
  </SidebarHeader>
);

const PageStub = () => (
  <main className="flex-1 space-y-1 bg-background p-4">
    <h1 className="text-lg font-semibold text-foreground">Signal Register</h1>
    <p className="text-xs text-muted-foreground">Triaged signals waiting for desk or field verification.</p>
  </main>
);

export const AppNavigation = () => (
  <Shell width="14rem">
    <Sidebar collapsible="none" className={SHELL}>
      <Brand />
      <SidebarContent className="gap-0">
        {GROUPS.map((group) => (
          <SidebarGroup key={group.label} className="py-1">
            <SidebarGroupLabel className={LABEL}>{group.label}</SidebarGroupLabel>
            <SidebarMenu className="gap-0.5">
              {group.items.map((item) => {
                const active = item.name === "Signal Register";
                return (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton isActive={active} className={`text-[13px] ${active ? ACTIVE : IDLE}`}>
                      <item.icon />
                      <span>{item.name}</span>
                    </SidebarMenuButton>
                    {item.badge && <SidebarMenuBadge className="text-muted-foreground">{item.badge}</SidebarMenuBadge>}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t border-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className={IDLE}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">
                KS
              </span>
              <span className="grid min-w-0 leading-tight">
                <span className="truncate text-sm font-semibold text-foreground">Kasese DSFP</span>
                <span className="truncate text-xs text-muted-foreground">District surveillance</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
    <PageStub />
  </Shell>
);

export const CollapsedRail = () => (
  <Shell width="3.5rem">
    <Sidebar collapsible="none" className={SHELL}>
      <Brand compact />
      <SidebarContent className="gap-0">
        {GROUPS.map((group, gi) => (
          <SidebarGroup key={group.label} className={gi > 0 ? "border-t border-border py-1.5" : "py-1.5"}>
            <SidebarMenu className="items-center gap-0.5">
              {group.items.map((item) => {
                const active = item.name === "Signal Register";
                return (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton
                      isActive={active}
                      aria-label={item.name}
                      title={item.name}
                      className={`h-9 w-9 justify-center p-0 ${active ? ACTIVE : IDLE}`}
                    >
                      <item.icon />
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
    <PageStub />
  </Shell>
);

export const PipelineSubmenu = () => (
  <Shell width="14rem">
    <Sidebar collapsible="none" className={SHELL}>
      <Brand />
      <SidebarContent className="gap-0">
        <SidebarGroup className="py-1">
          <SidebarGroupLabel className={LABEL}>Signal Pipeline</SidebarGroupLabel>
          <SidebarMenu className="gap-0.5">
            <SidebarMenuItem>
              <SidebarMenuButton className={`text-[13px] ${IDLE}`}>
                <RadioTower />
                <span>Raw Information</span>
              </SidebarMenuButton>
              <SidebarMenuSub className="border-border">
                {[
                  { name: "Untriaged", count: "87" },
                  { name: "Triaged", count: "1,197", active: true },
                  { name: "Verified", count: "962" },
                  { name: "Risk Assessed", count: "214" },
                  { name: "Discarded", count: "2,276" },
                ].map((s) => (
                  <SidebarMenuSubItem key={s.name}>
                    <SidebarMenuSubButton
                      href="#"
                      isActive={s.active}
                      className={`justify-between text-[13px] ${s.active ? ACTIVE : IDLE}`}
                    >
                      <span className="min-w-0 flex-1 truncate">{s.name}</span>
                      <span className="shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground">{s.count}</span>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton className={`text-[13px] ${IDLE}`}>
                <Siren />
                <span>Alerts</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
    <PageStub />
  </Shell>
);

export const LoadingMenu = () => (
  <Shell width="14rem">
    <Sidebar collapsible="none" className={SHELL}>
      <Brand />
      <SidebarContent className="gap-0">
        {[3, 3, 2].map((n, gi) => (
          <SidebarGroup key={gi} className="py-1">
            <SidebarMenu className="gap-0.5">
              {Array.from({ length: n }).map((_, i) => (
                <SidebarMenuItem key={i}>
                  <SidebarMenuSkeleton showIcon />
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
    <PageStub />
  </Shell>
);
