import { Button, FlagStripe } from "moh-alerts-ui";
import { Home, LogIn } from "lucide-react";

export const Default = () => (
  <div style={{ width: 360 }}>
    <FlagStripe />
  </div>
);

// The public report-a-signal page: crimson header, flag band under it.
export const UnderPublicHeader = () => (
  <div className="overflow-hidden rounded-lg border border-border" style={{ width: 580 }}>
    <div className="bg-primary px-4 py-2 text-primary-foreground">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="whitespace-nowrap text-base font-bold leading-tight">Uganda Health Alert System</p>
          <p className="text-xs text-white/90">Ministry of Health Uganda</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="inverse" size="sm" className="h-8">
            <Home className="h-4 w-4" />
            EVD Definition
          </Button>
          <Button variant="inverse" size="sm" className="h-8">
            <LogIn className="h-4 w-4" />
            Login
          </Button>
        </div>
      </div>
    </div>
    <FlagStripe />
    <div className="bg-background px-4 py-3 text-xs text-muted-foreground">
      Report a signal — anything unusual affecting people or animals in your community.
    </div>
  </div>
);

// The profile credential card: a thicker band, black slot darkened to read on slate.
export const CredentialCard = () => (
  <div className="overflow-hidden rounded-2xl bg-slate-950 text-white shadow-lg" style={{ width: 360 }}>
    <FlagStripe className="h-1.5 [&>span:first-child]:bg-slate-900" />
    <div className="p-5">
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
        <span className="whitespace-nowrap text-slate-300">Health alert credential</span>
        <span className="whitespace-nowrap text-uganda-yellow">MOH-UG-0142</span>
      </div>
      <p className="mt-4 text-lg font-semibold leading-tight tracking-tight">Grace Atuhaire</p>
      <p className="mt-0.5 font-mono text-xs text-slate-300">District surveillance focal person · Kasese</p>
    </div>
  </div>
);
