
import { Wishlist } from "../models/Wishlist.model.js";
import { Product } from "../models/Product.model.js";
import { ApiError } from "../utils/ApiError.js";

// 1. Get user's wishlist
export const getWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ userId })
    .populate("productIds");

  if (!wishlist) {
    wishlist = await Wishlist.create({
      userId,
      productIds: []
    });
  }

  return wishlist;
};

// 2. Toggle product in wishlist
export const toggleWishlist = async (userId, productId) => {
  // Check whether product exists
  const product = await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  // Create wishlist if it does not exist
  await Wishlist.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId, productIds: [] } },
    { upsert: true, new: true }
  );

  // If product exists, remove it
  const removedWishlist = await Wishlist.findOneAndUpdate(
    {
      userId,
      productIds: productId
    },
    {
      $pull: { productIds: productId }
    },
    { new: true }
  );

  if (removedWishlist) {
    return await removedWishlist.populate("productIds");
  }

  // Otherwise, add product to wishlist
  const updatedWishlist = await Wishlist.findOneAndUpdate(
    {
      userId,
      productIds: { $ne: productId }
    },
    {
      $addToSet: { productIds: productId }
    },
    { new: true }
  );

  if (!updatedWishlist) {
    throw new ApiError(500, "Unable to update wishlist");
  }

  return await updatedWishlist.populate("productIds");
};

// 3. Remove product from wishlist
export const removeFromWishlist = async (userId, productId) => {
  const wishlist = await Wishlist.findOneAndUpdate(
    {
      userId,
      productIds: productId
    },
    {
      $pull: { productIds: productId }
    },
    { new: true }
  );

  if (!wishlist) {
    throw new ApiError(404, "Product not found in wishlist");
  }

  return await wishlist.populate("productIds");
};

// 4. Clear entire wishlist
export const clearWishlist = async (userId) => {
  const wishlist = await Wishlist.findOneAndUpdate(
    { userId },
    { $set: { productIds: [] } },
    { new: true }
  );

  if (!wishlist) {
    throw new ApiError(404, "Wishlist not found");
  }

  return wishlist;
};
