import Joi from "joi";

// Validate toggling a product in the wishlist
export const toggleWishlistSchema = {
  body: Joi.object({
    productId: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required(),
  }),
};
