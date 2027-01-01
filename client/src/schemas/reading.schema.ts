import { z } from "zod";
import { getTodayDateString } from "@/lib/dates";
import { GLUCOSE_SLOTS } from "@/types/reading";

function isValidCalendarDate(value: string): boolean {
  const match = /^\d{4}-\d{2}-\d{2}$/.exec(value);
  if (!match) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const readingFormSchema = z.object({
  date: z
    .string()
    .min(1, "Date is required.")
    .refine(isValidCalendarDate, "Please enter a valid date.")
    .refine((value) => value <= getTodayDateString(), "Date cannot be in the future."),
  slot: z.enum(GLUCOSE_SLOTS, {
    message: "Please select a glucose slot.",
  }),
  value: z
    .number({ message: "Please enter a glucose value." })
    .refine((value) => !Number.isNaN(value), "Please enter a glucose value.")
    .int("Value must be between 40 and 600 mg/dl.")
    .min(40, "Value must be between 40 and 600 mg/dl.")
    .max(600, "Value must be between 40 and 600 mg/dl."),
});

export type ReadingFormValues = z.infer<typeof readingFormSchema>;
