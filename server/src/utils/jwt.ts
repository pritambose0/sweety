import jwt, { type JwtPayload } from "jsonwebtoken";

export const AUTH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const AUTH_TOKEN_TTL_SECONDS = Math.floor(AUTH_TOKEN_TTL_MS / 1000);
const JWT_ALGORITHM = "HS256" as const;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface AuthTokenPayload {
  sub: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();

  if (!secret) {
    throw new Error("JWT_SECRET is not defined in environment variables");
  }

  if (secret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long");
  }

  return secret;
}

export function validateAuthConfig(): void {
  getJwtSecret();
}

export function signAuthToken(userId: string): string {
  return jwt.sign({}, getJwtSecret(), {
    subject: userId,
    algorithm: JWT_ALGORITHM,
    expiresIn: AUTH_TOKEN_TTL_SECONDS,
  });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, getJwtSecret(), {
    algorithms: [JWT_ALGORITHM],
  });

  if (typeof decoded !== "object" || decoded === null) {
    throw new Error("Invalid authentication token payload");
  }

  const sub = (decoded as JwtPayload).sub;

  if (typeof sub !== "string" || !UUID_REGEX.test(sub)) {
    throw new Error("Invalid authentication token subject");
  }

  return { sub };
}
