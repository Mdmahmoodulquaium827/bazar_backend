
import { Router } from "express";

import {
  getWishlist,
  toggleWishlist
} from "../controllers/wishlist.controller.js";

import {
  toggleWishlistSchema
} from "../validations/wishlist.validation.js";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

const router = Router();

// All wishlist routes require authentication
router.use(requireAuth);

// GET customer's wishlist
router.get("/", getWishlist);

// ADD or REMOVE product from wishlist
router.post(
  "/toggle",
  validate(toggleWishlistSchema),
  toggleWishlist
);

export default router;
