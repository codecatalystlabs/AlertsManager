import { useEffect, useRef } from "react";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "moh-alerts-ui";
import { Copy, Eye, FileDown, FlaskConical, Send, Trash2 } from "lucide-react";

/**
 * ContextMenu has no `open` prop, so each story right-clicks its own trigger
 * once on mount (a synthetic `contextmenu` event at a fixed point inside it).
 */
function useOpenAt(x: number, y: number) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: r.left + x, clientY: r.top + y })
    );
  }, [x, y]);
  return ref;
}

const RowCell = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <span className={"truncate px-3 py-2 " + className}>{children}</span>
);

export const SignalRow = () => {
  const ref = useOpenAt(220, 34);
  return (
    <div style={{ height: 420 }}>
      <ContextMenu modal={false}>
        <ContextMenuTrigger ref={ref} className="flex rounded-md border bg-background text-sm">
          <RowCell className="font-mono font-medium text-primary">ALT-20431</RowCell>
          <RowCell className="flex-1">Suspected cholera — 3 cases, 1 death</RowCell>
          <RowCell>Kasese</RowCell>
          <RowCell className="text-muted-foreground">6767</RowCell>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-56">
          <ContextMenuItem>
            <Eye className="mr-2 h-4 w-4" />
            View details
          </ContextMenuItem>
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <Send className="mr-2 h-4 w-4" />
              Forward to district
            </ContextMenuSubTrigger>
          </ContextMenuSub>
          <ContextMenuItem>
            <FlaskConical className="mr-2 h-4 w-4" />
            Request lab test
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem>
            <Copy className="mr-2 h-4 w-4" />
            Copy signal ID
            <ContextMenuShortcut>⌘C</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem>
            <FileDown className="mr-2 h-4 w-4" />
            Export to PDF
            <ContextMenuShortcut>⌘P</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem className="text-destructive focus:text-destructive">
            <Trash2 className="mr-2 h-4 w-4" />
            Delete signal
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </div>
  );
};

export const MapLayers = () => {
  const ref = useOpenAt(420, 40);
  return (
    <div style={{ height: 440 }}>
      <ContextMenu modal={false}>
        <ContextMenuTrigger
          ref={ref}
          className="flex h-48 items-end rounded-md border border-dashed bg-muted/40 p-3 text-xs text-muted-foreground"
        >
          Signals Map · Rwenzori region · right-click for layers
        </ContextMenuTrigger>
        <ContextMenuContent className="w-60">
          <ContextMenuLabel>Layers</ContextMenuLabel>
          <ContextMenuCheckboxItem checked>District boundaries</ContextMenuCheckboxItem>
          <ContextMenuCheckboxItem checked>Signal hotspots</ContextMenuCheckboxItem>
          <ContextMenuCheckboxItem checked={false}>Health facilities</ContextMenuCheckboxItem>
          <ContextMenuCheckboxItem checked={false} disabled>
            Points of Entry
          </ContextMenuCheckboxItem>
          <ContextMenuSeparator />
          <ContextMenuLabel>Colour districts by</ContextMenuLabel>
          <ContextMenuRadioGroup value="count">
            <ContextMenuRadioItem value="count">Signal count</ContextMenuRadioItem>
            <ContextMenuRadioItem value="risk">Highest risk level</ContextMenuRadioItem>
            <ContextMenuRadioItem value="sla">Overdue verifications</ContextMenuRadioItem>
          </ContextMenuRadioGroup>
        </ContextMenuContent>
      </ContextMenu>
    </div>
  );
};

export const TriggerArea = () => (
  <ContextMenu modal={false}>
    <ContextMenuTrigger className="flex h-40 flex-col items-center justify-center gap-1 rounded-md border border-dashed text-sm">
      <span className="font-medium">Kasese district</span>
      <span className="text-xs text-muted-foreground">Right-click (or long-press) for actions</span>
    </ContextMenuTrigger>
    <ContextMenuContent className="w-52">
      <ContextMenuItem>Open district report</ContextMenuItem>
      <ContextMenuItem>Filter register to Kasese</ContextMenuItem>
    </ContextMenuContent>
  </ContextMenu>
);
