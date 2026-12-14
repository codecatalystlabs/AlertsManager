import { Button, ExportMenu, ExcelIcon, CsvIcon, PageHeader } from "moh-alerts-ui";
import { Building2, Download, FlaskConical, Plus, RefreshCw } from "lucide-react";

// The Signal Register: heading only, Refresh + one Export menu on the right.
export const WithActions = () => (
  <PageHeader
    title="Signal Register"
    actions={
      <>
        <Button variant="outline" size="sm" className="h-8 gap-1.5">
          <RefreshCw />
          Refresh
        </Button>
        <ExportMenu
          items={[
            { key: "csv", label: "CSV", icon: <CsvIcon className="h-4 w-4" />, onSelect: () => {} },
            { key: "excel", label: "Excel", icon: <ExcelIcon className="h-4 w-4" />, onSelect: () => {} },
          ]}
        />
      </>
    }
  />
);

export const IconAndDescription = () => (
  <PageHeader
    title="Lab Requests"
    icon={FlaskConical}
    description="Test requests sent to the laboratory system, and the results it sends back. Raise a request from a signal's menu in the Signal Register."
    actions={
      <Button variant="outline" size="sm" className="h-8 gap-1.5">
        <RefreshCw />
        Refresh
      </Button>
    }
  />
);

export const PrimaryAction = () => (
  <PageHeader
    title="Health Facilities"
    icon={Building2}
    description="The national Master Facility List — the reference list behind every facility picker."
    actions={
      <Button size="sm" className="h-8 gap-1.5">
        <Plus />
        Add facility
      </Button>
    }
  />
);

export const DescriptionWithSyncTime = () => (
  <PageHeader
    title="6767 Signals"
    description={
      <>
        SMS signals sent to 6767, pulled from eIDSR. Each new one is logged into Raw Information as it arrives.
        <span className="ml-1 whitespace-nowrap">· Last synced 4 minutes ago</span>
      </>
    }
    actions={
      <>
        <Button variant="outline" size="sm" className="h-8 gap-1.5">
          <RefreshCw />
          Sync from eIDSR
        </Button>
      </>
    }
  />
);

export const TitleOnly = () => (
  <PageHeader
    title="Users & Access"
    description="Accounts, the roles that decide what each can do and see, and a record of every change."
  />
);

// h2: a section heading inside a page that already has its h1 (Reports → Overview).
export const SectionHeading = () => (
  <PageHeader
    as="h2"
    title="Overview"
    description="Rwenzori region · 1–30 Nov 2026"
    actions={
      <>
        <Button variant="outline" size="sm" className="h-8 gap-1.5">
          <RefreshCw />
          Refresh
        </Button>
        <Button variant="outline" size="sm" className="h-8 gap-1.5">
          <Download />
          Download report
        </Button>
      </>
    }
  />
);
