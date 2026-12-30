import { Router } from "express";
import {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
} from "../controllers/report.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(requireAuth);

router.get("/daily", getDailyReport);
router.get("/month-to-date", getMonthToDateReport);
router.get("/monthly", getMonthlyReport);

export default router;
