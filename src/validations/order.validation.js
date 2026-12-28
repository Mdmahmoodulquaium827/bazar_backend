
import Joi from "joi";

// Validate order creation
export const createOrderSchema = {
  body: Joi.object({
    shipping: Joi.object({
      fullName: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required(),

      phone: Joi.string()
        .pattern(/^01[3-9]\d{8}$/)
        .required(),

      address: Joi.string()
        .trim()
        .min(5)
        .max(300)
        .required(),

      city: Joi.string()
        .trim()
        .min(2)
        .max(60)
        .required()
    }).required(),

    paymentMethod: Joi.string()
      .valid("cod", "card")
      .required()
  })
};

// Validate order ID in URL parameters
export const orderIdParamSchema = {
  params: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
  })
};
