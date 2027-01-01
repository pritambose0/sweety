import type { Request, Response } from "express";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validate } from "../utils/validate.js";
import * as readingService from "../services/reading.service.js";
import {
  createReadingSchema,
  listReadingsQuerySchema,
  readingIdParamSchema,
  updateReadingSchema,
} from "../validators/reading.validator.js";

function getAuthenticatedUserId(req: Request): string {
  const userId = (req as Request & { user?: { id: string } }).user?.id;
  if (!userId) {
    throw new ApiError(401, "Unauthorized.");
  }

  return userId;
}

export const createReading = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const input = validate(createReadingSchema, req.body);

    const reading = await readingService.createReading(userId, input);

    return res
      .status(201)
      .json(new ApiResponse(201, "Reading created successfully.", reading));
  },
);

export const listReadings = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const query = validate(listReadingsQuerySchema, req.query);

    const result = await readingService.listReadings(userId, query);

    return res
      .status(200)
      .json(new ApiResponse(200, "Readings fetched successfully.", result));
  },
);

export const getReadingById = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const { id } = validate(readingIdParamSchema, req.params);

    const reading = await readingService.getReadingById(userId, id);

    return res
      .status(200)
      .json(new ApiResponse(200, "Reading fetched successfully.", reading));
  },
);

export const updateReading = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const { id } = validate(readingIdParamSchema, req.params);
    const input = validate(updateReadingSchema, req.body);

    const reading = await readingService.updateReading(userId, id, input);

    return res
      .status(200)
      .json(new ApiResponse(200, "Reading updated successfully.", reading));
  },
);

export const deleteReading = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const { id } = validate(readingIdParamSchema, req.params);

    await readingService.deleteReading(userId, id);

    return res
      .status(200)
      .json(new ApiResponse(200, "Reading deleted successfully."));
  },
);
