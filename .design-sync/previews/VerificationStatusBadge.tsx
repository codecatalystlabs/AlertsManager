import { VerificationStatusBadge } from "moh-alerts-ui";

export const StatusSweep = () => (
  <div className="flex flex-wrap items-center gap-2">
    <VerificationStatusBadge status="Pending Verification" />
    <VerificationStatusBadge status="Verified" />
    <VerificationStatusBadge status="Not a signal" />
    <VerificationStatusBadge status="Referred to health facility" />
  </div>
);

export const EchisFeedColumn = () => (
  <div className="w-full max-w-md divide-y rounded-md border text-[13px]">
    {[
      { chv: "Nakato Sarah · Wakiso", signal: "Fever with rash", status: "Pending Verification" },
      { chv: "Okello James · Gulu", signal: "Bloody diarrhoea", status: "Verified" },
      { chv: "Atim Grace · Arua", signal: "Dog bite", status: "Discarded at triage" },
      { chv: "Mugisha Peter · Kasese", signal: "Sudden death", status: "" },
    ].map((row) => (
      <div key={row.chv} className="flex items-center justify-between gap-3 px-3 py-1.5">
        <span className="min-w-0">
          <span className="block truncate font-medium">{row.signal}</span>
          <span className="block truncate text-xs text-muted-foreground">{row.chv}</span>
        </span>
        <VerificationStatusBadge status={row.status} />
      </div>
    ))}
  </div>
);
