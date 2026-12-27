
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

// Handle routes that do not exist
export const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};

// Central error handler
export const errorHandler = (err, req, res, next) => {
  let error = err;

  // Handle invalid MongoDB ObjectId
  if (err.name === "CastError") {
    error = new ApiError(400, "Invalid resource ID");
  }

  // Handle duplicate MongoDB records
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    error = new ApiError(409, `${field} already exists`);
  }

  // Handle Joi validation errors
  if (err.isJoi) {
    error = new ApiError(
      400,
      "Validation failed",
      err.details.map((item) => item.message)
    );
  }

  // Handle unexpected errors
  const statusCode = error.statusCode || 500;
  const message =
    statusCode === 500
      ? "Internal Server Error"
      : error.message;

  if (statusCode === 500) {
    console.error("[Server Error]:", err);
  }

  const response = new ApiResponse(
    statusCode,
    message,
    null,
    error.errors?.length ? error.errors : null
  );

  res.status(statusCode).json(response);
};
