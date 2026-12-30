import { Prisma, type GlucoseSlot } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { ApiError } from "../utils/ApiError.js";
import { formatDateOnly, toUtcDateOnly } from "../utils/date.js";
import { getSlotLabel } from "../validators/reading.validator.js";
import type {
  CreateReadingInput,
  ListReadingsQuery,
  UpdateReadingInput,
} from "../validators/reading.validator.js";

const READING_SELECT = {
  id: true,
  userId: true,
  date: true,
  slot: true,
  value: true,
  createdAt: true,
  updatedAt: true,
} as const;

type ReadingRecord = Prisma.GlucoseReadingGetPayload<{
  select: typeof READING_SELECT;
}>;

export interface ReadingResponse {
  id: string;
  userId: string;
  date: string;
  slot: GlucoseSlot;
  value: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedReadingsResponse {
  readings: ReadingResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function toReadingResponse(reading: ReadingRecord): ReadingResponse {
  return {
    ...reading,
    date: formatDateOnly(reading.date),
  };
}

function getDuplicateReadingMessage(slot?: GlucoseSlot): string {
  if (slot) {
    return `You already have an ${getSlotLabel(slot)} reading for this date.`;
  }

  return "A reading already exists for this date and slot.";
}

function isPrismaKnownError(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError;
}

export async function createReading(
  userId: string,
  input: CreateReadingInput,
): Promise<ReadingResponse> {
  try {
    const reading = await prisma.glucoseReading.create({
      data: {
        userId,
        date: toUtcDateOnly(input.date),
        slot: input.slot,
        value: input.value,
      },
      select: READING_SELECT,
    });

    return toReadingResponse(reading);
  } catch (error) {
    if (isPrismaKnownError(error) && error.code === "P2002") {
      throw new ApiError(409, getDuplicateReadingMessage(input.slot));
    }

    throw error;
  }
}

export async function listReadings(
  userId: string,
  query: ListReadingsQuery,
): Promise<PaginatedReadingsResponse> {
  const where: Prisma.GlucoseReadingWhereInput = {
    userId,
    ...(query.from || query.to
      ? {
          date: {
            ...(query.from ? { gte: toUtcDateOnly(query.from) } : {}),
            ...(query.to ? { lte: toUtcDateOnly(query.to) } : {}),
          },
        }
      : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [total, readings] = await Promise.all([
    prisma.glucoseReading.count({ where }),
    prisma.glucoseReading.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      skip,
      take: query.limit,
      select: READING_SELECT,
    }),
  ]);

  return {
    readings: readings.map(toReadingResponse),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function getReadingById(
  userId: string,
  readingId: string,
): Promise<ReadingResponse> {
  const reading = await prisma.glucoseReading.findUnique({
    where: {
      id: readingId,
      userId,
    },
    select: READING_SELECT,
  });

  if (!reading) {
    throw new ApiError(404, "Reading not found.");
  }

  return toReadingResponse(reading);
}

export async function updateReading(
  userId: string,
  readingId: string,
  input: UpdateReadingInput,
): Promise<ReadingResponse> {
  try {
    const reading = await prisma.glucoseReading.update({
      where: {
        id: readingId,
        userId,
      },
      data: {
        ...(input.date !== undefined
          ? { date: toUtcDateOnly(input.date) }
          : {}),
        ...(input.slot !== undefined ? { slot: input.slot } : {}),
        ...(input.value !== undefined ? { value: input.value } : {}),
      },
      select: READING_SELECT,
    });

    return toReadingResponse(reading);
  } catch (error) {
    if (isPrismaKnownError(error) && error.code === "P2025") {
      throw new ApiError(404, "Reading not found.");
    }

    if (isPrismaKnownError(error) && error.code === "P2002") {
      throw new ApiError(409, getDuplicateReadingMessage(input.slot));
    }

    throw error;
  }
}

export async function deleteReading(
  userId: string,
  readingId: string,
): Promise<void> {
  try {
    await prisma.glucoseReading.delete({
      where: {
        id: readingId,
        userId,
      },
    });
  } catch (error) {
    if (isPrismaKnownError(error) && error.code === "P2025") {
      throw new ApiError(404, "Reading not found.");
    }

    throw error;
  }
}
