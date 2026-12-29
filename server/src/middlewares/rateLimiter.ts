import type { Request, Response, NextFunction } from "express";
import { rateLimit } from "express-rate-limit";
import logger from "../lib/logger.js";

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    status: 429,
    message: "Too many requests from this IP, please try again later.",
  },
});

const createLimiter = (
  max: number,
  message = "Too many attempts. Please try again later.",
) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    handler: (req: Request, res: Response, next: NextFunction, options) => {
      logger.warn(
        { ip: req.ip ?? "unknown", route: req.originalUrl },
        "Rate limit exceeded",
      );

      return res.status(options.statusCode).json({
        status: options.statusCode,
        message: message,
      });
    },
  });

export const loginLimiter = createLimiter(5);
export const registerLimiter = createLimiter(10);
