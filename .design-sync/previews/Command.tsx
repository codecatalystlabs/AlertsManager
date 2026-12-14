import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "moh-alerts-ui";
import {
  BarChart3,
  FileDown,
  FlaskConical,
  Inbox,
  Map as MapIcon,
  MapPin,
  Plus,
  RefreshCw,
  Send,
} from "lucide-react";

const frame = "rounded-lg border shadow-md";

export const AreaSearch = () => (
  <Command className={frame} style={{ maxWidth: 440 }}>
    <CommandInput placeholder="Find a region, district or subcounty…" />
    <CommandList>
      <CommandEmpty>No matching area.</CommandEmpty>
      <CommandGroup heading="Regions">
        <CommandItem>
          <MapIcon />
          Rwenzori
          <span className="ml-auto text-xs text-muted-foreground">8 districts</span>
        </CommandItem>
        <CommandItem>
          <MapIcon />
          West Nile
          <span className="ml-auto text-xs text-muted-foreground">11 districts</span>
        </CommandItem>
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="Districts">
        <CommandItem>
          <MapPin />
          Kasese
          <span className="ml-auto text-xs tabular-nums text-muted-foreground">412 signals</span>
        </CommandItem>
        <CommandItem>
          <MapPin />
          Mbale
          <span className="ml-auto text-xs tabular-nums text-muted-foreground">268 signals</span>
        </CommandItem>
        <CommandItem>
          <MapPin />
          Arua
          <span className="ml-auto text-xs tabular-nums text-muted-foreground">197 signals</span>
        </CommandItem>
        <CommandItem disabled>
          <MapPin />
          Gulu
          <span className="ml-auto text-xs text-muted-foreground">confidential</span>
        </CommandItem>
      </CommandGroup>
    </CommandList>
  </Command>
);

export const QuickActions = () => (
  <Command className={frame} style={{ maxWidth: 440 }}>
    <CommandInput placeholder="Type a command or search…" />
    <CommandList style={{ maxHeight: 400 }}>
      <CommandGroup heading="Signals">
        <CommandItem>
          <Plus />
          Log a new signal
          <CommandShortcut>⌘N</CommandShortcut>
        </CommandItem>
        <CommandItem>
          <Send />
          Forward to district
          <CommandShortcut>⌘F</CommandShortcut>
        </CommandItem>
        <CommandItem>
          <FlaskConical />
          Request lab test
        </CommandItem>
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="Go to">
        <CommandItem>
          <Inbox />
          Raw Information
          <CommandShortcut>G R</CommandShortcut>
        </CommandItem>
        <CommandItem>
          <BarChart3 />
          Regional performance report
          <CommandShortcut>G P</CommandShortcut>
        </CommandItem>
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="Data">
        <CommandItem>
          <RefreshCw />
          Sync 6767 events from eIDSR
        </CommandItem>
        <CommandItem>
          <FileDown />
          Export processed signals (Excel)
        </CommandItem>
      </CommandGroup>
    </CommandList>
  </Command>
);

export const NoResults = () => (
  <Command className={frame} style={{ maxWidth: 440 }}>
    <CommandInput value="Kotido West" placeholder="Find a region, district or subcounty…" />
    <CommandList>
      <CommandEmpty>No matching area. Try the district name without “West”.</CommandEmpty>
      <CommandGroup heading="Districts">
        <CommandItem>Kasese</CommandItem>
        <CommandItem>Mbale</CommandItem>
        <CommandItem>Arua</CommandItem>
      </CommandGroup>
    </CommandList>
  </Command>
);
