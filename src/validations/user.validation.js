
import Joi from "joi";

// Validate user profile update
export const updateUserSchema = {
  body: Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(100),

    phone: Joi.string()
      .pattern(/^01[3-9]\d{8}$/),

    address: Joi.string()
      .trim()
      .min(5)
      .max(300),

    prefs: Joi.object({
      newsletter: Joi.boolean(),

      notifications: Joi.boolean(),

      darkMode: Joi.boolean()
    })
  }).min(1)
};
