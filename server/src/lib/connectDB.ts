import prisma from "./prisma.js";
import logger from "./logger.js";

async function connectDB(): Promise<void> {
  try {
    await prisma.$connect();
    logger.info("Database connected");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    logger.error({ err: message }, "Database connection failed");
    throw new Error("Database connection failed");
  }
}

export default connectDB;
