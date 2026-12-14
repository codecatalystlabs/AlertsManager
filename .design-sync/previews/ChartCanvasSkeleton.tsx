import { Card, CardContent, CardDescription, CardHeader, CardTitle, ChartCanvasSkeleton } from "moh-alerts-ui";

export const Default = () => (
  <div style={{ height: 220 }}>
    <ChartCanvasSkeleton />
  </div>
);

export const InTimeseriesCard = () => (
  <Card className="shadow-sm">
    <CardHeader>
      <CardTitle className="text-sm">Signals over time</CardTitle>
      <CardDescription>Daily signals logged, by source — loading the selected period</CardDescription>
    </CardHeader>
    <CardContent className="pt-0">
      <div style={{ height: 260 }}>
        <ChartCanvasSkeleton bars={12} />
      </div>
    </CardContent>
  </Card>
);

export const FewBars = () => (
  <div style={{ height: 160 }}>
    <ChartCanvasSkeleton bars={5} />
  </div>
);
