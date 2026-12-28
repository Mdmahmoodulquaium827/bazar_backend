
import { Product } from "../models/Product.model.js";
import { ApiError } from "../utils/ApiError.js";
import { invalidateByPrefix } from "../utils/cache.util.js";

// Clear product-related Redis cache
const clearProductCache = async () => {
  await Promise.all([
    invalidateByPrefix("bazar:products:list:"),
    invalidateByPrefix("bazar:products:item:"),
    invalidateByPrefix("bazar:categories:all")
  ]);
};

// 1. Get all products with filtering, search and pagination
export const getAllProducts = async (query = {}) => {
  const {
    page = 1,
    limit = 16,
    search = "",
    category,
    featured
  } = query;

  // Create MongoDB filter
  const filter = {};

  // Filter by category
  if (category) {
    filter.category = category;
  }

  // Filter featured products
  if (featured !== undefined) {
    filter.isFeatured = featured;
  }

  // Search by title, description and brand
  if (search.trim()) {
    filter.$text = { $search: search.trim() };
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

    Product.countDocuments(filter)
  ]);

  return {
    products,
    pagination: {
      currentPage,
      perPage,
      totalProducts,
      totalPages: Math.ceil(totalProducts / perPage)
    }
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
  const product = await Product.findByIdAndUpdate(
    id,
    updateData,
    {
      new: true,
      runValidators: true
    }
  );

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
