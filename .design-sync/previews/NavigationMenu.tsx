import * as React from "react";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "moh-alerts-ui";
import {
  FlaskConical,
  Headset,
  MessageCircleReply,
  PlaneLanding,
  RadioTower,
  ShieldCheck,
  ShieldQuestion,
  Siren,
  Stethoscope,
} from "lucide-react";

type Entry = { title: string; hint: string; icon: React.ComponentType<{ className?: string }> };

const PIPELINE: Entry[] = [
  { title: "Raw Information", hint: "Every signal as it arrives, before triage.", icon: RadioTower },
  { title: "Signal Register (Triaged)", hint: "Triaged signals waiting for desk or field verification.", icon: ShieldQuestion },
  { title: "Verified", hint: "Confirmed events queued for risk assessment.", icon: ShieldCheck },
  { title: "Risk Assessed", hint: "Assessed events waiting for reporter feedback.", icon: MessageCircleReply },
  { title: "Alerts", hint: "Issued alerts with SPOTREP, newest first.", icon: Siren },
  { title: "Lab Requests", hint: "Samples sent to CPHL and their results.", icon: FlaskConical },
];

const SOURCES: Entry[] = [
  { title: "6767 Signals", hint: "SMS hotline messages synced from eIDSR.", icon: Headset },
  { title: "eCHIS Signals", hint: "Community health worker reports from eCHIS.", icon: Stethoscope },
  { title: "POE Signals", hint: "Traveller screening at points of entry.", icon: PlaneLanding },
];

const Item = ({ title, hint, icon: Icon }: Entry) => (
  <li>
    <NavigationMenuLink asChild>
      <a
        href="#"
        className="flex select-none items-start gap-2.5 rounded-md p-2.5 outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent"
      >
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span className="min-w-0 space-y-1">
          <span className="block text-sm font-medium leading-none">{title}</span>
          <span className="line-clamp-2 block text-xs leading-snug text-muted-foreground">{hint}</span>
        </span>
      </a>
    </NavigationMenuLink>
  </li>
);

const Menu = ({ value }: { value: string }) => (
  <div className="p-4">
    <NavigationMenu value={value} onValueChange={() => {}}>
      <NavigationMenuList>
        <NavigationMenuItem value="pipeline">
          <NavigationMenuTrigger>Signal Pipeline</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid grid-cols-2 gap-1 p-2" style={{ width: 520 }}>
              {PIPELINE.map((e) => (
                <Item key={e.title} {...e} />
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="sources">
          <NavigationMenuTrigger>Sources</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid gap-1 p-2" style={{ width: 320 }}>
              {SOURCES.map((e) => (
                <Item key={e.title} {...e} />
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="map">
          <NavigationMenuLink href="#" className={navigationMenuTriggerStyle()}>
            Signals Map
          </NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem value="reports">
          <NavigationMenuLink href="#" className={navigationMenuTriggerStyle()}>
            Reports
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  </div>
);

export const PipelineOpen = () => <Menu value="pipeline" />;

export const SourcesOpen = () => <Menu value="sources" />;

export const TriggersOnly = () => <Menu value="" />;
