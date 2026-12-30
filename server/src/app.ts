import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { errorHandler } from "./middlewares/errorHandler.middleware.js";
import { requireTrustedOrigin } from "./middlewares/origin.middleware.js";
import { apiLimiter } from "./middlewares/rateLimiter.js";
import authRoutes from "./routes/auth.routes.js";
import readingRoutes from "./routes/reading.routes.js";
import reportRoutes from "./routes/report.routes.js";
import { ApiError } from "./utils/ApiError.js";
const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true,
  }),
);
app.use(helmet());

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());

app.use("/api/v1", apiLimiter);
app.use("/api/v1", requireTrustedOrigin);

// Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/readings", readingRoutes);
app.use("/api/v1/reports", reportRoutes);

// Health check route
app.get("/health", (_, res) => {
  return res
    .status(200)
    .json({ status: "OK", timestamp: new Date().toISOString() });
});

// Catch-all route for non-existent paths (404)
app.use((req, _, next) => {
  next(new ApiError(404, `Route ${req.originalUrl} not found`));
});

app.use(errorHandler);

export default app;
