import { Button, CsvIcon, ExcelIcon } from "moh-alerts-ui";

export const Sizes = () => (
  <div className="flex flex-wrap items-end gap-4">
    <CsvIcon className="h-3 w-3" />
    <CsvIcon className="h-4 w-4" />
    <CsvIcon className="h-6 w-6" />
    <CsvIcon className="h-8 w-8" />
    <CsvIcon className="h-12 w-12" />
  </div>
);

export const InExportButtons = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Button variant="outline">
      <CsvIcon />
      Export call logs to CSV
    </Button>
    <Button variant="outline" size="sm">
      <CsvIcon />
      CSV
    </Button>
    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-muted-foreground">
      <CsvIcon className="h-3 w-3" />
      <span className="text-xs">CSV</span>
    </Button>
  </div>
);

export const ExportMenuItems = () => (
  <div className="w-56 rounded-md border bg-popover p-1 text-sm text-popover-foreground shadow-md">
    <div className="flex items-center gap-2 rounded-sm px-2 py-1.5">
      <CsvIcon className="h-4 w-4" />
      Download CSV
    </div>
    <div className="flex items-center gap-2 rounded-sm bg-accent px-2 py-1.5 text-accent-foreground">
      <ExcelIcon className="h-4 w-4" />
      Download Excel (.xlsx)
    </div>
  </div>
);
