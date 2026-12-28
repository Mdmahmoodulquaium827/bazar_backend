
import Joi from "joi";

// Validate adding a product to cart
export const addCartItemSchema = {
  body: Joi.object({
    productId: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required(),

    quantity: Joi.number()
      .integer()
      .min(1)
      .default(1),

    size: Joi.string()
      .valid("Small", "Medium", "Large", "Extra Large")
      .default("Small")
  })
};

// Validate updating cart item quantity
export const updateCartQtySchema = {
  params: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
  }),

  body: Joi.object({
    quantity: Joi.number()
      .integer()
      .min(1)
      .required()
  })
};

// Validate cart item ID
export const cartItemIdSchema = {
  params: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
  })
};

// Validate wishlist/cart product ID
export const productIdSchema = {
  body: Joi.object({
    productId: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
  })
};
