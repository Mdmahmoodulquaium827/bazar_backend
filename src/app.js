import express from "express";
import cors from "cors";
import helmet from "helmet";

import apiRoutes from "./routes/index.js";
import { apiLimiter } from "./middlewares/rateLimit.middleware.js";
import { notFound, errorHandler } from "./middlewares/error.middleware.js";

// Create Express application
const app = express();

const defaultOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
];

const extraOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = new Set([...defaultOrigins, ...extraOrigins]);

// 1. Security middleware
app.use(helmet());

// 2. Configure CORS for both storefront (5173) and Sadmin (5174)
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    credentials: true,
  })
);

// 3. Parse incoming JSON data
app.use(express.json({ limit: "2mb" }));

// 4. Parse URL-encoded data
app.use(express.urlencoded({ extended: true }));

// 5. Rate limiting
app.use("/api", apiLimiter);

// 6. Welcome route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to BAZAR Backend API!",
  });
});

// 7. Health check route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is healthy",
    timestamp: new Date().toISOString(),
  });
});

// 8. Mount API routes
app.use("/api", apiRoutes);

// 9. 404 & Error handlers
app.use(notFound);
app.use(errorHandler);

// Export Express application
export default app;
