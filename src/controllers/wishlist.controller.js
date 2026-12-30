import * as wishlistService from "../services/wishlist.service.js";

export const getWishlist = async (req, res, next) => {
  try {
    const wishlist = await wishlistService.getWishlist(req.user._id);
    res.status(200).json({
      success: true,
      message: "Wishlist retrieved successfully",
      data: wishlist,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleWishlist = async (req, res, next) => {
  try {
    const wishlist = await wishlistService.toggleWishlist(
      req.user._id,
      req.body.productId
    );
    res.status(200).json({
      success: true,
      message: "Wishlist updated successfully",
      data: wishlist,
    });
  } catch (error) {
    next(error);
  }
};
