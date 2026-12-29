import "dotenv/config";
import app from "./app.js";
import connectDB from "./lib/connectDB.js";
import prisma from "./lib/prisma.js";
import logger from "./lib/logger.js";
import { validateAuthConfig } from "./utils/jwt.js";

const PORT = Number(process.env.PORT) || 8000;

async function startServer(): Promise<void> {
  try {
    validateAuthConfig();
    await connectDB();

    const server = app.listen(PORT, () => {
      logger.info({ port: PORT }, "Server started");
    });

    const shutdown = async (signal: string): Promise<void> => {
      logger.info({ signal }, "Shutdown signal received");

      server.close(() => {
        void (async () => {
          try {
            await prisma.$disconnect();
            logger.info("Database disconnected");
            process.exit(0);
          } catch (error) {
            const message =
              error instanceof Error ? error.message : "Unknown error";
            logger.error({ err: message }, "Error during database disconnect");
            process.exit(1);
          }
        })();
      });
    };

    process.on("SIGINT", () => {
      void shutdown("SIGINT");
    });

    process.on("SIGTERM", () => {
      void shutdown("SIGTERM");
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    logger.error({ err: message }, "Failed to start server");

    try {
      await prisma.$disconnect();
    } catch {
      // Ignore disconnect errors during startup failure
    }

    process.exit(1);
  }
}

void startServer();
