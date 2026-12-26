import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

// Create Express application
const app = express();

// 1. Security middleware
app.use(helmet());

// 2. Configure CORS
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

// 3. Parse incoming JSON data
app.use(express.json());

// 4. Parse URL-encoded data
app.use(express.urlencoded({ extended: true }));

// 5. Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", limiter);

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
    message: "BAZAR Backend is running!",
  });
});

// 8. 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Export Express application
export default app;
