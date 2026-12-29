import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../utils/ApiError.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function requireTrustedOrigin(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    return next();
  }

  const origin = req.headers.origin;

  // Non-browser clients (curl/server-to-server) may not send Origin.
  if (!origin) {
    return next();
  }

  const trustedOrigin = process.env.CORS_ORIGIN?.trim();

  if (!trustedOrigin || origin !== trustedOrigin) {
    return next(new ApiError(403, "Forbidden origin."));
  }

  return next();
}
