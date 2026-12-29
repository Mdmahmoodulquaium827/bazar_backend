
import { Router } from "express";

import {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
} from "../controllers/product.controller.js";

import {
  listProductsSchema,
  createProductSchema,
  updateProductSchema,
  objectIdParamSchema
} from "../validations/product.validation.js";

import { requireAuth, requireAdmin } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { cache } from "../middlewares/cache.middleware.js";

import {
  productListCacheKey,
  productItemCacheKey
} from "../utils/cache.util.js";

const router = Router();

// GET all products
router.get(
  "/",
  validate(listProductsSchema),
  cache(productListCacheKey, 300),
  getAllProducts
);

// GET single product
router.get(
  "/:id",
  validate(objectIdParamSchema),
  cache(productItemCacheKey, 600),
  getProductById
);

// CREATE product (Admin only)
router.post(
  "/",
  requireAuth,
  requireAdmin,
  validate(createProductSchema),
  createProduct
);

// UPDATE product (Admin only)
router.patch(
  "/:id",
  requireAuth,
  requireAdmin,
  validate({
    ...updateProductSchema,
    ...objectIdParamSchema
  }),
  updateProduct
);

// DELETE product (Admin only)
router.delete(
  "/:id",
  requireAuth,
  requireAdmin,
  validate(objectIdParamSchema),
  deleteProduct
);

export default router;
