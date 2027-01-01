import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TrendPoint } from "@/types/report";

interface GlucoseTrendChartProps {
  title: string;
  description: string;
  range: { from: string; to: string };
  trend: TrendPoint[];
}

interface ChartPoint {
  date: string;
  label: string;
  average: number | null;
  count: number;
}

function formatShortDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function formatFullDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function enumerateDates(from: string, to: string): string[] {
  const dates: string[] = [];
  const [y, m, d] = from.split("-").map(Number);
  const [ey, em, ed] = to.split("-").map(Number);
  const current = new Date(Date.UTC(y, m - 1, d));
  const end = new Date(Date.UTC(ey, em - 1, ed));

  while (current <= end) {
    dates.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
}

function buildChartData(range: { from: string; to: string }, trend: TrendPoint[]): ChartPoint[] {
  const byDate = new Map(trend.map((point) => [point.date, point]));
  return enumerateDates(range.from, range.to).map((date) => {
    const point = byDate.get(date);
    return {
      date,
      label: formatShortDate(date),
      average: point ? point.average : null,
      count: point ? point.count : 0,
    };
  });
}

function formatTick(value: number): string {
  if (!Number.isFinite(value)) return "";
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function getYAxisDomain(values: number[]): [number, number] {
  if (values.length === 0) return [0, 200];

  const min = Math.min(...values);
  const max = Math.max(...values);

  if (min === max) {
    const padding = Math.max(10, Math.round(min * 0.1));
    const lower = Math.max(0, Math.floor((min - padding) / 10) * 10);
    const upper = Math.ceil((max + padding) / 10) * 10;
    return [lower, upper === lower ? lower + 20 : upper];
  }

  const padding = Math.max(5, (max - min) * 0.2);
  const lower = Math.max(0, Math.floor((min - padding) / 10) * 10);
  const upper = Math.ceil((max + padding) / 10) * 10;
  return [lower, upper <= lower ? lower + 10 : upper];
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-sm">
      <p className="font-medium text-foreground">{formatFullDate(point.date)}</p>
      {point.average === null ? (
        <p className="mt-1 text-muted-foreground">No readings recorded</p>
      ) : (
        <div className="mt-1 space-y-0.5 text-muted-foreground">
          <p>
            Average: <span className="font-medium text-foreground tabular-nums">{point.average.toFixed(1)}</span> mg/dL
          </p>
          <p>
            Readings: <span className="font-medium text-foreground tabular-nums">{point.count}</span>
          </p>
        </div>
      )}
    </div>
  );
}

export function GlucoseTrendChart({ title, description, range, trend }: GlucoseTrendChartProps) {
  const data = buildChartData(range, trend);
  const hasData = trend.length > 0;
  const recordedValues = trend.map((point) => point.average);
  const yDomain = getYAxisDomain(recordedValues);

  return (
    <Card>
      <CardHeader className="border-b border-border pb-4">
        <CardTitle className="text-base">{title}</CardTitle>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent className="p-4 sm:p-5">
        {!hasData ? (
          <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
            <p className="font-medium text-foreground">No chart data yet</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Daily averages will appear here when readings are recorded in this period.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">Daily Average Glucose (mg/dL)</p>
            <div className="h-72 w-full sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    minTickGap={24}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    width={52}
                    domain={yDomain}
                    tickFormatter={formatTick}
                    allowDecimals={false}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke: "var(--border)" }} />
                  <Line
                    type="linear"
                    dataKey="average"
                    stroke="var(--primary)"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "var(--primary)", strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--background)", strokeWidth: 2 }}
                    connectNulls={true}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-muted-foreground">
              Lines connect recorded daily averages. Missing dates have no measurements.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
