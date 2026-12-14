import { Avatar, AvatarFallback, Badge, HoverCard, HoverCardContent, HoverCardTrigger, VerificationBadge } from "moh-alerts-ui";
import { Building2, Clock, MapPin, MessageSquare, Phone } from "lucide-react";

export const SignalPreview = () => (
  <div className="flex justify-center" style={{ height: 300, paddingTop: 8 }}>
    <HoverCard open>
      <HoverCardTrigger asChild>
        <a href="#" className="h-fit font-mono text-sm font-medium text-primary underline underline-offset-4">
          ALT-20431
        </a>
      </HoverCardTrigger>
      <HoverCardContent className="w-80">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold">Suspected cholera</p>
              <p className="text-xs text-muted-foreground">3 cases with watery diarrhoea, one death</p>
            </div>
            <VerificationBadge verified={false} />
          </div>
          <div className="space-y-1.5 text-xs text-muted-foreground">
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              Bwera sub-county, Kasese · Rwenzori
            </p>
            <p className="flex items-center gap-2">
              <MessageSquare className="h-3.5 w-3.5 shrink-0" />
              Came in via the 6767 SMS hotline
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              Triaged 09:14 · verification due in 6h
            </p>
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  </div>
);

export const ReporterContact = () => (
  <div style={{ height: 240, paddingTop: 8 }}>
    <p className="text-sm">
      Desk-verified by{" "}
      <HoverCard open>
        <HoverCardTrigger asChild>
          <a href="#" className="font-medium text-foreground underline underline-offset-4">
            Sarah Nakato
          </a>
        </HoverCardTrigger>
        <HoverCardContent align="start" className="w-72">
          <div className="flex gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback>SN</AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold">Sarah Nakato</p>
              <p className="text-xs text-muted-foreground">District Surveillance Focal Person</p>
              <div className="flex flex-wrap gap-1 pt-1">
                <Badge variant="secondary">Kasese</Badge>
                <Badge variant="outline">District role</Badge>
              </div>
              <p className="flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
                <Phone className="h-3 w-3" />
                0772 123 456
              </p>
            </div>
          </div>
        </HoverCardContent>
      </HoverCard>{" "}
      on 12 Nov 2026.
    </p>
  </div>
);

export const FacilityDetails = () => (
  <div className="flex justify-end" style={{ height: 230, paddingTop: 8, paddingRight: 24 }}>
    <HoverCard open>
      <HoverCardTrigger asChild>
        <span className="flex h-fit items-center gap-1.5 text-sm">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <span className="underline underline-offset-4">Bwera General Hospital</span>
        </span>
      </HoverCardTrigger>
      <HoverCardContent align="end">
        <div className="space-y-2">
          <p className="text-sm font-semibold">Bwera General Hospital</p>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
            <dt className="text-muted-foreground">Level</dt>
            <dd>General Hospital</dd>
            <dt className="text-muted-foreground">District</dt>
            <dd>Kasese</dd>
            <dt className="text-muted-foreground">Region</dt>
            <dd>Rwenzori</dd>
            <dt className="text-muted-foreground">Ownership</dt>
            <dd>Government</dd>
          </dl>
        </div>
      </HoverCardContent>
    </HoverCard>
  </div>
);
