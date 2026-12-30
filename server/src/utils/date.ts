const DEFAULT_APP_TIMEZONE = "Asia/Kolkata";

export function getAppTimeZone(): string {
  const value = process.env.APP_TIMEZONE?.trim();
  return value || DEFAULT_APP_TIMEZONE;
}

export function toUtcDateOnly(dateString: string): Date {
  return new Date(`${dateString}T00:00:00.000Z`);
}

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function getTodayDateStringInTimeZone(
  timeZone: string = getAppTimeZone(),
): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("Failed to resolve current date for configured timezone");
  }

  return `${year}-${month}-${day}`;
}

export function isFutureDate(
  dateString: string,
  timeZone: string = getAppTimeZone(),
): boolean {
  return dateString > getTodayDateStringInTimeZone(timeZone);
}

export function getMonthStart(dateString: string): string {
  return `${dateString.slice(0, 7)}-01`;
}

export function getMonthEnd(dateString: string): string {
  const [yearStr, monthStr] = dateString.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return `${yearStr}-${monthStr}-${String(lastDay).padStart(2, "0")}`;
}

export function getPreviousMonthRange(dateString: string): {
  from: string;
  to: string;
} {
  const [yearStr, monthStr] = dateString.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);

  const previousMonthDate = new Date(Date.UTC(year, month - 2, 1));
  const previousYear = previousMonthDate.getUTCFullYear();
  const previousMonth = previousMonthDate.getUTCMonth() + 1;
  const previousMonthStr = String(previousMonth).padStart(2, "0");
  const lastDay = new Date(
    Date.UTC(previousYear, previousMonth, 0),
  ).getUTCDate();

  return {
    from: `${previousYear}-${previousMonthStr}-01`,
    to: `${previousYear}-${previousMonthStr}-${String(lastDay).padStart(2, "0")}`,
  };
}
