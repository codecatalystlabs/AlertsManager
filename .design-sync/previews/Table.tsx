import {
  Badge,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  VerificationBadge,
} from "moh-alerts-ui";

const SIGNALS = [
  { id: "ALT20431", when: "29 Nov 2026, 08:15", signal: "Fever with rash in under-5s", district: "Arua", source: "eCHIS", verified: true },
  { id: "ALT20438", when: "28 Nov 2026, 09:42", signal: "Acute watery diarrhoea cluster", district: "Kasese", source: "6767 Hotline", verified: false },
  { id: "ALT20442", when: "28 Nov 2026, 16:03", signal: "Sudden death of cattle", district: "Mbale", source: "Community", verified: false },
  { id: "ALT20447", when: "27 Nov 2026, 11:20", signal: "Traveller with fever and bleeding", district: "Kampala", source: "Point of Entry", verified: true },
  { id: "ALT20451", when: "27 Nov 2026, 14:57", signal: "Vesicular rash, adult male", district: "Wakiso", source: "eIDSR", verified: false },
];

export const SignalRegister = () => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>ID</TableHead>
        <TableHead>Reported</TableHead>
        <TableHead>Signal</TableHead>
        <TableHead>District</TableHead>
        <TableHead>Source</TableHead>
        <TableHead>Verification</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {SIGNALS.map((s) => (
        <TableRow key={s.id}>
          <TableCell className="font-mono text-xs">{s.id}</TableCell>
          <TableCell className="whitespace-nowrap tabular-nums">{s.when}</TableCell>
          <TableCell>{s.signal}</TableCell>
          <TableCell>{s.district}</TableCell>
          <TableCell>
            <Badge variant="outline" className="text-xs">
              {s.source}
            </Badge>
          </TableCell>
          <TableCell>
            <VerificationBadge verified={s.verified} />
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

const DISTRICTS = [
  { district: "Kasese", signals: 214, verified: 171, alerts: 6 },
  { district: "Mbale", signals: 188, verified: 133, alerts: 4 },
  { district: "Arua", signals: 162, verified: 98, alerts: 3 },
  { district: "Gulu", signals: 141, verified: 120, alerts: 2 },
];

export const WithFooterAndCaption = () => (
  <Table>
    <TableCaption>Signals received 1–30 Nov 2026, by district of occurrence.</TableCaption>
    <TableHeader>
      <TableRow>
        <TableHead>District</TableHead>
        <TableHead className="text-right">Signals</TableHead>
        <TableHead className="text-right">Verified</TableHead>
        <TableHead className="text-right">% verified</TableHead>
        <TableHead className="text-right">Alerts issued</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {DISTRICTS.map((d) => (
        <TableRow key={d.district}>
          <TableCell className="font-medium">{d.district}</TableCell>
          <TableCell className="text-right tabular-nums">{d.signals}</TableCell>
          <TableCell className="text-right tabular-nums">{d.verified}</TableCell>
          <TableCell className="text-right tabular-nums">{Math.round((d.verified / d.signals) * 100)}%</TableCell>
          <TableCell className="text-right tabular-nums">{d.alerts}</TableCell>
        </TableRow>
      ))}
    </TableBody>
    <TableFooter>
      <TableRow>
        <TableCell>Total</TableCell>
        <TableCell className="text-right tabular-nums">705</TableCell>
        <TableCell className="text-right tabular-nums">522</TableCell>
        <TableCell className="text-right tabular-nums">74%</TableCell>
        <TableCell className="text-right tabular-nums">15</TableCell>
      </TableRow>
    </TableFooter>
  </Table>
);

export const SelectedRow = () => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>ID</TableHead>
        <TableHead>Signal</TableHead>
        <TableHead>District</TableHead>
        <TableHead>Status</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {SIGNALS.slice(0, 3).map((s, i) => (
        <TableRow key={s.id} data-state={i === 1 ? "selected" : undefined}>
          <TableCell className="font-mono text-xs">{s.id}</TableCell>
          <TableCell>{s.signal}</TableCell>
          <TableCell>{s.district}</TableCell>
          <TableCell>
            <VerificationBadge verified={s.verified} />
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

export const Empty = () => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>ID</TableHead>
        <TableHead>Reported</TableHead>
        <TableHead>Signal</TableHead>
        <TableHead>District</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow>
        <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
          No untriaged signals in Gulu. New 6767 and eCHIS reports land here.
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
);
