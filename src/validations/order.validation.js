import Joi from "joi";

// Validate order creation
export const createOrderSchema = {
  body: Joi.object({
    shipping: Joi.object({
      fullName: Joi.string().trim().min(2).max(100).required(),

      phone: Joi.string()
        .pattern(/^01[3-9]\d{8}$/)
        .required(),

      address: Joi.string().trim().min(5).max(300).required(),

      city: Joi.string().trim().min(2).max(60).required(),
    }).required(),

    paymentMethod: Joi.string().valid("cod", "card").required(),
  }),
};

// Validate order creation from Admin Sadmin panel
export const adminCreateOrderSchema = {
  body: Joi.object({
    userId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
    customerEmail: Joi.string().trim().email(),
    items: Joi.array()
      .items(
        Joi.object({
          productId: Joi.string()
            .pattern(/^[0-9a-fA-F]{24}$/)
            .required(),
          quantity: Joi.number().integer().min(1).required(),
          size: Joi.string()
            .valid("Small", "Medium", "Large", "Extra Large")
            .default("Small"),
        })
      )
      .min(1)
      .required(),
    shipping: Joi.object({
      fullName: Joi.string().trim().min(2).max(100).required(),
      phone: Joi.string().trim().min(6).max(20).required(),
      address: Joi.string().trim().min(3).max(300).required(),
      city: Joi.string().trim().min(2).max(60).required(),
    }).required(),
    paymentMethod: Joi.string().valid("cod", "card").default("cod"),
    status: Joi.string()
      .valid("confirmed", "shipping", "delivered", "cancelled")
      .default("confirmed"),
  }),
};

// Validate order status update
export const updateOrderStatusSchema = {
  params: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required(),
  }),
  body: Joi.object({
    status: Joi.string()
      .valid("confirmed", "shipping", "delivered", "cancelled")
      .required(),
  }),
};

// Validate order ID in URL parameters
export const orderIdParamSchema = {
  params: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required(),
  }),
};

// Alias expected by order.routes.js
export const orderIdSchema = orderIdParamSchema;
