import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AUTH_COOKIE_NAME } from "../utils/cookie.js";
import { verifyAuthToken } from "../utils/jwt.js";
import { getUserById } from "../services/auth.service.js";

export const requireAuth = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = req.cookies?.[AUTH_COOKIE_NAME];

    if (typeof token !== "string" || token.trim().length === 0) {
      throw new ApiError(401, "Unauthorized.");
    }

    let payload: { sub: string };

    try {
      payload = verifyAuthToken(token);
    } catch {
      throw new ApiError(401, "Unauthorized.");
    }

    const user = await getUserById(payload.sub);

    if (!user) {
      throw new ApiError(401, "Unauthorized.");
    }

    req.user = user;
    next();
  },
);
