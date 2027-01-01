import type { Reading } from "@/types/reading";

export interface ReportRange {
  from: string;
  to: string;
}

export interface ReportSummary {
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
}

export interface TrendPoint {
  date: string;
  average: number;
  count: number;
}

export interface DailyReport {
  type: "daily";
  range: ReportRange;
  summary: ReportSummary;
  emptyStateMessage: string | null;
  readings: Reading[];
}

export interface PeriodReport {
  type: "month-to-date" | "monthly";
  range: ReportRange;
  summary: ReportSummary;
  emptyStateMessage: string | null;
  trend: TrendPoint[];
}
