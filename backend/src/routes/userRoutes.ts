
import { Router } from "express";

import {
  getProfile,
  updateProfile,
  changePassword,
  uploadProfileImage,
  deleteAccount,
} from "../controllers/userController";

import { requireAuth } from "../middleware/authMiddleware";
import uploadProfileImageMiddleware from "../middleware/uploadProfileImage";

const router = Router();

router.use(requireAuth);

router.get("/profile", getProfile);
router.patch("/profile", updateProfile);
router.patch("/change-password", changePassword);

router.post(
  "/profile-image",
  uploadProfileImageMiddleware.single("profileImage"),
  uploadProfileImage
);

router.delete("/account", deleteAccount);

export default router;
