import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "moh-alerts-ui";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, Pie, PieChart, XAxis, YAxis } from "recharts";

const trendConfig = {
  signals: { label: "Signals", color: "#2563eb" },
  alerts: { label: "Verified", color: "#ca8a04" },
  discarded: { label: "Discarded", color: "#dc2626" },
};

const TREND = [
  { week: "W40", signals: 182, alerts: 41, discarded: 63 },
  { week: "W41", signals: 205, alerts: 48, discarded: 71 },
  { week: "W42", signals: 231, alerts: 56, discarded: 69 },
  { week: "W43", signals: 198, alerts: 44, discarded: 77 },
  { week: "W44", signals: 264, alerts: 72, discarded: 81 },
  { week: "W45", signals: 312, alerts: 95, discarded: 88 },
  { week: "W46", signals: 287, alerts: 83, discarded: 92 },
  { week: "W47", signals: 249, alerts: 66, discarded: 74 },
];

export const SignalsOverTime = () => (
  <ChartContainer config={trendConfig} className="aspect-auto w-full" style={{ height: 280 }}>
    <LineChart data={TREND} margin={{ top: 12, right: 16, left: 4, bottom: 8 }}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
      <YAxis tickLine={false} axisLine={false} width={36} tick={{ fontSize: 10 }} allowDecimals={false} />
      <ChartTooltip defaultIndex={5} content={<ChartTooltipContent indicator="line" />} />
      <ChartLegend content={<ChartLegendContent />} />
      {(["signals", "alerts", "discarded"] as const).map((key) => (
        <Line
          key={key}
          type="monotone"
          dataKey={key}
          stroke={`var(--color-${key})`}
          strokeWidth={2}
          dot={{ r: 3.5, fill: `var(--color-${key})`, strokeWidth: 0 }}
          isAnimationActive={false}
        />
      ))}
    </LineChart>
  </ChartContainer>
);

const weeklyConfig = { count: { label: "Signals", color: "hsl(var(--chart-1))" } };

export const SignalsByWeek = () => (
  <ChartContainer config={weeklyConfig} className="aspect-auto w-full" style={{ height: 220 }}>
    <BarChart data={TREND} margin={{ left: -8, right: 8, top: 18, bottom: 0 }} barCategoryGap="18%">
      <CartesianGrid strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
      <YAxis tickLine={false} axisLine={false} width={44} tick={{ fontSize: 10 }} allowDecimals={false} />
      <Bar dataKey="signals" name="count" fill="var(--color-count)" radius={[3, 3, 0, 0]} isAnimationActive={false}>
        {TREND.map((p, i) => (
          <Cell key={p.week} fillOpacity={i === TREND.length - 1 ? 0.35 : 1} />
        ))}
        <LabelList dataKey="signals" position="top" fontSize={10} fill="hsl(var(--foreground))" />
      </Bar>
    </BarChart>
  </ChartContainer>
);

const DISTRICTS = [
  { district: "Kasese", count: 214 },
  { district: "Mbale", count: 188 },
  { district: "Arua", count: 162 },
  { district: "Gulu", count: 141 },
  { district: "Wakiso", count: 117 },
  { district: "Kampala", count: 96 },
];

const districtConfig = { count: { label: "Signals", color: "hsl(var(--chart-2))" } };

export const TopDistricts = () => (
  <ChartContainer config={districtConfig} className="aspect-auto w-full" style={{ height: 210 }}>
    <BarChart data={DISTRICTS} layout="vertical" margin={{ left: 4, right: 40, top: 0, bottom: 0 }} barCategoryGap={6}>
      <CartesianGrid horizontal={false} strokeDasharray="3 3" />
      <XAxis type="number" hide />
      <YAxis type="category" dataKey="district" width={72} tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 11 }} />
      <Bar dataKey="count" fill="var(--color-count)" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false}>
        <LabelList dataKey="count" position="right" fontSize={10} fill="hsl(var(--foreground))" />
      </Bar>
    </BarChart>
  </ChartContainer>
);

const outcomeConfig = {
  confirmed: { label: "Confirmed event", color: "hsl(var(--chart-1))" },
  notEvent: { label: "Not an event", color: "hsl(var(--chart-2))" },
  pending: { label: "Awaiting verification", color: "hsl(var(--chart-3))" },
  lost: { label: "Lost to follow-up", color: "hsl(var(--chart-4))" },
};

const OUTCOMES = [
  { outcome: "confirmed", count: 412, fill: "var(--color-confirmed)" },
  { outcome: "notEvent", count: 268, fill: "var(--color-notEvent)" },
  { outcome: "pending", count: 137, fill: "var(--color-pending)" },
  { outcome: "lost", count: 41, fill: "var(--color-lost)" },
];

export const VerificationOutcomes = () => (
  <ChartContainer config={outcomeConfig} className="aspect-auto mx-auto w-full" style={{ height: 240 }}>
    <PieChart>
      <ChartTooltip content={<ChartTooltipContent nameKey="outcome" hideLabel />} />
      <Pie
        data={OUTCOMES}
        dataKey="count"
        nameKey="outcome"
        innerRadius={50}
        outerRadius={80}
        paddingAngle={2}
        strokeWidth={2}
        isAnimationActive={false}
      />
      <ChartLegend content={<ChartLegendContent nameKey="outcome" />} />
    </PieChart>
  </ChartContainer>
);
