import * as userService from "../services/user.service.js";
import {
  getPermissionsForUser,
  resolveUserRole,
} from "../policies/abac.policy.js";

function serializeUserWithPermissions(userDoc) {
  const obj =
    typeof userDoc.toObject === "function" ? userDoc.toObject() : { ...userDoc };
  const role = resolveUserRole(obj);
  return {
    ...obj,
    role,
    permissions: getPermissionsForUser({ ...obj, role }),
  };
}

export const getMyProfile = async (req, res, next) => {
  try {
    const user = await userService.getUserProfile(req.user._id);
    res.status(200).json({
      success: true,
      message: "Profile retrieved successfully",
      data: serializeUserWithPermissions(user),
    });
  } catch (error) {
    next(error);
  }
};

export const updateMyProfile = async (req, res, next) => {
  try {
    const user = await userService.updateUserProfile(req.user._id, req.body);
    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: serializeUserWithPermissions(user),
    });
  } catch (error) {
    next(error);
  }
};
