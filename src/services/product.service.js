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

// 1. Get all products with filtering, search and pagination
export const getAllProducts = async (query = {}) => {
  const {
    page = 1,
    limit = 16,
    search = "",
    category,
    featured,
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

  // Pagination
  const currentPage = Number(page);
  const perPage = Number(limit);
  const skip = (currentPage - 1) * perPage;

  // Get products and total count
  const [products, totalProducts] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(perPage),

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
  const product = await Product.create(productData);

  await clearProductCache();

  return product;
};

// 4. Update an existing product
export const updateProduct = async (id, updateData) => {
  const product = await Product.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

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
