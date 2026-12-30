
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import Joi from "joi";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

// Define environment variable rules
const envSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid("development", "production", "test")
    .default("development"),

  PORT: Joi.number()
    .default(5000),

  MONGODB_URI: Joi.string()
    .required(),

  REDIS_URL: Joi.string()
    .default("redis://127.0.0.1:6379"),

  FIREBASE_PROJECT_ID: Joi.string().optional(),

  FIREBASE_CLIENT_EMAIL: Joi.string().optional(),

  FIREBASE_PRIVATE_KEY: Joi.string().optional()
}).unknown(true);

// Validate environment variables
const { error, value } = envSchema.validate(process.env, {
  abortEarly: false
});

if (error) {
  throw new Error(
    `Environment configuration error: ${error.message}`
  );
}

// Export validated configuration
const config = {
  NODE_ENV: value.NODE_ENV,
  PORT: value.PORT,
  MONGODB_URI: value.MONGODB_URI,
  REDIS_URL: value.REDIS_URL,
  FIREBASE_PROJECT_ID: value.FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL: value.FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY: value.FIREBASE_PRIVATE_KEY
};

export default config;
