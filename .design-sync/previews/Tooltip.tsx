import { Badge, Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "moh-alerts-ui";
import { Clock, Download, Info, Lock, RefreshCw } from "lucide-react";

export const IconButtonHint = () => (
  <TooltipProvider>
    <div className="flex items-center justify-center gap-2" style={{ height: 160 }}>
      <Tooltip open>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Sync from eIDSR">
            <RefreshCw />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Pull the latest 6767 events from eIDSR</TooltipContent>
      </Tooltip>
      <Button variant="outline" size="icon" aria-label="Download report">
        <Download />
      </Button>
    </div>
  </TooltipProvider>
);

export const Sides = () => (
  <TooltipProvider>
    <div className="grid grid-cols-2 gap-x-6 gap-y-12 text-sm" style={{ padding: "48px 120px" }}>
      <div className="flex justify-center">
        <Tooltip open>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm">Triage</Button>
          </TooltipTrigger>
          <TooltipContent side="top">Step 2 of 7</TooltipContent>
        </Tooltip>
      </div>
      <div className="flex justify-center">
        <Tooltip open>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm">Verify</Button>
          </TooltipTrigger>
          <TooltipContent side="right">Step 3</TooltipContent>
        </Tooltip>
      </div>
      <div className="flex justify-center">
        <Tooltip open>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm">Assess risk</Button>
          </TooltipTrigger>
          <TooltipContent side="left">Step 4</TooltipContent>
        </Tooltip>
      </div>
      <div className="flex justify-center">
        <Tooltip open>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm">Feedback</Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Step 7 of 7</TooltipContent>
        </Tooltip>
      </div>
    </div>
  </TooltipProvider>
);

export const SlaExplanation = () => (
  <TooltipProvider>
    <div className="flex items-end justify-center" style={{ height: 170, paddingBottom: 24 }}>
      <Tooltip open>
        <TooltipTrigger asChild>
          <Badge variant="destructive" className="gap-1">
            <Clock className="h-3 w-3" />
            Overdue 26h
          </Badge>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs text-xs leading-snug">
          Verification was due 24h after triage (12 Nov, 09:14). The clock stops when a desk or field
          verdict is recorded.
        </TooltipContent>
      </Tooltip>
    </div>
  </TooltipProvider>
);

export const DisabledReason = () => (
  <TooltipProvider>
    <div className="flex items-start justify-center gap-2" style={{ height: 150, paddingTop: 16 }}>
      <Tooltip open>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="inline-flex">
            <Button size="sm" disabled className="gap-1.5">
              <Lock />
              Forward to district
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="flex max-w-xs items-start gap-2 text-xs leading-snug">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          Name the EBS signal at triage first — forwarding needs a signal code.
        </TooltipContent>
      </Tooltip>
    </div>
  </TooltipProvider>
);
