import { ApiError } from "../utils/ApiError.js";

const applyValidatedProperty = (req, property, value) => {
  if (property === "query") {
    // Express 5 defines req.query as a read-only getter on the prototype
    req.validatedQuery = value;
    Object.defineProperty(req, "query", {
      value,
      writable: true,
      configurable: true,
      enumerable: true,
    });
  } else {
    req[property] = value;
  }
};

export const validate = (schema, property = "body") => {
  return (req, res, next) => {
    const isJoiSchema = typeof schema?.validate === "function";
    const schemaMap = isJoiSchema ? { [property]: schema } : schema || {};

    const allErrors = [];

    for (const [key, joiSchema] of Object.entries(schemaMap)) {
      if (!joiSchema || typeof joiSchema.validate !== "function") {
        continue;
      }

      const { error, value } = joiSchema.validate(req[key], {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        allErrors.push(...error.details.map((detail) => detail.message));
      } else {
        applyValidatedProperty(req, key, value);
      }
    }

    if (allErrors.length > 0) {
      return next(new ApiError(400, "Validation failed", allErrors));
    }

    next();
  };
};
