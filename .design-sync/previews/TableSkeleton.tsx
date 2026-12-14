import { Card, CardContent, CardDescription, CardHeader, CardTitle, TableSkeleton } from "moh-alerts-ui";

export const Default = () => <TableSkeleton rows={6} columns={6} />;

export const ReportsMatrixLoading = () => (
  <Card className="shadow-sm">
    <CardHeader>
      <CardTitle className="text-sm">Signals by district and week</CardTitle>
      <CardDescription>Kasese, Mbale, Arua, Gulu, Kampala, Wakiso and 6 more</CardDescription>
    </CardHeader>
    <CardContent className="pt-0">
      <TableSkeleton rows={5} columns={8} />
    </CardContent>
  </Card>
);

export const Compact = () => <TableSkeleton rows={3} columns={4} />;
