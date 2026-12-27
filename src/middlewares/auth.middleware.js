
import { ApiError } from "../utils/ApiError.js";
import { adminAuth } from "../config/firebaseAdmin.js";

// Verify user authentication
export const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Authentication token is required");
    }

    const token = authHeader.split(" ")[1];

    // Verify Firebase ID token
    const decodedToken = await adminAuth.verifyIdToken(token);

    // Store authenticated user information
    req.user = decodedToken;

    next();
  } catch (error) {
    if (error instanceof ApiError) {
      return next(error);
    }

    return next(
      new ApiError(401, "Invalid or expired authentication token")
    );
  }
};

// Check whether the authenticated user is an admin
export const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, "Authentication required"));
  }

  if (req.user.role !== "admin") {
    return next(
      new ApiError(403, "Access denied. Admin permission required")
    );
  }

  next();
};
