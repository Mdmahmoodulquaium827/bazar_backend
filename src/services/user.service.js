import { User } from "../models/User.model.js";
import { ApiError } from "../utils/ApiError.js";
import {
  ROLES,
  isSuperAdminEmail,
  resolveUserRole,
} from "../policies/abac.policy.js";

// 1. Synchronize Firebase user with MongoDB
export const syncUser = async (firebaseUser) => {
  const { uid, email, name } = firebaseUser;

  if (!uid || !email) {
    throw new ApiError(400, "Invalid Firebase user information");
  }

  const normalizedEmail = email.toLowerCase();
  const isPermanentSuperAdmin = isSuperAdminEmail(normalizedEmail);

  let user = await User.findOne({ firebaseUid: uid });

  if (!user) {
    user = await User.create({
      firebaseUid: uid,
      name: name || normalizedEmail.split("@")[0] || "Shopper",
      email: normalizedEmail,
      role: isPermanentSuperAdmin ? ROLES.SUPER_ADMIN : ROLES.CUSTOMER,
      sadminAccessStatus: isPermanentSuperAdmin ? "approved" : "none",
    });
  } else {
    let changed = false;

    if (user.email !== normalizedEmail) {
      user.email = normalizedEmail;
      changed = true;
    }

    if (name && (!user.name || user.name === "Shopper")) {
      user.name = name;
      changed = true;
    }

    if (
      isPermanentSuperAdmin &&
      (user.role !== ROLES.SUPER_ADMIN || user.sadminAccessStatus !== "approved")
    ) {
      user.role = ROLES.SUPER_ADMIN;
      user.sadminAccessStatus = "approved";
      changed = true;
    }

    if (changed) {
      await user.save();
    }
  }

  // Always enforce resolved role on the returned object
  user.role = resolveUserRole(user);

  return user;
};

// 2. Get customer profile
export const getUserProfile = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user;
};

// 3. Update customer profile and/or preferences in one call
export const updateUserProfile = async (userId, updateData) => {
  const allowedFields = ["name", "phone", "address"];
  const filteredData = {};

  for (const field of allowedFields) {
    if (updateData[field] !== undefined) {
      filteredData[field] = updateData[field];
    }
  }

  if (updateData.prefs && typeof updateData.prefs === "object") {
    const allowedPrefs = ["newsletter", "notifications", "darkMode"];
    for (const key of allowedPrefs) {
      if (updateData.prefs[key] !== undefined) {
        filteredData[`prefs.${key}`] = updateData.prefs[key];
      }
    }
  }

  if (Object.keys(filteredData).length === 0) {
    throw new ApiError(400, "No valid profile information provided");
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: filteredData },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user;
};

// 4. Update customer preferences
export const updateUserPreferences = async (userId, prefs) => {
  return updateUserProfile(userId, { prefs });
};
