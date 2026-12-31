import { Router } from "express";
import {
  requireAuth,
  requirePanelAccess,
  requirePolicy,
} from "../middlewares/auth.middleware.js";
import {
  canAccessStaffPage,
  canViewAnalytics,
  canViewAuditLogs,
} from "../policies/abac.policy.js";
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

// First-admin bootstrap routes (accessible before a Super Admin exists)
router.get("/bootstrap-status", adminController.getBootstrapStatus);
router.post("/bootstrap", adminController.bootstrapFirstAdmin);

// New staff/employee access request (accessible while waiting for approval)
router.post("/access-request", adminController.requestAccess);

// All panel routes below require approved Employee+ role
router.use(requirePanelAccess);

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

// Customers / user profiles (ABAC visibility filtered strictly in service)
router.get("/customers", adminController.getCustomers);
router.get(
  "/customers/:id",
  validate(objectIdParamSchema),
  adminController.getUserById
);

// Support inbox
router.get("/messages", adminController.getMessages);
router.patch(
  "/messages/:id",
  validate(objectIdParamSchema),
  adminController.updateMessageStatus
);

// Staff & role management (Super Admin & Sub Admin only)
router.get(
  "/staff",
  requirePolicy(
    canAccessStaffPage,
    "Only Super Admin and Sub Admin can manage staff and roles"
  ),
  adminController.getStaff
);
router.get(
  "/access-requests",
  requirePolicy(
    canAccessStaffPage,
    "Only Super Admin and Sub Admin can view access requests"
  ),
  adminController.getAccessRequests
);
router.post(
  "/access-requests/:id/approve",
  requirePolicy(
    canAccessStaffPage,
    "Only Super Admin and Sub Admin can approve access requests"
  ),
  validate(objectIdParamSchema),
  adminController.approveAccessRequest
);
router.post(
  "/access-requests/:id/reject",
  requirePolicy(
    canAccessStaffPage,
    "Only Super Admin and Sub Admin can decline access requests"
  ),
  validate(objectIdParamSchema),
  adminController.rejectAccessRequest
);
router.patch(
  "/customers/:id/role",
  requirePolicy(
    canAccessStaffPage,
    "Only Super Admin and Sub Admin can promote, demote, or remove positions"
  ),
  validate(objectIdParamSchema),
  adminController.updateUserRole
);

// Analytics (Super Admin & Sub Admin only)
router.get(
  "/analytics",
  requirePolicy(
    canViewAnalytics,
    "Only Super Admin and Sub Admin can access analytics"
  ),
  adminController.getAnalytics
);

// Audit logs (Super Admin & Sub Admin only; Sub Admin cannot see Super Admin actions)
router.get(
  "/audit",
  requirePolicy(
    canViewAuditLogs,
    "Only Super Admin and Sub Admin can view audit logs"
  ),
  adminController.getAuditLogs
);

export default router;
