import { StatCard, accentInk, tintedInk } from "moh-alerts-ui";
import { AlertTriangle, CheckCircle2, Clock, Inbox, ShieldAlert, Users } from "lucide-react";

export const DashboardKpis = () => (
  <div className="grid grid-cols-2 gap-3">
    <StatCard title="Signals this week" value="1,284" icon={Inbox} ink={tintedInk("primary")} subText="+12% vs last week" />
    <StatCard title="Verified" value="962" icon={CheckCircle2} ink={tintedInk("success")} subText="74.9% of triaged" />
    <StatCard title="Awaiting triage" value="87" icon={Clock} ink={tintedInk("warning")} hint="Signals logged but not yet triaged." />
    <StatCard title="Risk assessed: High" value="14" icon={ShieldAlert} ink={tintedInk("destructive")} subText="Kasese, Mbale, Arua" />
  </div>
);

export const AccentTones = () => (
  <div className="grid grid-cols-2 gap-3">
    <StatCard title="Accounts" value="342" icon={Users} ink={accentInk("primary")} />
    <StatCard title="Active" value="318" icon={CheckCircle2} ink={accentInk("success")} />
    <StatCard title="No role" value="9" subText="Cannot sign in" icon={AlertTriangle} ink={accentInk("warning")} />
    <StatCard title="Overdue > 24h" value="23" icon={Clock} ink={accentInk("destructive")} />
  </div>
);

export const FilterToggle = () => (
  <div className="grid grid-cols-2 gap-3">
    <StatCard title="Untriaged" value="87" icon={Inbox} ink={accentInk("warning")} onClick={() => {}} isActive />
    <StatCard title="Triaged" value="1,197" icon={CheckCircle2} ink={accentInk("muted")} onClick={() => {}} />
  </div>
);

export const Loading = () => (
  <div className="grid grid-cols-2 gap-3">
    <StatCard title="Signals this week" value="—" icon={Inbox} isLoading />
    <StatCard title="Verified" value="—" icon={CheckCircle2} ink={tintedInk("success")} isLoading />
  </div>
);
