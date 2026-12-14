import { VerificationBadge } from "moh-alerts-ui";

export const States = () => (
  <div className="flex flex-wrap items-center gap-2">
    <VerificationBadge verified />
    <VerificationBadge verified={false} />
  </div>
);

export const InTableRows = () => (
  <div className="w-full max-w-md divide-y rounded-md border text-[13px]">
    {[
      { id: "ALT20431", what: "Suspected measles · Arua", verified: true },
      { id: "ALT20438", what: "Acute watery diarrhoea · Kasese", verified: false },
      { id: "ALT20442", what: "Sudden animal deaths · Mbale", verified: false },
      { id: "ALT20447", what: "Unexplained fever cluster · Gulu", verified: true },
    ].map((row) => (
      <div key={row.id} className="flex items-center justify-between gap-3 px-3 py-1.5">
        <span className="flex min-w-0 items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">{row.id}</span>
          <span className="truncate">{row.what}</span>
        </span>
        <VerificationBadge
          verified={row.verified}
          title={row.verified ? "Desk verified by district surveillance focal person" : "Awaiting desk verification"}
        />
      </div>
    ))}
  </div>
);
