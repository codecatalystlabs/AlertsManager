import {
  Badge,
  Card,
  CardContent,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "moh-alerts-ui";

const EVENTS = [
  { disease: "Cholera", district: "Kasese", cases: 37, deaths: 2, risk: "High", note: "Cases along the Bwera–Mpondwe border corridor; ORS points open in 4 parishes." },
  { disease: "Measles", district: "Arua", cases: 58, deaths: 0, risk: "Moderate", note: "Under-5 cluster in Ayivu; catch-up immunisation started 25 Nov." },
  { disease: "Anthrax", district: "Kiruhura", cases: 9, deaths: 1, risk: "Very High", note: "Linked to slaughter of a dead cow; ring vaccination of livestock under way." },
  { disease: "Mpox", district: "Kampala", cases: 14, deaths: 0, risk: "Moderate", note: "Contacts listed for 11 of 14 cases; isolation at Mulago." },
];

const RISK_CLASS: Record<string, string> = {
  "Very High": "border-destructive/30 bg-destructive/10 text-destructive",
  High: "border-destructive/30 bg-destructive/10 text-destructive",
  Moderate: "border-warning/40 bg-warning/15 text-foreground",
};

function EventCard({ e }: { e: (typeof EVENTS)[number] }) {
  return (
    <Card className="h-full">
      <CardContent className="space-y-2 pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-sm font-semibold">
            {e.disease} · {e.district}
          </p>
          <Badge variant="outline" className={`shrink-0 whitespace-nowrap text-[11px] font-medium ${RISK_CLASS[e.risk]}`}>
            {e.risk}
          </Badge>
        </div>
        <div className="flex gap-6">
          <div>
            <p className="text-2xl font-semibold tabular-nums leading-none">{e.cases}</p>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Cases</p>
          </div>
          <div>
            <p className="text-2xl font-semibold tabular-nums leading-none">{e.deaths}</p>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Deaths</p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{e.note}</p>
      </CardContent>
    </Card>
  );
}

export const ActiveEvents = () => (
  <div className="px-12">
    <Carousel className="mx-auto max-w-md">
      <CarouselContent>
        {EVENTS.map((e) => (
          <CarouselItem key={e.disease}>
            <EventCard e={e} />
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  </div>
);

export const ThreePerView = () => (
  <div className="px-12">
    <Carousel opts={{ align: "start" }} className="w-full">
      <CarouselContent>
        {EVENTS.map((e) => (
          <CarouselItem key={e.disease} style={{ flexBasis: "33.333%" }}>
            <EventCard e={e} />
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  </div>
);

export const Vertical = () => (
  <div className="py-12">
    <Carousel orientation="vertical" opts={{ align: "start" }} className="mx-auto max-w-md">
      <CarouselContent style={{ height: 230 }}>
        {EVENTS.map((e) => (
          <CarouselItem key={e.disease} style={{ flexBasis: "50%" }}>
            <div className="flex h-full items-center justify-between gap-3 rounded-lg border bg-card px-3 shadow-sm">
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {e.disease} · {e.district}
                </p>
                <p className="truncate text-xs text-muted-foreground">{e.note}</p>
              </div>
              <Badge variant="outline" className={`shrink-0 text-[11px] font-medium ${RISK_CLASS[e.risk]}`}>
                {e.risk}
              </Badge>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  </div>
);
