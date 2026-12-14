import { Badge, DataTable, TextSummaryCell, VerificationBadge, WhenCell } from "moh-alerts-ui";

type Signal = {
  id: string;
  reportedAt: string;
  code: string;
  signal: string;
  district: string;
  source: string;
  priority: "High" | "Medium" | "Low";
  cases: number;
  verified: boolean;
};

const SIGNALS: Signal[] = [
  { id: "ALT20451", reportedAt: "2026-11-29T14:57:00", code: "A3", signal: "Vesicular rash with fever in an adult male, recent travel from Kinshasa", district: "Wakiso", source: "eIDSR", priority: "High", cases: 1, verified: false },
  { id: "ALT20449", reportedAt: "2026-11-29T11:08:00", code: "C1", signal: "Two children with fever and generalised rash, unvaccinated", district: "Arua", source: "eCHIS", priority: "Medium", cases: 2, verified: true },
  { id: "ALT20447", reportedAt: "2026-11-28T16:03:00", code: "B2", signal: "Sudden death of four cattle after grazing near the river", district: "Mbale", source: "Community", priority: "High", cases: 4, verified: false },
  { id: "ALT20444", reportedAt: "2026-11-28T09:42:00", code: "A1", signal: "Cluster of acute watery diarrhoea and vomiting after a funeral", district: "Kasese", source: "6767 Hotline", priority: "High", cases: 3, verified: true },
  { id: "ALT20440", reportedAt: "2026-11-27T19:21:00", code: "A5", signal: "Traveller with fever and bleeding gums at Mpondwe crossing", district: "Kasese", source: "Point of Entry", priority: "High", cases: 1, verified: true },
  { id: "ALT20436", reportedAt: "2026-11-27T08:15:00", code: "C4", signal: "Dog bites reported in three villages within one week", district: "Gulu", source: "6767 Hotline", priority: "Medium", cases: 5, verified: false },
  { id: "ALT20431", reportedAt: "2026-11-26T13:30:00", code: "D2", signal: "Unusual number of dead birds at a poultry farm", district: "Wakiso", source: "Community", priority: "Medium", cases: 0, verified: false },
  { id: "ALT20427", reportedAt: "2026-11-26T10:02:00", code: "C1", signal: "Fever with rash in a primary school, 6 pupils absent", district: "Kampala", source: "eCHIS", priority: "Low", cases: 6, verified: true },
  { id: "ALT20422", reportedAt: "2026-11-25T17:44:00", code: "A2", signal: "Severe jaundice in two adults from the same household", district: "Gulu", source: "eIDSR", priority: "Low", cases: 2, verified: false },
  { id: "ALT20418", reportedAt: "2026-11-25T07:59:00", code: "B1", signal: "Livestock abortions in a herd of 40 goats", district: "Mbale", source: "Community", priority: "Low", cases: 7, verified: true },
];

const PRIORITY_CLASS: Record<Signal["priority"], string> = {
  High: "border-destructive/30 bg-destructive/10 text-destructive",
  Medium: "border-warning/40 bg-warning/15 text-foreground",
  Low: "border-border bg-muted text-muted-foreground",
};

const columns = [
  {
    accessorKey: "id",
    header: "ID",
    meta: { cardTitle: true, label: "ID" },
    cell: ({ getValue }: any) => <span className="font-mono text-xs">{getValue()}</span>,
  },
  {
    accessorKey: "reportedAt",
    header: "Reported",
    meta: { label: "Reported" },
    cell: ({ getValue }: any) => <WhenCell value={getValue()} />,
  },
  {
    accessorKey: "signal",
    header: "Signal",
    meta: { label: "Signal", maxWidth: 240 },
    cell: ({ row }: any) => (
      <TextSummaryCell text={row.original.signal} badge={row.original.code} badgeTitle="EBS signal code" maxWidthClass="max-w-xs" />
    ),
  },
  { accessorKey: "district", header: "District", meta: { label: "District" } },
  {
    accessorKey: "source",
    header: "Source",
    meta: { label: "Source" },
    cell: ({ getValue }: any) => (
      <Badge variant="outline" className="text-xs">
        {getValue()}
      </Badge>
    ),
  },
  {
    accessorKey: "priority",
    header: "Priority",
    meta: { label: "Priority" },
    cell: ({ getValue }: any) => {
      const v = getValue() as Signal["priority"];
      return (
        <Badge variant="outline" className={`h-5 px-1.5 text-[11px] font-medium ${PRIORITY_CLASS[v]}`}>
          {v}
        </Badge>
      );
    },
  },
  { accessorKey: "cases", header: "Cases", meta: { label: "Cases", numeric: true } },
  {
    accessorKey: "verified",
    header: "Verification",
    meta: { label: "Verification" },
    cell: ({ getValue }: any) => <VerificationBadge verified={getValue()} />,
  },
];

// Hidden by default (the register shows triage priority and case counts on demand via Columns).
const REGISTER_HIDDEN = { columnVisibility: { priority: false, cases: false } };

export const SignalRegister = () => (
  <DataTable
    columns={columns as any}
    data={SIGNALS}
    getRowId={(row: Signal) => row.id}
    searchPlaceholder="Search signals…"
    pageSize={8}
    pageSizeOptions={[8, 25, 50]}
    enableVirtualization={false}
    exportFilename="untriaged_signals"
    initialState={REGISTER_HIDDEN}
  />
);

export const CompactWithSelection = () => (
  <DataTable
    columns={columns as any}
    data={SIGNALS.slice(0, 6)}
    getRowId={(row: Signal) => row.id}
    defaultDensity="compact"
    enableRowSelection
    initialState={{ columnVisibility: { source: false, cases: false } }}
    hideToolbar
    pageSize={10}
    enableVirtualization={false}
  />
);

export const CardsView = () => (
  <DataTable
    columns={columns as any}
    data={SIGNALS.slice(0, 4)}
    getRowId={(row: Signal) => row.id}
    defaultView="cards"
    hideToolbar
    pageSize={10}
    enableVirtualization={false}
  />
);

export const Loading = () => (
  <DataTable
    columns={columns as any}
    data={[]}
    isLoading
    hideToolbar
    pageSize={5}
    enableVirtualization={false}
    initialState={REGISTER_HIDDEN}
  />
);

export const Empty = () => (
  <DataTable
    columns={columns as any}
    data={[]}
    hideToolbar
    enableVirtualization={false}
    emptyMessage="No untriaged signals in Gulu. New 6767 and eCHIS reports land here."
    initialState={REGISTER_HIDDEN}
  />
);

export const ErrorState = () => (
  <DataTable
    columns={columns as any}
    data={[]}
    hideToolbar
    enableVirtualization={false}
    error="Could not reach the eIDSR server. Check the connection and try again."
    onRefresh={() => {}}
    initialState={REGISTER_HIDDEN}
  />
);
