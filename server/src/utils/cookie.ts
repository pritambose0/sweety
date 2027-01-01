import type { CookieOptions, Response } from "express";
import { AUTH_TOKEN_TTL_MS } from "./jwt.js";

export const AUTH_COOKIE_NAME = "sweety_access_token";

function getSameSite(): CookieOptions["sameSite"] {
  const value = process.env.COOKIE_SAME_SITE?.trim().toLowerCase();
  if (value === "none" || value === "strict" || value === "lax") {
    return value;
  }
  return "lax";
}

const sameSite = getSameSite();

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" || sameSite === "none",
  sameSite,
  path: "/",
};

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: AUTH_TOKEN_TTL_MS,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, cookieOptions);
}
