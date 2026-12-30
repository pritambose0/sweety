import { Router } from "express";
import {
  createReading,
  deleteReading,
  getReadingById,
  listReadings,
  updateReading,
} from "../controllers/reading.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(requireAuth);

router.post("/", createReading);
router.get("/", listReadings);
router.get("/:id", getReadingById);
router.patch("/:id", updateReading);
router.delete("/:id", deleteReading);

export default router;
