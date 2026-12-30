import { z } from "zod";
import { readingDateSchema } from "./reading.validator.js";

export const reportQuerySchema = z
  .object({
    date: readingDateSchema,
  })
  .strict();

export type ReportQuery = z.infer<typeof reportQuerySchema>;
