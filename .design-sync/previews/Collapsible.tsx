import { Button, Collapsible, CollapsibleContent, CollapsibleTrigger } from "moh-alerts-ui";
import { ChevronDown } from "lucide-react";

const HISTORY = [
  { when: "29 Nov, 15:10", what: "Desk verified — sent for field verification", who: "Grace Atuhaire" },
  { when: "29 Nov, 14:52", what: "Triaged — Annex I: cluster of acute watery diarrhoea", who: "Peter Okello" },
  { when: "29 Nov, 14:35", what: "Logged from 6767 sync", who: "System" },
];

function History({ open }: { open: boolean }) {
  return (
    <Collapsible open={open} className="rounded-lg border border-border" style={{ width: 380 }}>
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <p className="text-sm font-semibold">Signal history</p>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="group h-7 gap-1 px-2 text-xs">
            {open ? "Hide" : `Show ${HISTORY.length} events`}
            <ChevronDown className="h-3.5 w-3.5 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
          </Button>
        </CollapsibleTrigger>
      </div>
      <div className="border-t border-border px-3 py-2 text-xs">
        <span className="font-medium">{HISTORY[0].what}</span>
        <span className="text-muted-foreground"> · {HISTORY[0].when}</span>
      </div>
      <CollapsibleContent>
        <ul className="divide-y border-t border-border text-xs">
          {HISTORY.slice(1).map((h) => (
            <li key={h.when} className="px-3 py-2">
              <span className="font-medium">{h.what}</span>
              <span className="block text-muted-foreground">
                {h.when} · {h.who}
              </span>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

export const Open = () => <History open />;

export const Closed = () => <History open={false} />;
