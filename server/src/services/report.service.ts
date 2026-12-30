import { GlucoseSlot } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import {
  formatDateOnly,
  getMonthEnd,
  getMonthStart,
  getPreviousMonthRange,
  toUtcDateOnly,
} from "../utils/date.js";

const SLOT_ORDER: GlucoseSlot[] = [
  GlucoseSlot.MORNING_FASTING,
  GlucoseSlot.AFTER_BREAKFAST,
  GlucoseSlot.AFTER_LUNCH,
  GlucoseSlot.AFTER_DINNER,
];

interface ReportRange {
  from: string;
  to: string;
}

interface ReportSummary {
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
}

interface DailyReading {
  id: string;
  date: string;
  slot: GlucoseSlot;
  value: number;
  createdAt: Date;
  updatedAt: Date;
}

interface BaseReportResponse {
  range: ReportRange;
  summary: ReportSummary;
  emptyStateMessage: string | null;
}

export interface DailyReportResponse extends BaseReportResponse {
  type: "daily";
  readings: DailyReading[];
}

export interface PeriodReportResponse extends BaseReportResponse {
  type: "month-to-date" | "monthly";
}

const EMPTY_MESSAGE = "No readings found for this period.";

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function buildEmptySummary(): ReportSummary {
  return {
    highest: null,
    lowest: null,
    average: null,
    count: 0,
  };
}

function sortReadingsBySlot<T extends { slot: GlucoseSlot }>(
  readings: T[],
): T[] {
  return [...readings].sort(
    (a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot),
  );
}

export async function getDailyReport(
  userId: string,
  date: string,
): Promise<DailyReportResponse> {
  const readings = await prisma.glucoseReading.findMany({
    where: {
      userId,
      date: toUtcDateOnly(date),
    },
    select: {
      id: true,
      date: true,
      slot: true,
      value: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const orderedReadings = sortReadingsBySlot(readings).map((reading) => ({
    ...reading,
    date: formatDateOnly(reading.date),
  }));

  if (orderedReadings.length === 0) {
    return {
      type: "daily",
      range: { from: date, to: date },
      summary: buildEmptySummary(),
      emptyStateMessage: EMPTY_MESSAGE,
      readings: [],
    };
  }

  const values = orderedReadings.map((reading) => reading.value);
  const total = values.reduce((sum, value) => sum + value, 0);

  return {
    type: "daily",
    range: { from: date, to: date },
    summary: {
      highest: Math.max(...values),
      lowest: Math.min(...values),
      average: roundToOneDecimal(total / values.length),
      count: values.length,
    },
    emptyStateMessage: null,
    readings: orderedReadings,
  };
}

async function getAggregateReport(
  userId: string,
  type: "month-to-date" | "monthly",
  range: ReportRange,
): Promise<PeriodReportResponse> {
  const aggregate = await prisma.glucoseReading.aggregate({
    where: {
      userId,
      date: {
        gte: toUtcDateOnly(range.from),
        lte: toUtcDateOnly(range.to),
      },
    },
    _count: { _all: true },
    _max: { value: true },
    _min: { value: true },
    _avg: { value: true },
  });

  const count = aggregate._count._all;

  if (count === 0) {
    return {
      type,
      range,
      summary: buildEmptySummary(),
      emptyStateMessage: EMPTY_MESSAGE,
    };
  }

  return {
    type,
    range,
    summary: {
      highest: aggregate._max.value,
      lowest: aggregate._min.value,
      average: roundToOneDecimal(aggregate._avg.value ?? 0),
      count,
    },
    emptyStateMessage: null,
  };
}

export async function getMonthToDateReport(
  userId: string,
  date: string,
): Promise<PeriodReportResponse> {
  return getAggregateReport(userId, "month-to-date", {
    from: getMonthStart(date),
    to: date,
  });
}

export async function getMonthlyReport(
  userId: string,
  date: string,
): Promise<PeriodReportResponse> {
  return getAggregateReport(userId, "monthly", getPreviousMonthRange(date));
}
