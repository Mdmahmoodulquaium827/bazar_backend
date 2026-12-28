
import { User } from "../models/User.model.js";
import { ApiError } from "../utils/ApiError.js";

// 1. Synchronize Firebase user with MongoDB
export const syncUser = async (firebaseUser) => {
  const { uid, email, name } = firebaseUser;

  if (!uid || !email) {
    throw new ApiError(400, "Invalid Firebase user information");
  }

  let user = await User.findOne({ firebaseUid: uid });

  if (!user) {
    user = await User.create({
      firebaseUid: uid,
      name: name || "Shopper",
      email: email.toLowerCase(),
      role: "customer"
    });
  } else {
    // Update basic information from Firebase
    user.email = email.toLowerCase();

    if (name) {
      user.name = name;
    }

    await user.save();
  }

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

// 3. Update customer profile
export const updateUserProfile = async (userId, updateData) => {
  const allowedFields = ["name", "phone", "address"];

  const filteredData = {};

  for (const field of allowedFields) {
    if (updateData[field] !== undefined) {
      filteredData[field] = updateData[field];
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
      runValidators: true
    }
  );

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user;
};

// 4. Update customer preferences
export const updateUserPreferences = async (userId, prefs) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { prefs } },
    {
      new: true,
      runValidators: true
    }
  );

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user;
};
