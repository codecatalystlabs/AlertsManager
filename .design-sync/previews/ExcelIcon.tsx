import { Button, CsvIcon, ExcelIcon } from "moh-alerts-ui";

export const Sizes = () => (
  <div className="flex flex-wrap items-end gap-4">
    <ExcelIcon className="h-3 w-3" />
    <ExcelIcon className="h-4 w-4" />
    <ExcelIcon className="h-6 w-6" />
    <ExcelIcon className="h-8 w-8" />
    <ExcelIcon className="h-12 w-12" />
  </div>
);

export const InExportButtons = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Button variant="outline">
      <ExcelIcon />
      Export signals to Excel
    </Button>
    <Button variant="outline" size="sm">
      <ExcelIcon />
      Excel
    </Button>
    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-muted-foreground">
      <ExcelIcon className="h-3 w-3" />
      <span className="text-xs">Excel</span>
    </Button>
  </div>
);

export const BesideCsv = () => (
  <div className="flex flex-wrap items-center gap-1">
    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-muted-foreground">
      <CsvIcon className="h-3 w-3" />
      <span className="text-xs">CSV</span>
    </Button>
    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-muted-foreground">
      <ExcelIcon className="h-3 w-3" />
      <span className="text-xs">Excel</span>
    </Button>
  </div>
);
