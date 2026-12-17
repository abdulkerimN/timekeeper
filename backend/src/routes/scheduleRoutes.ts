
import { Router } from "express";

import { requireAuth } from "../middleware/authMiddleware";

import {
  createScheduleController,
  getSchedulesController,
  getScheduleController,
  updateScheduleController,
  deleteScheduleController,
} from "../controllers/scheduleController";

const router = Router();

// All schedule routes require authentication.
router.use(requireAuth);

router.post("/", createScheduleController);
router.get("/", getSchedulesController);
router.get("/:id", getScheduleController);
router.patch("/:id", updateScheduleController);
router.delete("/:id", deleteScheduleController);

export default router;
