import { z } from "zod";
import { GlucoseSlot } from "../generated/prisma/client.js";
import { isFutureDate } from "../utils/date.js";

const SLOT_LABELS: Record<GlucoseSlot, string> = {
  MORNING_FASTING: "Morning (fasting)",
  AFTER_BREAKFAST: "After breakfast",
  AFTER_LUNCH: "After lunch",
  AFTER_DINNER: "After dinner",
};

export function getSlotLabel(slot: GlucoseSlot): string {
  return SLOT_LABELS[slot];
}

const glucoseSlotSchema = z.enum(GlucoseSlot, {
  message: "Invalid glucose slot.",
});

export const readingDateSchema = z.iso
  .date({
    error: "Please enter a valid date in YYYY-MM-DD format.",
  })
  .refine((value) => !isFutureDate(value), "Date cannot be in the future.");

const glucoseValueSchema = z
  .number("Please enter a glucose value.")
  .int("Value must be between 40 and 600 mg/dl.")
  .min(40, "Value must be between 40 and 600 mg/dl.")
  .max(600, "Value must be between 40 and 600 mg/dl.");

export const createReadingSchema = z
  .object({
    date: readingDateSchema,
    slot: glucoseSlotSchema,
    value: glucoseValueSchema,
  })
  .strict();

export const updateReadingSchema = z
  .object({
    date: readingDateSchema.optional(),
    slot: glucoseSlotSchema.optional(),
    value: glucoseValueSchema.optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.date !== undefined ||
      data.slot !== undefined ||
      data.value !== undefined,
    { message: "At least one field is required to update a reading." },
  );

export const readingIdParamSchema = z
  .object({
    id: z.uuid("Invalid reading id."),
  })
  .strict();

export const listReadingsQuerySchema = z
  .object({
    from: readingDateSchema.optional(),
    to: readingDateSchema.optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  })
  .strict()
  .refine((data) => !data.from || !data.to || data.from <= data.to, {
    message: "`from` date must be before or equal to `to` date.",
  });

export type CreateReadingInput = z.infer<typeof createReadingSchema>;
export type UpdateReadingInput = z.infer<typeof updateReadingSchema>;
export type ReadingIdParam = z.infer<typeof readingIdParamSchema>;
export type ListReadingsQuery = z.infer<typeof listReadingsQuerySchema>;
