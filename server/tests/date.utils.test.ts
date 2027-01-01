import { describe, expect, it } from "vitest";
import {
  formatDateOnly,
  getMonthEnd,
  getMonthStart,
  getPreviousMonthRange,
  isFutureDate,
  toUtcDateOnly,
} from "../src/utils/date.js";

describe("date utils", () => {
  it("formats and parses UTC date-only values", () => {
    const date = toUtcDateOnly("2026-10-15");
    expect(date.toISOString()).toBe("2026-10-15T00:00:00.000Z");
    expect(formatDateOnly(date)).toBe("2026-10-15");
  });

  it("returns month start and month end", () => {
    expect(getMonthStart("2026-10-15")).toBe("2026-10-01");
    expect(getMonthEnd("2026-10-15")).toBe("2026-10-31");
    expect(getMonthEnd("2026-02-10")).toBe("2026-02-28");
    expect(getMonthEnd("2024-02-10")).toBe("2024-02-29");
  });

  it("returns the full previous calendar month", () => {
    expect(getPreviousMonthRange("2026-10-15")).toEqual({
      from: "2026-09-01",
      to: "2026-09-30",
    });

    expect(getPreviousMonthRange("2026-01-10")).toEqual({
      from: "2025-12-01",
      to: "2025-12-31",
    });

    expect(getPreviousMonthRange("2024-03-01")).toEqual({
      from: "2024-02-01",
      to: "2024-02-29",
    });
  });

  it("detects future dates relative to the configured timezone", () => {
    expect(isFutureDate("2099-01-01", "Asia/Kolkata")).toBe(true);
    expect(isFutureDate("2000-01-01", "Asia/Kolkata")).toBe(false);
  });
});
