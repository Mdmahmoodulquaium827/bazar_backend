import { Product } from "../models/Product.model.js";
import { ApiError } from "../utils/ApiError.js";
import { invalidateByPrefix } from "../utils/cache.util.js";

const CATEGORY_GROUPS = {
  fashion: [
    "mens-shirts",
    "womens-dresses",
    "tops",
    "mens-shoes",
    "womens-shoes",
    "womens-bags",
    "mens-watches",
    "womens-watches",
  ],
};

// Clear product-related Redis cache
const clearProductCache = async () => {
  await Promise.all([
    invalidateByPrefix("bazar:products:list:"),
    invalidateByPrefix("bazar:products:item:"),
    invalidateByPrefix("bazar:categories:all"),
  ]);
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Validate all 9 required product details before publishing to storefront
export const getMissingPublishFields = (product = {}) => {
  const missing = [];
  if (!String(product.title || "").trim()) missing.push("Product Title");
  if (!String(product.slug || "").trim()) missing.push("Slug");
  if (!String(product.category || "").trim()) missing.push("Category");
  if (!String(product.brand || "").trim()) missing.push("Brand");

  const price = Number(product.price);
  if (!Number.isFinite(price) || price <= 0) missing.push("Price (> 0)");

  const stock = Number(product.stock);
  if (!Number.isInteger(stock) || stock <= 0) missing.push("Stock (> 0)");

  const rating = Number(product.rating);
  if (!Number.isFinite(rating) || rating <= 0 || rating > 5) {
    missing.push("Rating (0.1–5)");
  }

  if (!String(product.thumbnail || "").trim()) {
    missing.push("Thumbnail Image URL");
  }
  if (!String(product.description || "").trim()) missing.push("Description");

  return missing;
};

// 1. Get all products with filtering, search and pagination
export const getAllProducts = async (query = {}) => {
  const {
    page = 1,
    limit = 16,
    search = "",
    category,
    featured,
    published,
  } = query;

  // Create MongoDB filter
  const filter = {};

  // Filter by category (supports "fashion" group)
  if (category && category !== "all") {
    const normalized = String(category).toLowerCase();
    if (CATEGORY_GROUPS[normalized]) {
      filter.category = { $in: CATEGORY_GROUPS[normalized] };
    } else {
      filter.category = normalized;
    }
  }

  // Filter featured products
  if (featured !== undefined && featured !== "") {
    filter.isFeatured = featured === true || featured === "true";
  }

  // Filter published products
  const isPublishedFilter = published === true || published === "true";
  if (published !== undefined && published !== "") {
    if (isPublishedFilter) {
      filter.isPublished = true;
    } else if (published === false || published === "false") {
      filter.isPublished = { $ne: true };
    }
  }

  // Case-insensitive substring search across title, description, brand, category
  const trimmedSearch = String(search || "").trim();
  if (trimmedSearch) {
    const rx = new RegExp(escapeRegex(trimmedSearch), "i");
    filter.$or = [
      { title: rx },
      { description: rx },
      { brand: rx },
      { category: rx },
    ];
  }

  // Sort newly published products first on storefront listings
  const isStorefrontQuery =
    isPublishedFilter || featured === true || featured === "true";
  const sortOrder = isStorefrontQuery
    ? { publishedAt: -1, createdAt: -1 }
    : { createdAt: -1 };

  // Pagination
  const currentPage = Number(page);
  const perPage = Number(limit);
  const skip = (currentPage - 1) * perPage;

  // Get products and total count
  const [products, totalProducts] = await Promise.all([
    Product.find(filter).sort(sortOrder).skip(skip).limit(perPage),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      currentPage,
      perPage,
      totalProducts,
      totalPages: Math.max(1, Math.ceil(totalProducts / perPage)),
    },
  };
};

// 2. Get a single product by ID
export const getProductById = async (id) => {
  const product = await Product.findById(id);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return product;
};

// 3. Create a new product
export const createProduct = async (productData) => {
  const data = { ...productData };
  if (data.isPublished === true) {
    const missing = getMissingPublishFields(data);
    if (missing.length > 0) {
      throw new ApiError(
        400,
        `Complete all product details before publishing: ${missing.join(", ")}`
      );
    }
    data.publishedAt = new Date();
  }

  const product = await Product.create(data);

  await clearProductCache();

  return product;
};

// 4. Update an existing product
export const updateProduct = async (id, updateData) => {
  const existing = await Product.findById(id);
  if (!existing) {
    throw new ApiError(404, "Product not found");
  }

  const data = { ...updateData };
  if (data.isPublished === true) {
    const merged = { ...existing.toObject(), ...data };
    const missing = getMissingPublishFields(merged);
    if (missing.length > 0) {
      throw new ApiError(
        400,
        `Complete all product details before publishing: ${missing.join(", ")}`
      );
    }
    data.publishedAt = new Date();
  } else if (data.isPublished === false) {
    data.publishedAt = null;
  }

  const product = await Product.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });

  await clearProductCache();

  return product;
};

// 5. Delete a product
export const deleteProduct = async (id) => {
  const product = await Product.findByIdAndDelete(id);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  await clearProductCache();

  return product;
};
