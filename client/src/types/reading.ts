export type GlucoseSlot =
  | "MORNING_FASTING"
  | "AFTER_BREAKFAST"
  | "AFTER_LUNCH"
  | "AFTER_DINNER";

export const GLUCOSE_SLOTS: GlucoseSlot[] = [
  "MORNING_FASTING",
  "AFTER_BREAKFAST",
  "AFTER_LUNCH",
  "AFTER_DINNER",
];

export const SLOT_LABELS: Record<GlucoseSlot, string> = {
  MORNING_FASTING: "Morning (fasting)",
  AFTER_BREAKFAST: "After breakfast",
  AFTER_LUNCH: "After lunch",
  AFTER_DINNER: "After dinner",
};

export interface Reading {
  id: string;
  userId: string;
  date: string;
  slot: GlucoseSlot;
  value: number;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ReadingsListData {
  readings: Reading[];
  pagination: Pagination;
}

export interface ReadingFormValues {
  date: string;
  slot: GlucoseSlot;
  value: number;
}
