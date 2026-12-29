
import Joi from "joi";

// Validate contact form submission
export const createContactSchema = {
  body: Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(100)
      .required(),

    email: Joi.string()
      .trim()
      .email()
      .max(150)
      .required(),

    message: Joi.string()
      .trim()
      .min(10)
      .max(1000)
      .required()
  })
};
