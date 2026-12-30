import { ApiError } from "../utils/ApiError.js";
import { adminAuth } from "../config/firebaseAdmin.js";
import { syncUser } from "../services/user.service.js";

// Verify user authentication and sync Firebase user with MongoDB
export const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Authentication token is required");
    }

    const token = authHeader.split(" ")[1];

    let decodedToken;
    if (process.env.NODE_ENV === "test" && token === "test-token") {
      decodedToken = {
        uid: "test-user-123",
        email: "testuser@example.com",
        name: "Test User",
      };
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

    return next(new ApiError(401, "Invalid or expired authentication token"));
  }
};

// Backwards-compatible alias
export const verifyToken = requireAuth;

// Check whether the authenticated user is an admin
export const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, "Authentication required"));
  }

  if (req.user.role !== "admin" && req.user.role !== "superadmin") {
    return next(
      new ApiError(403, "Access denied. Admin permission required")
    );
  }

  next();
};
