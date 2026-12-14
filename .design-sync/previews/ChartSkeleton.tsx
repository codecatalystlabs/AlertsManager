import { ChartSkeleton } from "moh-alerts-ui";

export const Default = () => <ChartSkeleton height={220} />;

export const WithLegend = () => <ChartSkeleton height={260} bars={10} withLegend />;

export const OverviewGrid = () => (
  <div className="grid grid-cols-2 gap-3">
    <div className="col-span-2">
      <ChartSkeleton height={180} bars={12} withLegend />
    </div>
    <ChartSkeleton height={140} />
    <ChartSkeleton height={140} />
  </div>
);
