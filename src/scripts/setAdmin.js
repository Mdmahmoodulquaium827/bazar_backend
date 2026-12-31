import mongoose from "mongoose";
import config from "../config/env.js";
import { User } from "../models/User.model.js";
import { ROLES, VALID_ROLES } from "../policies/abac.policy.js";

const email = process.argv[2]?.trim().toLowerCase();
const requestedRole = (process.argv[3] || ROLES.SUPER_ADMIN)
  .trim()
  .toLowerCase();

if (!email) {
  console.error(
    `Usage: npm run make-admin -- user@example.com [${VALID_ROLES.join("|")}]`
  );
  process.exit(1);
}

if (!VALID_ROLES.includes(requestedRole)) {
  console.error(
    `Invalid role "${requestedRole}". Allowed: ${VALID_ROLES.join(", ")}`
  );
  process.exit(1);
}

const run = async () => {
  try {
    await mongoose.connect(config.MONGODB_URI);
    const user = await User.findOneAndUpdate(
      { email },
      { role: requestedRole },
      { new: true }
    );

    if (!user) {
      console.error(`No user found with email: ${email}`);
      console.error(
        "Sign in once on the storefront or Sadmin app first, then run this command again."
      );
      process.exitCode = 1;
    } else {
      console.log(`Updated ${user.email} (${user.name}) to ${user.role}!`);
    }
  } catch (error) {
    console.error("Failed to update user role:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
