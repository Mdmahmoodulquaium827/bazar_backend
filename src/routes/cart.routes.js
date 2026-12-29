
import { Router } from "express";

import {
  getCart,
  addCartItem,
  updateCartQty,
  removeCartItem,
  clearCart
} from "../controllers/cart.controller.js";

import {
  addCartItemSchema,
  updateCartQtySchema,
  cartItemIdSchema
} from "../validations/cart.validation.js";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

const router = Router();

// All cart routes require authentication
router.use(requireAuth);

// GET customer's cart
router.get("/", getCart);

// ADD product to cart
router.post(
  "/items",
  validate(addCartItemSchema),
  addCartItem
);

// UPDATE cart item quantity
router.patch(
  "/items/:id",
  validate({
    ...updateCartQtySchema,
    ...cartItemIdSchema
  }),
  updateCartQty
);

// REMOVE item from cart
router.delete(
  "/items/:id",
  validate(cartItemIdSchema),
  removeCartItem
);

// CLEAR entire cart
router.delete("/", clearCart);

export default router;
