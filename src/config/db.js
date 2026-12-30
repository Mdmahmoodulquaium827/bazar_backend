
import mongoose from "mongoose";
import config from "./env.js";

const connectDB = async () => {
  try {
    // Check MongoDB connection URL
    if (!config.MONGODB_URI) {
      throw new Error("MONGODB_URI is not defined in .env file");
    }

    // Connect to MongoDB
    await mongoose.connect(config.MONGODB_URI);

    console.log("MongoDB connected successfully!");

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    throw error;
  }
};

export default connectDB;
