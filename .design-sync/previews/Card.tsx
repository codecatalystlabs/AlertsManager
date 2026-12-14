import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  CsvIcon,
  ExcelIcon,
  VerificationBadge,
} from "moh-alerts-ui";
import { ArrowRight, MapPin, Phone, ShieldAlert } from "lucide-react";

export const SignalSummary = () => (
  <Card className="max-w-xl">
    <CardHeader>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <CardTitle>Suspected cholera · Bwera, Kasese</CardTitle>
          <CardDescription>Signal ALT20438 · reported via 6767 hotline on 28 Nov 2026, 09:42</CardDescription>
        </div>
        <VerificationBadge verified={false} />
      </div>
    </CardHeader>
    <CardContent className="space-y-2 text-sm">
      <p>
        Three adults with acute watery diarrhoea and vomiting after a funeral gathering near the Bwera border
        market. One death reported by the village health team.
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" /> Bwera sub-county
        </span>
        <span className="inline-flex items-center gap-1">
          <Phone className="h-3.5 w-3.5" /> VHT reporter
        </span>
        <Badge variant="outline" className="border-uganda-blue text-uganda-blue">
          6767 Hotline
        </Badge>
      </div>
    </CardContent>
    <CardFooter className="justify-end gap-2 border-t pt-2.5">
      <Button variant="outline" size="sm">
        Discard
      </Button>
      <Button size="sm">
        Desk verify
        <ArrowRight />
      </Button>
    </CardFooter>
  </Card>
);

export const ChartPanelHeader = () => (
  <Card>
    <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
      <div className="space-y-0.5">
        <CardTitle>Signals over time</CardTitle>
        <CardDescription>Weekly signals, verified signals and discards · Western region</CardDescription>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-muted-foreground">
          <CsvIcon className="h-3 w-3" />
          <span className="text-xs">CSV</span>
        </Button>
        <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-muted-foreground">
          <ExcelIcon className="h-3 w-3" />
          <span className="text-xs">Excel</span>
        </Button>
      </div>
    </CardHeader>
    <CardContent>
      <div
        className="flex items-center justify-center rounded-md border border-dashed bg-muted/20 text-sm text-muted-foreground"
        style={{ height: 140 }}
      >
        No timeseries data for this selection.
      </div>
    </CardContent>
  </Card>
);

export const RiskAssessmentPanel = () => (
  <Card className="max-w-xl border-destructive/30">
    <CardHeader>
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 text-destructive" />
        <CardTitle>Risk assessment: Very High</CardTitle>
      </div>
      <CardDescription>Confirmed anthrax event · Kiruhura district · assessed by REOC Mbarara</CardDescription>
    </CardHeader>
    <CardContent>
      <dl className="grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Likelihood</dt>
          <dd className="font-medium">Almost certain</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Impact</dt>
          <dd className="font-medium">Major</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Action taken</dt>
          <dd className="font-medium">Ring vaccination</dd>
        </div>
      </dl>
    </CardContent>
  </Card>
);

export const ContentOnly = () => (
  <Card className="max-w-xl">
    <CardContent className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2.5 text-sm">
      <span className="text-muted-foreground">Scope</span>
      <span className="font-medium">Mbale district</span>
      <span className="text-muted-foreground">Period</span>
      <span className="font-medium">This month</span>
      <span className="text-muted-foreground">Came in via</span>
      <span className="font-medium">All channels</span>
    </CardContent>
  </Card>
);
