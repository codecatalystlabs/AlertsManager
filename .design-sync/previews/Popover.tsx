import { Button, Checkbox, Input, Label, Popover, PopoverContent, PopoverTrigger } from "moh-alerts-ui";
import { Bell, CalendarDays, ListFilter, Lock, Siren, Volume2, X } from "lucide-react";

const noAutoFocus = (e: Event) => e.preventDefault();

const NOTIFICATIONS = [
  { id: "ALT-20431", title: "Suspected cholera", district: "Kasese", ago: "2m" },
  { id: "ALT-20429", title: "Suspected measles", district: "Arua", ago: "18m" },
  { id: "ALT-20426", title: "Confidential signal", district: "Mbale", ago: "1h", restricted: true },
  { id: "ALT-20420", title: "Animal deaths — suspected anthrax", district: "Kiruhura", ago: "3h" },
];

export const NotificationBell = () => (
  <div className="flex justify-end" style={{ paddingRight: 24, height: 380 }}>
    <Popover open>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="relative h-9 w-9 p-0" aria-label="Notifications, 4 unread">
          <Bell className="h-5 w-5 text-gray-600" />
          <span className="absolute -right-0.5 -top-0.5 flex min-w-[1.05rem] items-center justify-center rounded-full bg-uganda-red px-1 text-[10px] font-bold leading-4 text-white">
            4
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0" onOpenAutoFocus={noAutoFocus}>
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-semibold">New alerts</span>
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-muted-foreground" aria-label="Sound on" />
            <span className="text-xs text-muted-foreground">Clear all</span>
          </div>
        </div>
        <ul className="divide-y">
          {NOTIFICATIONS.map((n) => (
            <li key={n.id} className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-uganda-red/10">
                <Siren className="h-3.5 w-3.5 text-uganda-red" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={"block truncate text-sm font-medium" + (n.restricted ? " text-muted-foreground" : "")}>
                  {n.restricted && <Lock className="mr-1 inline h-3 w-3" aria-hidden />}
                  {n.title}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {n.district} · {n.id}
                </span>
              </span>
              <span className="shrink-0 whitespace-nowrap text-[11px] text-muted-foreground">{n.ago}</span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  </div>
);

const DISTRICTS = [
  { name: "Kasese", count: 412, checked: true },
  { name: "Mbale", count: 268, checked: true },
  { name: "Arua", count: 197, checked: false },
  { name: "Gulu", count: 154, checked: false },
  { name: "Kampala", count: 131, checked: false },
];

export const ColumnFilter = () => (
  <div style={{ height: 360 }}>
    <Popover open>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 gap-1.5">
          <ListFilter />
          District
          <span className="rounded-full bg-primary px-1.5 text-[10px] font-semibold leading-4 text-primary-foreground">2</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-0" onOpenAutoFocus={noAutoFocus}>
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Filter · <span className="text-foreground">District</span>
          </p>
          <Button variant="ghost" size="sm" className="h-6 gap-1 px-1.5 text-xs text-muted-foreground [&_svg]:size-3">
            <X /> Clear
          </Button>
        </div>
        <div className="space-y-3 p-3">
          <Input className="h-8 text-xs" placeholder="Search districts…" />
          <div className="space-y-2">
            {DISTRICTS.map((d) => (
              <div key={d.name} className="flex items-center gap-2">
                <Checkbox id={`d-${d.name}`} defaultChecked={d.checked} />
                <Label htmlFor={`d-${d.name}`} className="flex-1 font-normal">
                  {d.name}
                </Label>
                <span className="text-xs tabular-nums text-muted-foreground">{d.count}</span>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  </div>
);

export const DateRange = () => (
  <div className="flex justify-center" style={{ height: 300 }}>
    <Popover open>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 gap-1.5">
          <CalendarDays />1 Nov – 30 Nov 2026
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 space-y-3" onOpenAutoFocus={noAutoFocus}>
        <div className="space-y-1">
          <p className="text-sm font-semibold">Signal date</p>
          <p className="text-xs text-muted-foreground">Counts every signal logged in this window, by the date it was reported.</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="from" className="text-xs">From</Label>
            <Input id="from" className="h-8 text-xs" defaultValue="2026-11-01" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="to" className="text-xs">To</Label>
            <Input id="to" className="h-8 text-xs" defaultValue="2026-11-30" />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm">This week</Button>
          <Button size="sm">Apply</Button>
        </div>
      </PopoverContent>
    </Popover>
  </div>
);
