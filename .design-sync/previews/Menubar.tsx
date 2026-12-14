import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubTrigger,
  MenubarTrigger,
} from "moh-alerts-ui";
import { FileImage, FileText, FileType, Link2, Presentation } from "lucide-react";

const noop = () => {};

/** The Presentation Studio's top bar; `value` on Menubar opens one menu statically. */
const StudioBar = ({ open, children }: { open: string; children?: React.ReactNode }) => (
  <Menubar value={open} onValueChange={noop} className="w-fit">
    <MenubarMenu value="deck">
      <MenubarTrigger>Deck</MenubarTrigger>
      {open === "deck" && children}
    </MenubarMenu>
    <MenubarMenu value="slides">
      <MenubarTrigger>Slides</MenubarTrigger>
      {open === "slides" && children}
    </MenubarMenu>
    <MenubarMenu value="view">
      <MenubarTrigger>View</MenubarTrigger>
      {open === "view" && children}
    </MenubarMenu>
    <MenubarMenu value="export">
      <MenubarTrigger>Export</MenubarTrigger>
      {open === "export" && children}
    </MenubarMenu>
  </Menubar>
);

export const ExportMenuOpen = () => (
  <div style={{ height: 300, paddingLeft: 24 }}>
    <StudioBar open="export">
      <MenubarContent className="w-56">
        <MenubarItem>
          <Presentation className="mr-2 h-4 w-4" />
          PowerPoint (.pptx)
          <MenubarShortcut>⌘E</MenubarShortcut>
        </MenubarItem>
        <MenubarItem>
          <FileImage className="mr-2 h-4 w-4" />
          Slide PDF
        </MenubarItem>
        <MenubarItem>
          <FileText className="mr-2 h-4 w-4" />
          Document PDF
        </MenubarItem>
        <MenubarItem>
          <FileType className="mr-2 h-4 w-4" />
          Word (.docx)
        </MenubarItem>
        <MenubarSeparator />
        <MenubarItem disabled>
          <Link2 className="mr-2 h-4 w-4" />
          Copy share link
        </MenubarItem>
      </MenubarContent>
    </StudioBar>
  </div>
);

export const ViewOptions = () => (
  <div style={{ height: 330, paddingLeft: 24 }}>
    <StudioBar open="view">
      <MenubarContent>
        <MenubarCheckboxItem checked>Speaker notes</MenubarCheckboxItem>
        <MenubarCheckboxItem checked>Slide numbers</MenubarCheckboxItem>
        <MenubarCheckboxItem checked={false}>Compare with previous period</MenubarCheckboxItem>
        <MenubarSeparator />
        <MenubarLabel inset>Scope</MenubarLabel>
        <MenubarRadioGroup value="region">
          <MenubarRadioItem value="national">National</MenubarRadioItem>
          <MenubarRadioItem value="region">Rwenzori region</MenubarRadioItem>
          <MenubarRadioItem value="district">Kasese district</MenubarRadioItem>
        </MenubarRadioGroup>
      </MenubarContent>
    </StudioBar>
  </div>
);

export const DeckMenuWithSubmenu = () => (
  <div style={{ height: 260, paddingLeft: 24 }}>
    <StudioBar open="deck">
      <MenubarContent>
        <MenubarItem>
          New from template
          <MenubarShortcut>⌘N</MenubarShortcut>
        </MenubarItem>
        <MenubarSub>
          <MenubarSubTrigger>Reporting period</MenubarSubTrigger>
        </MenubarSub>
        <MenubarItem>
          Save as template
          <MenubarShortcut>⌘S</MenubarShortcut>
        </MenubarItem>
        <MenubarSeparator />
        <MenubarItem>Present</MenubarItem>
      </MenubarContent>
    </StudioBar>
  </div>
);

export const Closed = () => <StudioBar open="" />;
