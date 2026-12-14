import { Badge, statusBadgeClass } from "moh-alerts-ui";

export const Variants = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Badge>New signal</Badge>
    <Badge variant="secondary">Routine</Badge>
    <Badge variant="destructive">Very high risk</Badge>
    <Badge variant="outline">Kasese</Badge>
  </div>
);

export const SourceOfSignal = () => (
  <div className="flex flex-wrap items-center gap-2">
    {["6767 Hotline", "eIDSR", "eCHIS", "Point of Entry", "Community"].map((source) => (
      <Badge key={source} variant="outline" className="border-uganda-blue text-uganda-blue">
        {source}
      </Badge>
    ))}
  </div>
);

export const CaseStatus = () => (
  <div className="flex flex-wrap items-center gap-2">
    {["Alive", "Dead", "Unknown"].map((status) => (
      <Badge key={status} variant="secondary" className={statusBadgeClass(status)}>
        {status}
      </Badge>
    ))}
  </div>
);

const PRIORITY_CLASS: Record<string, string> = {
  High: "border-destructive/30 bg-destructive/10 text-destructive",
  Medium: "border-warning/40 bg-warning/15 text-foreground",
  Low: "border-border bg-muted text-muted-foreground",
};

export const TriagePriority = () => (
  <div className="flex flex-wrap items-center gap-2">
    {["High", "Medium", "Low"].map((p) => (
      <Badge key={p} variant="outline" className={`h-5 px-1.5 text-[11px] font-medium ${PRIORITY_CLASS[p]}`}>
        {p}
      </Badge>
    ))}
  </div>
);

export const ResponseTaken = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Badge variant="secondary" className="text-xs">
      Sample collected
    </Badge>
    <Badge variant="secondary" className="text-xs">
      Case isolated
    </Badge>
    <Badge variant="outline" className="text-xs">
      Measles
    </Badge>
    <Badge variant="outline" className="text-xs">
      Cholera
    </Badge>
  </div>
);
