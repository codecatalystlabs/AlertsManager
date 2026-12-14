import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "moh-alerts-ui";

const SIGNALS = [
  { code: "ALT20431", what: "Suspected cholera", where: "Kasese" },
  { code: "ALT20428", what: "Measles cluster", where: "Arua" },
  { code: "ALT20425", what: "Cattle deaths (anthrax?)", where: "Mbale" },
  { code: "ALT20419", what: "Fever with bleeding", where: "Kampala" },
];

// Register list beside the selected signal's details, with a grip handle.
export const ListAndDetails = () => (
  <div className="overflow-hidden rounded-lg border border-border" style={{ height: 240 }}>
    <ResizablePanelGroup direction="horizontal">
      <ResizablePanel defaultSize={42} minSize={25}>
        <ul className="divide-y text-sm">
          {SIGNALS.map((s, i) => (
            <li key={s.code} className={i === 0 ? "bg-muted px-3 py-2" : "px-3 py-2"}>
              <span className="block font-medium">{s.what}</span>
              <span className="block text-xs text-muted-foreground">
                {s.code} · {s.where}
              </span>
            </li>
          ))}
        </ul>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize={58}>
        <div className="space-y-2 p-4 text-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">ALT20431 · Untriaged</p>
          <p className="text-base font-semibold">Suspected cholera — 3 cases</p>
          <p className="text-muted-foreground">
            Three adults with acute watery diarrhoea in Bwera sub-county, Kasese. One death reported by the VHT via 6767.
          </p>
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  </div>
);

// Vertical split: summary above, a log below; plain hairline handle.
export const Vertical = () => (
  <div className="overflow-hidden rounded-lg border border-border" style={{ height: 240 }}>
    <ResizablePanelGroup direction="vertical">
      <ResizablePanel defaultSize={45}>
        <div className="flex h-full items-center justify-between px-8 py-3 text-center">
          <div>
            <p className="text-lg font-semibold tabular-nums">87</p>
            <p className="text-xs text-muted-foreground">Awaiting triage</p>
          </div>
          <div>
            <p className="text-lg font-semibold tabular-nums">23</p>
            <p className="text-xs text-muted-foreground">Overdue &gt; 24h</p>
          </div>
          <div>
            <p className="text-lg font-semibold tabular-nums">14</p>
            <p className="text-xs text-muted-foreground">High risk</p>
          </div>
        </div>
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel defaultSize={55}>
        <div className="space-y-1 p-3 text-xs text-muted-foreground">
          <p>
            <span className="font-medium text-foreground">14:35</span> ALT20431 logged from 6767 sync
          </p>
          <p>
            <span className="font-medium text-foreground">14:52</span> ALT20431 triaged — Annex I: cluster of diarrhoea
          </p>
          <p>
            <span className="font-medium text-foreground">15:10</span> ALT20431 desk verified, sent for field verification
          </p>
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  </div>
);
