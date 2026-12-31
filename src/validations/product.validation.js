
import Joi from "joi";

// Validate product listing query parameters
export const listProductsSchema = {
  query: Joi.object({
    category: Joi.string().trim().lowercase().max(60),

    search: Joi.string().trim().max(100).allow(""),

    featured: Joi.boolean(),

    published: Joi.boolean(),

    page: Joi.number().integer().min(1).default(1),

    limit: Joi.number().integer().min(1).max(100).default(16)
  })
};

// Validate product creation
export const createProductSchema = {
  body: Joi.object({
    title: Joi.string().trim().max(160).required(),

    slug: Joi.string().trim().lowercase().required(),

    description: Joi.string().max(2000).required(),

    category: Joi.string().trim().lowercase().required(),

    brand: Joi.string().trim().allow("").default(""),

    price: Joi.number().min(0).required(),

    stock: Joi.number().integer().min(0).default(0),

    rating: Joi.number().min(0).max(5).default(0),

    thumbnail: Joi.string().uri().required(),

    images: Joi.array().items(Joi.string().uri()).default([]),

    isFeatured: Joi.boolean().default(false),

    isPublished: Joi.boolean().default(false)
  })
};

// Validate product update
export const updateProductSchema = {
  body: Joi.object({
    title: Joi.string().trim().max(160),

    slug: Joi.string().trim().lowercase(),

    description: Joi.string().max(2000),

    category: Joi.string().trim().lowercase(),

    brand: Joi.string().trim().allow(""),

    price: Joi.number().min(0),

    stock: Joi.number().integer().min(0),

    rating: Joi.number().min(0).max(5),

    thumbnail: Joi.string().uri(),

    images: Joi.array().items(Joi.string().uri()),

    isFeatured: Joi.boolean(),

    isPublished: Joi.boolean()
  }).min(1)
};

// Validate MongoDB product ID
export const objectIdParamSchema = {
  params: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
  })
};
