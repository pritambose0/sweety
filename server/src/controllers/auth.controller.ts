import type { Request, Response } from "express";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { clearAuthCookie, setAuthCookie } from "../utils/cookie.js";
import { signAuthToken } from "../utils/jwt.js";
import { validate } from "../utils/validate.js";
import { loginSchema, registerSchema } from "../validators/auth.validator.js";
import * as authService from "../services/auth.service.js";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = validate(registerSchema, req.body);
  const user = await authService.register(input);
  const token = signAuthToken(user.id);

  setAuthCookie(res, token);

  return res
    .status(201)
    .json(new ApiResponse(201, "User registered successfully.", user));
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const input = validate(loginSchema, req.body);
  const user = await authService.login(input);
  const token = signAuthToken(user.id);

  setAuthCookie(res, token);

  return res
    .status(200)
    .json(new ApiResponse(200, "Logged in successfully.", user));
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  clearAuthCookie(res);

  return res
    .status(200)
    .json(new ApiResponse(200, "Logged out successfully."));
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = (req as Request & { user?: authService.SafeUser }).user;
  if (!user) {
    throw new ApiError(401, "Unauthorized.");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "User fetched successfully.", user));
});
