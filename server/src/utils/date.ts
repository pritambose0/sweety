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
