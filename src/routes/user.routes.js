
import { Router } from "express";

import {
  getMyProfile,
  updateMyProfile
} from "../controllers/user.controller.js";

import {
  updateUserSchema
} from "../validations/user.validation.js";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

const router = Router();

// All user routes require authentication
router.use(requireAuth);

// GET current user's profile
router.get("/me", getMyProfile);

// UPDATE current user's profile and preferences
router.patch(
  "/me",
  validate(updateUserSchema),
  updateMyProfile
);

export default router;
