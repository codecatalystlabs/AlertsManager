import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "moh-alerts-ui";
import {
  Columns3,
  Copy,
  Edit,
  Eye,
  FileDown,
  FlaskConical,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  MoreHorizontal,
  Send,
  ShieldAlert,
  ShieldQuestion,
  SlidersHorizontal,
  Trash2,
  Users,
} from "lucide-react";

export const SignalRowActions = () => (
  <div className="flex items-start justify-end" style={{ height: 470, paddingRight: 200 }}>
    <DropdownMenu open modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuItem>
          <Copy />
          Copy signal ID
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <Eye />
          View details
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Edit />
          Edit signal
        </DropdownMenuItem>
        <DropdownMenuItem>
          <ShieldAlert />
          Assess risk
        </DropdownMenuItem>
        <DropdownMenuItem>
          <FlaskConical />
          Request lab test
        </DropdownMenuItem>
        <DropdownMenuItem>
          <ShieldQuestion />
          Re-triage
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive focus:text-destructive">
          <Trash2 />
          Delete signal
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <FileDown />
          Export to PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
);

export const ColumnVisibility = () => (
  <div className="flex items-start justify-end" style={{ height: 330, paddingRight: 200 }}>
    <DropdownMenu open modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 gap-1.5">
          <Columns3 />
          Columns
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Show columns</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem checked>Signal ID</DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem checked>Next step</DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem checked>Suspected disease</DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem checked>District</DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem checked={false}>Reporter phone</DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem checked={false}>Came in via</DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem checked disabled>
          Verification status
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
);

export const ExportScope = () => (
  <div className="flex items-start justify-end" style={{ height: 300, paddingRight: 200 }}>
    <DropdownMenu open modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 gap-1.5">
          <SlidersHorizontal />
          Rows to export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="text-[10px] uppercase tracking-wide text-muted-foreground">
          Rows to export
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value="all">
          <DropdownMenuRadioItem value="all">
            All matching filters
            <span className="ml-auto pl-2 tabular-nums text-muted-foreground">5,867</span>
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="page">
            This page
            <span className="ml-auto pl-2 tabular-nums text-muted-foreground">50</span>
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="selected" disabled>
            Selected rows
            <span className="ml-auto pl-2 tabular-nums text-muted-foreground">0</span>
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          CSV
          <DropdownMenuShortcut>⇧⌘C</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem>
          Excel (.xlsx)
          <DropdownMenuShortcut>⇧⌘E</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
);

export const AccountMenu = () => (
  <div className="flex items-start justify-end" style={{ height: 200, paddingRight: 200 }}>
    <DropdownMenu open modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-full py-0.5 pl-0.5 pr-2 text-left"
          aria-label="Open account menu"
        >
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-uganda-yellow to-uganda-red text-xs font-semibold text-white">
            SN
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-success" />
          </span>
          <span className="max-w-[10rem] truncate text-sm font-semibold leading-tight text-gray-900">Sarah Nakato</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-semibold text-gray-900">Sarah Nakato</p>
          <p className="truncate text-xs font-normal text-muted-foreground">DSFP · Kasese District</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <KeyRound />
          Change password
        </DropdownMenuItem>
        <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive">
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
);

export const SubmenuAndDisabled = () => (
  <div className="flex items-start justify-end" style={{ height: 260, paddingRight: 200 }}>
    <DropdownMenu open modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 gap-1.5">
          More actions
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Send />
              Forward to district
            </DropdownMenuSubTrigger>
          </DropdownMenuSub>
          <DropdownMenuItem>
            <Lock />
            Mark confidential
          </DropdownMenuItem>
          <DropdownMenuItem disabled>
            <Users />
            Who can see it…
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <Link2 />
          Copy link
          <DropdownMenuShortcut>⌘L</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem>
          <FileDown />
          Export to PDF
          <DropdownMenuShortcut>⌘P</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
);
