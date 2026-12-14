import { useEffect, useRef } from "react";
import { Button, CsvIcon, ExcelIcon, ExportMenu } from "moh-alerts-ui";
import { FileText, Plus, RefreshCw } from "lucide-react";

const noop = () => {};

/**
 * ExportMenu keeps its open state internal (no `open` prop), so the open
 * stories press its trigger once on mount with a synthetic primary-button
 * pointerdown — the event Radix's DropdownMenuTrigger opens on.
 */
function usePressTrigger() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const btn = ref.current?.querySelector<HTMLButtonElement>("button[aria-haspopup]");
    btn?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, pointerType: "mouse" }));
  }, []);
  return ref;
}

const REGISTER_ITEMS = [
  { key: "csv", label: "CSV", icon: <CsvIcon className="h-4 w-4" />, onSelect: noop },
  { key: "excel", label: "Excel", icon: <ExcelIcon className="h-4 w-4" />, onSelect: noop },
  {
    key: "processed",
    label: "All processed signals (Excel)",
    description:
      "Every signal triaged, verified and risk-assessed — the full case record with each stage's columns, whether or not feedback has been given.",
    icon: <ExcelIcon className="h-4 w-4" />,
    onSelect: noop,
  },
];

export const SignalRegister = () => {
  const ref = usePressTrigger();
  return (
    <div ref={ref} className="flex items-start justify-end gap-2" style={{ height: 260, paddingRight: 140 }}>
      <Button variant="outline" size="sm" className="h-8 gap-1.5">
        <RefreshCw />
        Refresh
      </Button>
      <ExportMenu items={REGISTER_ITEMS} />
    </div>
  );
};

export const DashboardDownload = () => {
  const ref = usePressTrigger();
  return (
    <div ref={ref} className="flex items-start justify-end gap-2" style={{ height: 170, paddingRight: 140 }}>
      <ExportMenu
        label="Download"
        items={[
          { key: "pdf", label: "PDF report", icon: <FileText className="h-4 w-4 text-primary" />, onSelect: noop },
          { key: "excel", label: "Signals (Excel)", icon: <ExcelIcon className="h-4 w-4" />, onSelect: noop },
        ]}
      />
    </div>
  );
};

export const TriggerStates = () => (
  <div className="flex flex-wrap items-center gap-3">
    <ExportMenu items={REGISTER_ITEMS} />
    <ExportMenu items={REGISTER_ITEMS} busyKey="excel" />
    <ExportMenu items={REGISTER_ITEMS} disabled />
    <ExportMenu items={REGISTER_ITEMS} label="Export signals" />
  </div>
);

export const InPageHeader = () => (
  <div className="flex items-center justify-between gap-4 border-b pb-3">
    <div className="min-w-0">
      <p className="text-base font-semibold">Alerts</p>
      <p className="truncate text-xs text-muted-foreground">Confirmed, risk-assessed signals with feedback given</p>
    </div>
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" className="h-8 gap-1.5">
        <RefreshCw />
        Refresh
      </Button>
      <ExportMenu items={REGISTER_ITEMS.slice(0, 2)} />
      <Button size="sm" className="h-8 gap-1.5">
        <Plus />
        Create Alert
      </Button>
    </div>
  </div>
);
