import { StatCard, StatCardSkeleton, tintedInk } from "moh-alerts-ui";
import { Inbox } from "lucide-react";

export const Default = () => (
  <div style={{ width: 220 }}>
    <StatCardSkeleton />
  </div>
);

export const Row = () => (
  <div className="grid grid-cols-2 gap-2" style={{ width: 460 }}>
    <StatCardSkeleton />
    <StatCardSkeleton />
  </div>
);

export const LoadingThenLoaded = () => (
  <div className="grid grid-cols-2 gap-2" style={{ width: 460 }}>
    <StatCardSkeleton />
    <StatCard title="Signals this week" value="1,284" icon={Inbox} ink={tintedInk("primary")} />
  </div>
);
