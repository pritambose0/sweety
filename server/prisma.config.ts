import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Fallback keeps `prisma generate` working in CI/build environments
    // where DATABASE_URL is not injected. Real commands (migrate/dev/start)
    // should provide a valid DATABASE_URL.
    url:
      process.env.DATABASE_URL ??
      "postgresql://postgres:postgres@localhost:5432/sweety",
    // Optional: isolated shadow DB for `prisma migrate dev` (never production).
    // Use a direct (non-pooled) connection string when possible.
    ...(process.env.SHADOW_DATABASE_URL
      ? { shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL }
      : {}),
  },
});
