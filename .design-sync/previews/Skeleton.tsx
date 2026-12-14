import { Card, CardContent, CardHeader, Skeleton } from "moh-alerts-ui";

export const Shapes = () => (
  <div className="flex items-center gap-4">
    <Skeleton className="h-10 w-10 rounded-full" />
    <div className="flex-1 space-y-2">
      <Skeleton className="h-4 w-52" />
      <Skeleton className="h-3 w-32" />
    </div>
    <Skeleton className="h-8 w-20" />
  </div>
);

export const SignalDetailLoading = () => (
  <Card className="shadow-sm">
    <CardHeader>
      <Skeleton className="h-4 w-56" />
      <Skeleton className="h-3 w-40" />
    </CardHeader>
    <CardContent className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-1">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="h-16 w-full" />
    </CardContent>
  </Card>
);

export const TrendPanel = () => (
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-5 w-12" />
    </div>
    <Skeleton className="w-full" style={{ height: 150 }} />
  </div>
);
