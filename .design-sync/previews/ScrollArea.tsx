import { ScrollArea, ScrollBar } from "moh-alerts-ui";
import { Siren } from "lucide-react";

const NOTIFICATIONS = [
  { name: "Suspected cholera — 3 cases", where: "Kasese", code: "ALT20431", ago: "2m" },
  { name: "Measles cluster in school", where: "Arua", code: "ALT20428", ago: "18m" },
  { name: "Sudden deaths of cattle (anthrax?)", where: "Mbale", code: "ALT20425", ago: "41m" },
  { name: "Fever with bleeding, traveller", where: "Kampala", code: "ALT20419", ago: "1h" },
  { name: "Mpox-like rash, two children", where: "Wakiso", code: "ALT20414", ago: "2h" },
  { name: "Acute flaccid paralysis", where: "Gulu", code: "ALT20410", ago: "3h" },
  { name: "Unexplained cluster of deaths", where: "Kasese", code: "ALT20402", ago: "5h" },
  { name: "Dog bites — 4 people", where: "Mbale", code: "ALT20397", ago: "6h" },
];

// The notification bell's list: fixed height, the rest scrolls.
export const NotificationList = () => (
  <div className="overflow-hidden rounded-lg border border-border bg-popover shadow-md" style={{ width: 320 }}>
    <div className="border-b border-border px-3 py-2 text-sm font-semibold">New alerts</div>
    <ScrollArea type="always" className="h-64">
      <ul className="divide-y">
        {NOTIFICATIONS.map((n) => (
          <li key={n.code} className="flex w-full items-start gap-2.5 py-2.5 pl-3 pr-5 text-left">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-uganda-red/10">
              <Siren className="h-3.5 w-3.5 text-uganda-red" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{n.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {n.where} · {n.code}
              </span>
            </span>
            <span className="shrink-0 whitespace-nowrap text-[11px] text-muted-foreground">{n.ago}</span>
          </li>
        ))}
      </ul>
    </ScrollArea>
  </div>
);

const DISTRICTS = ["Kasese", "Mbale", "Arua", "Gulu", "Kampala", "Wakiso", "Kabarole", "Bududa", "Koboko", "Nebbi"];

// Horizontal: add a ScrollBar with orientation="horizontal" inside.
export const HorizontalChips = () => (
  <ScrollArea type="always" className="whitespace-nowrap rounded-lg border border-border" style={{ width: 360 }}>
    <div className="flex w-max gap-2 px-3 pb-4 pt-3">
      {DISTRICTS.map((d) => (
        <span key={d} className="rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-medium">
          {d}
        </span>
      ))}
    </div>
    <ScrollBar orientation="horizontal" />
  </ScrollArea>
);
