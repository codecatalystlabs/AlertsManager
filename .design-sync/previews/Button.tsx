import { Button } from "moh-alerts-ui";
import { ArrowRight, Download, Loader2, Plus, RotateCcw, Trash2 } from "lucide-react";

export const Variants = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Button>Save signal</Button>
    <Button variant="secondary">Cancel</Button>
    <Button variant="outline">Export</Button>
    <Button variant="ghost">Clear filters</Button>
    <Button variant="destructive">Discard signal</Button>
    <Button variant="ghost-destructive">Remove</Button>
    <Button variant="link">View history</Button>
  </div>
);

export const Sizes = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Button size="xs">Desk verify</Button>
    <Button size="sm">Forward</Button>
    <Button>Submit alert</Button>
    <Button size="lg">Report a signal</Button>
    <Button size="icon" variant="outline" aria-label="Download report">
      <Download />
    </Button>
  </div>
);

export const WithIcons = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Button>
      <Plus />
      New signal
    </Button>
    <Button variant="outline">
      <Download />
      Export to Excel
    </Button>
    <Button variant="secondary">
      Next step
      <ArrowRight />
    </Button>
    <Button variant="ghost-destructive" size="sm">
      <Trash2 />
      Delete
    </Button>
  </div>
);

export const TableRowActions = () => (
  <div className="flex flex-wrap items-center gap-1">
    <Button size="xs" className="font-semibold">
      Desk verify
    </Button>
    <Button size="xs" variant="outline">
      Field verify
    </Button>
    <Button size="xs" variant="outline">
      <RotateCcw />
      Re-triage
    </Button>
  </div>
);

export const States = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Button disabled>Submit alert</Button>
    <Button variant="outline" disabled>
      Export
    </Button>
    <Button disabled>
      <Loader2 className="animate-spin" />
      Syncing eIDSR…
    </Button>
  </div>
);

export const OnBrandSurface = () => (
  <div className="flex flex-wrap items-center gap-2 rounded-lg bg-primary p-4">
    <Button variant="inverse">Sign in</Button>
    <Button variant="inverse" size="sm">
      Report an alert
    </Button>
  </div>
);
