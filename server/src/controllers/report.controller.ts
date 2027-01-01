import type { Request, Response } from "express";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validate } from "../utils/validate.js";
import * as reportService from "../services/report.service.js";
import { reportQuerySchema } from "../validators/report.validator.js";

function getAuthenticatedUserId(req: Request): string {
  const userId = (req as Request & { user?: { id: string } }).user?.id;
  if (!userId) {
    throw new ApiError(401, "Unauthorized.");
  }

  return userId;
}

export const getDailyReport = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const { date } = validate(reportQuerySchema, req.query);

    const report = await reportService.getDailyReport(userId, date);

    return res
      .status(200)
      .json(new ApiResponse(200, "Daily report fetched successfully.", report));
  },
);

export const getMonthToDateReport = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const { date } = validate(reportQuerySchema, req.query);

    const report = await reportService.getMonthToDateReport(userId, date);

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Month-to-date report fetched successfully.",
          report,
        ),
      );
  },
);

export const getMonthlyReport = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const { date } = validate(reportQuerySchema, req.query);

    const report = await reportService.getMonthlyReport(userId, date);

    return res
      .status(200)
      .json(
        new ApiResponse(200, "Monthly report fetched successfully.", report),
      );
  },
);
