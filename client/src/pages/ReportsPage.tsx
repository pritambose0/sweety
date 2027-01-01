import { useState, type ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { GlucoseTrendChart } from "@/components/reports/GlucoseTrendChart";
import { useApiErrorEffect } from "@/hooks/useApiErrorEffect";
import { useDailyReport, useMonthToDateReport, useMonthlyReport } from "@/hooks/useReports";
import { getTodayDateString } from "@/lib/dates";
import { getErrorMessage } from "@/lib/api";
import type { DailyReport, PeriodReport, ReportSummary } from "@/types/report";
import { SLOT_LABELS } from "@/types/reading";

function formatDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function formatRange(from: string, to: string): string {
  if (from === to) return formatDate(from);
  return `${formatDate(from)} – ${formatDate(to)}`;
}

function formatAverage(value: number | null): string {
  if (value === null) return "—";
  return value.toFixed(1);
}

function formatStat(value: number | null): string {
  if (value === null) return "—";
  return String(value);
}

function isValidCalendarDate(value: string): boolean {
  const match = /^\d{4}-\d{2}-\d{2}$/.exec(value);
  if (!match) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function SummaryCards({ summary }: { summary: ReportSummary }) {
  const items = [
    { label: "Highest", value: formatStat(summary.highest), unit: "mg/dL" },
    { label: "Lowest", value: formatStat(summary.lowest), unit: "mg/dL" },
    { label: "Average", value: formatAverage(summary.average), unit: "mg/dL" },
    { label: "Readings", value: String(summary.count), unit: "total" },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-border bg-background p-4">
          <p className="text-sm text-muted-foreground">{item.label}</p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">{item.value}</p>
            {item.value !== "—" && <span className="text-sm text-muted-foreground">{item.unit}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

function ReportState({
  isLoading,
  isError,
  error,
  onRetry,
  children,
}: {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  children: ReactNode;
}) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4">
        <p className="text-sm text-destructive">{getErrorMessage(error)}</p>
        <Button variant="outline" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}

function DailyReportCard({ report }: { report: DailyReport }) {
  return (
    <div className="space-y-4">
      <SummaryCards summary={report.summary} />
      {report.emptyStateMessage ? (
        <div className="rounded-xl border border-dashed border-border px-5 py-8 text-center">
          <p className="font-medium text-foreground">No readings for this day</p>
          <p className="mt-2 text-sm text-muted-foreground">{report.emptyStateMessage}</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border">
          <div className="border-b border-border px-4 py-3">
            <p className="text-sm font-medium text-foreground">Individual readings</p>
          </div>
          <div className="divide-y divide-border">
            {report.readings.map((reading) => (
              <div key={reading.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-foreground">{SLOT_LABELS[reading.slot]}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(reading.date)}</p>
                </div>
                <p className="font-semibold tabular-nums text-foreground">
                  {reading.value} <span className="text-sm font-normal text-muted-foreground">mg/dL</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PeriodReportCard({ report }: { report: PeriodReport }) {
  return (
    <div className="space-y-4">
      <SummaryCards summary={report.summary} />
      {report.emptyStateMessage && (
        <div className="rounded-xl border border-dashed border-border px-5 py-6 text-center">
          <p className="font-medium text-foreground">No readings in this period</p>
          <p className="mt-2 text-sm text-muted-foreground">{report.emptyStateMessage}</p>
        </div>
      )}
    </div>
  );
}

export function ReportsPage() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [appliedDate, setAppliedDate] = useState(today);
  const [dateError, setDateError] = useState<string | null>(null);

  const daily = useDailyReport(appliedDate);
  const monthToDate = useMonthToDateReport(appliedDate);
  const monthly = useMonthlyReport(appliedDate);

  useApiErrorEffect(daily.error);
  useApiErrorEffect(monthToDate.error);
  useApiErrorEffect(monthly.error);

  const applyDate = () => {
    if (!selectedDate) {
      setDateError("Please select a date.");
      return;
    }
    if (!isValidCalendarDate(selectedDate)) {
      setDateError("Please enter a valid calendar date.");
      return;
    }
    if (selectedDate > today) {
      setDateError("Date cannot be in the future.");
      return;
    }
    setDateError(null);
    setAppliedDate(selectedDate);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-primary">Insights</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Reports</h2>
          <p className="text-sm text-muted-foreground">
            Review daily, month-to-date, and previous-month glucose summaries.
          </p>
        </div>

        <div className="w-full max-w-md rounded-xl border border-border bg-card p-4">
          <Label htmlFor="report-date" className="text-sm text-muted-foreground">Selected date</Label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="report-date"
                type="date"
                value={selectedDate}
                max={today}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button onClick={applyDate} className="sm:w-auto">Update reports</Button>
          </div>
          {dateError && <p className="mt-2 text-sm text-destructive">{dateError}</p>}
        </div>
      </div>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg">Daily report</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                {daily.data ? formatRange(daily.data.range.from, daily.data.range.to) : "Selected date summary"}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <ReportState isLoading={daily.isLoading} isError={daily.isError} error={daily.error} onRetry={() => void daily.refetch()}>
            {daily.data && <DailyReportCard report={daily.data} />}
          </ReportState>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div>
            <CardTitle className="text-lg">Month-to-date report</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {monthToDate.data
                ? formatRange(monthToDate.data.range.from, monthToDate.data.range.to)
                : "From the first day of the selected month through the selected date"}
            </p>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <ReportState
            isLoading={monthToDate.isLoading}
            isError={monthToDate.isError}
            error={monthToDate.error}
            onRetry={() => void monthToDate.refetch()}
          >
            {monthToDate.data && <PeriodReportCard report={monthToDate.data} />}
          </ReportState>
        </CardContent>
      </Card>

      {monthToDate.data && (
        <GlucoseTrendChart
          title="Month-to-date glucose trend"
          description="Daily average glucose for the selected month-to-date period."
          range={monthToDate.data.range}
          trend={monthToDate.data.trend}
        />
      )}

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div>
            <CardTitle className="text-lg">Monthly report</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {monthly.data
                ? formatRange(monthly.data.range.from, monthly.data.range.to)
                : "Entire previous calendar month"}
            </p>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <ReportState isLoading={monthly.isLoading} isError={monthly.isError} error={monthly.error} onRetry={() => void monthly.refetch()}>
            {monthly.data && <PeriodReportCard report={monthly.data} />}
          </ReportState>
        </CardContent>
      </Card>

      {monthly.data && (
        <GlucoseTrendChart
          title="Previous month glucose trend"
          description="Daily average glucose for the entire previous calendar month."
          range={monthly.data.range}
          trend={monthly.data.trend}
        />
      )}
    </div>
  );
}
