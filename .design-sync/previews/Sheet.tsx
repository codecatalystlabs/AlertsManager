import {
  Button,
  Checkbox,
  Field,
  Input,
  Label,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "moh-alerts-ui";
import {
  Ban,
  BarChart3,
  FileWarning,
  Inbox,
  LayoutDashboard,
  Map as MapIcon,
  MessageSquare,
  Plane,
  Smartphone,
} from "lucide-react";

const noAutoFocus = (e: Event) => e.preventDefault();

const SOURCES = [
  { id: "src-6767", label: "6767 SMS hotline", checked: true },
  { id: "src-eidsr", label: "eIDSR", checked: true },
  { id: "src-echis", label: "eCHIS", checked: false },
  { id: "src-poe", label: "Point of Entry (PoE)", checked: false },
];

export const FilterSignals = () => (
  <Sheet open modal={false}>
    <SheetContent className="flex flex-col gap-0" onOpenAutoFocus={noAutoFocus}>
      <SheetHeader>
        <SheetTitle>Filter signals</SheetTitle>
        <SheetDescription>
          Filters apply to the whole register, not just the page you are on.
        </SheetDescription>
      </SheetHeader>
      <div className="flex-1 space-y-4 py-6">
        <Field label="Region">
          <Input defaultValue="Rwenzori" />
        </Field>
        <Field label="District" hint="Where the event is happening, not where it was reported.">
          <Input defaultValue="Kasese" />
        </Field>
        <Field label="Suspected disease" optional>
          <Input placeholder="e.g. cholera, measles, mpox" />
        </Field>
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">Came in via</legend>
          {SOURCES.map((s) => (
            <div key={s.id} className="flex items-center gap-2">
              <Checkbox id={s.id} defaultChecked={s.checked} />
              <Label htmlFor={s.id} className="font-normal">
                {s.label}
              </Label>
            </div>
          ))}
        </fieldset>
      </div>
      <SheetFooter className="gap-2 sm:gap-0">
        <Button variant="outline">Reset</Button>
        <Button>Apply filters</Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>
);

const NAV = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Raw Information", icon: Inbox, active: true, count: "87" },
  { label: "Alerts", icon: FileWarning },
  { label: "Discarded Events", icon: Ban },
  { label: "6767 Events", icon: MessageSquare },
  { label: "eCHIS", icon: Smartphone },
  { label: "Point of Entry", icon: Plane },
  { label: "Signals Map", icon: MapIcon },
  { label: "Reports", icon: BarChart3 },
];

export const MobileNavigation = () => (
  <Sheet open modal={false}>
    <SheetContent side="left" className="w-72 p-4" onOpenAutoFocus={noAutoFocus}>
      <SheetHeader className="px-2 pb-4">
        <SheetTitle>Alerts Manager</SheetTitle>
        <SheetDescription>Event-Based Surveillance · Kasese District</SheetDescription>
      </SheetHeader>
      <nav className="space-y-1">
        {NAV.map(({ label, icon: Icon, active, count }) => (
          <div
            key={label}
            className={
              "flex items-center gap-3 rounded-md px-2 py-2 text-sm " +
              (active ? "bg-primary text-primary-foreground font-medium" : "text-foreground")
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1">{label}</span>
            {count && <span className="text-xs tabular-nums">{count}</span>}
          </div>
        ))}
      </nav>
    </SheetContent>
  </Sheet>
);

export const BulkActionsBottom = () => (
  <Sheet open modal={false}>
    <SheetContent side="bottom" onOpenAutoFocus={noAutoFocus}>
      <div className="flex flex-wrap items-center justify-between gap-4 pr-8">
        <SheetHeader>
          <SheetTitle>3 signals selected</SheetTitle>
          <SheetDescription>ALT-20431, ALT-20433 and ALT-20440 · all triaged, all in Kasese</SheetDescription>
        </SheetHeader>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm">
            Export to Excel
          </Button>
          <Button variant="ghost-destructive" size="sm">
            Discard
          </Button>
          <Button size="sm">Forward to district</Button>
        </div>
      </div>
    </SheetContent>
  </Sheet>
);
