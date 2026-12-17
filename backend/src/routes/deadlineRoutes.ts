
import { Router } from "express";

import { requireAuth } from "../middleware/authMiddleware";

import {
  createDeadlineController,
  getDeadlinesController,
  getDeadlineController,
  updateDeadlineController,
  deleteDeadlineController,
} from "../controllers/deadlineController";

const router = Router();

router.use(requireAuth);

router.post("/", createDeadlineController);
router.get("/", getDeadlinesController);
router.get("/:id", getDeadlineController);
router.patch("/:id", updateDeadlineController);
router.delete("/:id", deleteDeadlineController);

export default router;
