import { Progress } from "moh-alerts-ui";

export const Default = () => (
  <div className="w-full max-w-sm space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="font-medium">Verified within 24h</span>
      <span className="tabular-nums text-muted-foreground">68%</span>
    </div>
    <Progress value={68} />
  </div>
);

export const Values = () => (
  <div className="w-full max-w-sm space-y-3">
    {[0, 25, 50, 75, 100].map((v) => (
      <div key={v} className="flex items-center gap-3">
        <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{v}%</span>
        <Progress value={v} className="h-2" />
      </div>
    ))}
  </div>
);

export const SyncProgress = () => (
  <div className="w-full max-w-sm space-y-1.5 rounded-lg border bg-card p-3 shadow-sm">
    <div className="flex items-center justify-between text-sm">
      <span className="font-semibold">Pulling 6767 events from eIDSR</span>
      <span className="text-xs tabular-nums text-muted-foreground">3,412 / 5,000</span>
    </div>
    <Progress value={68} className="h-1.5" />
    <p className="text-xs text-muted-foreground">Step 2 of 3 · matching org units to districts</p>
  </div>
);

export const DistrictKpis = () => (
  <div className="w-full max-w-sm space-y-2.5">
    {[
      { district: "Kasese", pct: 92 },
      { district: "Mbale", pct: 71 },
      { district: "Arua", pct: 38 },
    ].map((d) => (
      <div key={d.district} className="space-y-1">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium">{d.district}</span>
          <span className="tabular-nums text-muted-foreground">{d.pct}% triaged on time</span>
        </div>
        <Progress value={d.pct} className="h-2" />
      </div>
    ))}
  </div>
);
