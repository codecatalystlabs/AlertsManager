import { useState } from "react";
import { Label, Slider } from "moh-alerts-ui";

export const RecentActivityWindow = () => {
  const [hours, setHours] = useState([24]);
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="sl-window">Recent activity window</Label>
        <span className="text-sm font-semibold tabular-nums">Last {hours[0]}h</span>
      </div>
      <Slider id="sl-window" min={1} max={72} step={1} value={hours} onValueChange={setHours} aria-label="Hours" />
      <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
        <span>1h</span>
        <span>72h</span>
      </div>
    </div>
  );
};

export const SlaThreshold = () => (
  <div className="grid gap-3">
    <div className="flex items-center justify-between gap-3">
      <Label>Flag as overdue after</Label>
      <span className="text-sm font-semibold tabular-nums">12 hours</span>
    </div>
    <Slider defaultValue={[12]} min={6} max={48} step={6} aria-label="Overdue threshold in hours" />
    <p className="text-xs leading-snug text-muted-foreground">
      Triage must happen within 24h of detection; High-priority signals are chased sooner.
    </p>
  </div>
);

export const Values = () => (
  <div className="grid gap-4">
    <Slider defaultValue={[0]} max={100} aria-label="Empty" />
    <Slider defaultValue={[40]} max={100} aria-label="Partly filled" />
    <Slider defaultValue={[100]} max={100} aria-label="Full" />
  </div>
);

export const Disabled = () => (
  <div className="grid gap-3">
    <div className="flex items-center justify-between gap-3">
      <Label className="opacity-70">Map animation speed</Label>
      <span className="text-sm text-muted-foreground tabular-nums">1 week / s</span>
    </div>
    <Slider defaultValue={[30]} max={100} disabled aria-label="Map animation speed" className="opacity-50" />
  </div>
);
