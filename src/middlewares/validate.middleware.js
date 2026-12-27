
import { ApiError } from "../utils/ApiError.js";

export const validate = (schema, property = "body") => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(
        (detail) => detail.message
      );

      return next(
        new ApiError(400, "Validation failed", errors)
      );
    }

    // Replace request data with validated data
    req[property] = value;

    next();
  };
};
