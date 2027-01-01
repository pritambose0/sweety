import type { SafeUser } from "../services/auth.service.js";

declare global {
  namespace Express {
    interface Request {
      user?: SafeUser;
    }
  }
}

declare module "express" {
  interface Request {
    user?: SafeUser;
  }
}

declare module "express-serve-static-core" {
  interface Request {
    user?: SafeUser;
  }
}

export {};
