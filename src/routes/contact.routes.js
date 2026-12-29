
import { Router } from "express";

import {
  createContactMessage
} from "../controllers/contact.controller.js";

import {
  createContactSchema
} from "../validations/contact.validation.js";

import { validate } from "../middlewares/validate.middleware.js";
import { contactLimiter } from "../middlewares/rateLimit.middleware.js";

const router = Router();

// Submit a contact message
router.post(
  "/",
  contactLimiter,
  validate(createContactSchema),
  createContactMessage
);

export default router;
