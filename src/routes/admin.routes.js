import { Router } from "express";
import { requireAuth, requireAdmin } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  adminCreateOrderSchema,
  updateOrderStatusSchema,
  orderIdParamSchema,
} from "../validations/order.validation.js";
import { objectIdParamSchema } from "../validations/product.validation.js";
import * as adminController from "../controllers/admin.controller.js";

const router = Router();

// All admin routes require authentication
router.use(requireAuth);

// First-admin bootstrap routes (accessible before an admin exists)
router.get("/bootstrap-status", adminController.getBootstrapStatus);
router.post("/bootstrap", adminController.bootstrapFirstAdmin);

// Protected admin-only routes
router.use(requireAdmin);

router.get("/overview", adminController.getOverview);

router.get("/orders", adminController.getOrders);
router.post(
  "/orders",
  validate(adminCreateOrderSchema),
  adminController.createOrder
);
router.get(
  "/orders/:id",
  validate(orderIdParamSchema),
  adminController.getOrderById
);
router.patch(
  "/orders/:id/status",
  validate(updateOrderStatusSchema),
  adminController.updateOrderStatus
);

router.get("/customers", adminController.getCustomers);
router.patch(
  "/customers/:id/role",
  validate(objectIdParamSchema),
  adminController.updateUserRole
);

router.get("/messages", adminController.getMessages);
router.patch(
  "/messages/:id",
  validate(objectIdParamSchema),
  adminController.updateMessageStatus
);

router.get("/analytics", adminController.getAnalytics);
router.get("/audit", adminController.getAuditLogs);

export default router;
