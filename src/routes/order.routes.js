
import { Router } from "express";

import {
  createOrder,
  getMyOrders,
  getOrderById
} from "../controllers/order.controller.js";

import {
  createOrderSchema,
  orderIdSchema
} from "../validations/order.validation.js";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

const router = Router();

// All order routes require authentication
router.use(requireAuth);

// CREATE new order
router.post(
  "/",
  validate(createOrderSchema),
  createOrder
);

// GET customer's order history
router.get(
  "/my",
  getMyOrders
);

// GET specific order by ID
router.get(
  "/:id",
  validate(orderIdSchema),
  getOrderById
);

export default router;
