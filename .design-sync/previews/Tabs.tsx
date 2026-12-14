import { Card, CardContent, CardDescription, CardHeader, CardTitle, Tabs, TabsContent, TabsList, TabsTrigger } from "moh-alerts-ui";

export const ReportsTabs = () => (
  <Tabs defaultValue="regional" className="w-full">
    <TabsList>
      <TabsTrigger value="overview">Overview</TabsTrigger>
      <TabsTrigger value="trend">EVD trend</TabsTrigger>
      <TabsTrigger value="district">EVD by district</TabsTrigger>
      <TabsTrigger value="regional">Regional performance</TabsTrigger>
      <TabsTrigger value="district-performance">District performance</TabsTrigger>
      <TabsTrigger value="presentation">Presentation</TabsTrigger>
    </TabsList>
    <TabsContent value="regional">
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-sm">Regional performance — This month</CardTitle>
          <CardDescription>EBS funnel per region: signals, triaged within 24h, verified, risk assessed, alerts.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Rwenzori leads with 412 signals (91% triaged within 24h); West Nile follows with 287.
        </CardContent>
      </Card>
    </TabsContent>
  </Tabs>
);

const LAB_TABS = [
  { key: "successful", label: "Successful requests", count: 1284 },
  { key: "failed", label: "Failed", count: 7 },
  { key: "pending", label: "Pending results", count: 342 },
  { key: "results", label: "Results", count: 942 },
];

export const LabRequestsWithCounts = () => (
  <Tabs defaultValue="failed">
    <TabsList className="h-auto flex-wrap justify-start">
      {LAB_TABS.map((t) => (
        <TabsTrigger key={t.key} value={t.key} className="gap-1.5 text-xs">
          {t.label}
          <span
            className={
              t.key === "failed"
                ? "rounded-full bg-red-100 px-1.5 text-[10px] font-semibold tabular-nums text-red-700"
                : "rounded-full bg-muted px-1.5 text-[10px] font-semibold tabular-nums text-muted-foreground"
            }
          >
            {t.count.toLocaleString()}
          </span>
        </TabsTrigger>
      ))}
    </TabsList>
    <TabsContent value="failed">
      <p className="text-xs text-muted-foreground">
        Requests the laboratory system has not accepted — resend them from here once the endpoint answers.
      </p>
    </TabsContent>
  </Tabs>
);

export const SegmentedFilter = () => (
  <div className="flex items-center gap-3">
    <span className="text-xs font-medium text-muted-foreground">
      Logged into Raw Information?
      <span className="ml-1.5 font-normal tabular-nums">6,767 signals</span>
    </span>
    <Tabs defaultValue="all">
      <TabsList className="grid h-8 grid-cols-3 bg-muted p-0.5">
        {[
          { value: "all", label: "All" },
          { value: "moved", label: "In Raw Information" },
          { value: "not_moved", label: "Not logged" },
        ].map((t) => (
          <TabsTrigger
            key={t.value}
            value={t.value}
            className="h-7 px-3 text-xs font-medium text-muted-foreground transition-colors data-[state=active]:bg-background data-[state=active]:text-uganda-red data-[state=active]:shadow-sm"
          >
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  </div>
);

export const WithDisabledTab = () => (
  <Tabs defaultValue="users">
    <TabsList>
      <TabsTrigger value="users">Users</TabsTrigger>
      <TabsTrigger value="roles">Roles &amp; permissions</TabsTrigger>
      <TabsTrigger value="sso">MoH sign-in</TabsTrigger>
      <TabsTrigger value="districts" disabled>
        Confidential districts
      </TabsTrigger>
      <TabsTrigger value="log">Access log</TabsTrigger>
    </TabsList>
    <TabsContent value="users" className="mt-2.5 text-sm text-muted-foreground">
      342 accounts · 318 active · 9 without a role. Confidential districts needs the national user-admin
      permission.
    </TabsContent>
  </Tabs>
);
