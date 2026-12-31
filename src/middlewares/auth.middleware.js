import { ApiError } from "../utils/ApiError.js";
import { adminAuth } from "../config/firebaseAdmin.js";
import { syncUser } from "../services/user.service.js";
import {
  canAccessAdminPanel,
  canManageProducts,
} from "../policies/abac.policy.js";

const TEST_TOKENS = {
  "test-token": {
    uid: "test-user-123",
    email: "testuser@example.com",
    name: "Test User",
  },
  "test-token-super": {
    uid: "test-super-uid",
    email: "super@example.com",
    name: "Super Admin",
  },
  "test-token-sub": {
    uid: "test-sub-uid",
    email: "sub@example.com",
    name: "Sub Admin One",
  },
  "test-token-sub2": {
    uid: "test-sub2-uid",
    email: "sub2@example.com",
    name: "Sub Admin Two",
  },
  "test-token-manager": {
    uid: "test-manager-uid",
    email: "manager@example.com",
    name: "Manager User",
  },
  "test-token-staff": {
    uid: "test-staff-uid",
    email: "staff@example.com",
    name: "Staff One",
  },
  "test-token-staff2": {
    uid: "test-staff2-uid",
    email: "staff2@example.com",
    name: "Staff Two",
  },
  "test-token-employee": {
    uid: "test-employee-uid",
    email: "employee@example.com",
    name: "Employee One",
  },
  "test-token-customer": {
    uid: "test-customer-uid",
    email: "customer@example.com",
    name: "Customer One",
  },
};

// Verify user authentication and sync Firebase user with MongoDB
export const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Authentication token is required");
    }

    const token = authHeader.split(" ")[1];

    let decodedToken;
    if (process.env.NODE_ENV === "test" && TEST_TOKENS[token]) {
      decodedToken = TEST_TOKENS[token];
    } else {
      decodedToken = await adminAuth.verifyIdToken(token);
    }

    const dbUser = await syncUser(decodedToken);

    req.firebaseUser = decodedToken;
    req.user = dbUser;

    next();
  } catch (error) {
    if (error instanceof ApiError) {
      return next(error);
    }

    console.error("[Auth] Token/sync error:", error.message);
    return next(new ApiError(401, "Invalid or expired authentication token"));
  }
};

// Backwards-compatible alias
export const verifyToken = requireAuth;

// Allow any internal role (employee -> super_admin) into Sadmin panel APIs
export const requirePanelAccess = (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, "Authentication required"));
  }

  if (!canAccessAdminPanel(req.user)) {
    return next(
      new ApiError(403, "Access denied. Staff or Admin position required")
    );
  }

  next();
};

// Generic ABAC policy guard middleware
export const requirePolicy = (policyFn, message = "Access denied") => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required"));
    }

    if (!policyFn(req.user)) {
      return next(new ApiError(403, message));
    }

    next();
  };
};

// Product/Admin mutations guard (Super Admin & Sub Admin only)
export const requireAdmin = requirePolicy(
  canManageProducts,
  "Access denied. Super Admin or Sub Admin permission required"
);
