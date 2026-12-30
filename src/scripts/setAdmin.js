import mongoose from "mongoose";
import config from "../config/env.js";
import { User } from "../models/User.model.js";

const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
  console.error("Usage: npm run make-admin -- user@example.com");
  process.exit(1);
}

const run = async () => {
  try {
    await mongoose.connect(config.MONGODB_URI);
    const user = await User.findOneAndUpdate(
      { email },
      { role: "admin" },
      { new: true }
    );

    if (!user) {
      console.error(`No user found with email: ${email}`);
      console.error("Sign in once on the storefront or Sadmin app first, then run this command again.");
      process.exitCode = 1;
    } else {
      console.log(`Promoted ${user.email} (${user.name}) to admin!`);
    }
  } catch (error) {
    console.error("Failed to promote user:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
