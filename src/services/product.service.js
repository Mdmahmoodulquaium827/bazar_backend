
import Product from "../models/Product.model.js";
import redis from "../config/redis.js";

// Cache expiration time (60 seconds)
const CACHE_TTL = 60;

// Get all products with filtering, pagination and search
export const getAllProducts = async (query = {}) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    category,
    minPrice,
    maxPrice
  } = query;

  // Convert pagination values to numbers
  const currentPage = Math.max(1, Number(page) || 1);
  const perPage = Math.min(100, Math.max(1, Number(limit) || 10));

  // Create filter object
  const filter = {
    isActive: true
  };

  // Category filtering
  if (category) {
    filter.category = category;
  }

  // Price filtering
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};

    if (minPrice !== undefined) {
      filter.price.$gte = Number(minPrice);
    }

    if (maxPrice !== undefined) {
      filter.price.$lte = Number(maxPrice);
    }
  }

  // Text search
  if (search.trim()) {
    filter.$or = [
      { name: { $regex: search.trim(), $options: "i" } },
      { description: { $regex: search.trim(), $options: "i" } }
    ];
  }

  // Generate Redis cache key
  const cacheKey = `products:${JSON.stringify({
    filter,
    page: currentPage,
    limit: perPage
  })}`;

  // Check Redis cache
  try {
    const cachedProducts = await redis.get(cacheKey);

    if (cachedProducts) {
      return JSON.parse(cachedProducts);
    }
  } catch (error) {
    console.error("Redis cache read error:", error.message);
  }

  // Calculate pagination
  const skip = (currentPage - 1) * perPage;

  // Fetch products and total count
  const [products, totalProducts] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(perPage),

    Product.countDocuments(filter)
  ]);

  const result = {
    products,
    pagination: {
      currentPage,
      perPage,
      totalProducts,
      totalPages: Math.ceil(totalProducts / perPage)
    }
  };

  // Store result in Redis cache
  try {
    await redis.set(
      cacheKey,
      JSON.stringify(result),
      "EX",
      CACHE_TTL
    );
  } catch (error) {
    console.error("Redis cache write error:", error.message);
  }

  return result;
};


// Get a single product by ID
export const getProductById = async (id) => {
  const product = await Product.findOne({
    _id: id,
    isActive: true
  });

  if (!product) {
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }

  return product;
};


// Create a new product
export const createProduct = async (productData) => {
  const product = await Product.create(productData);

  await invalidateProductCache();

  return product;
};


// Update an existing product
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
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }

  await invalidateProductCache();

  return product;
};


// Delete a product
export const deleteProduct = async (id) => {
  const product = await Product.findByIdAndDelete(id);

  if (!product) {
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }

  await invalidateProductCache();

  return product;
};


// Invalidate product cache after data changes
export const invalidateProductCache = async () => {
  try {
    let cursor = "0";

    do {
      const [nextCursor, keys] = await redis.scan(
        cursor,
        "MATCH",
        "products:*",
        "COUNT",
        100
      );

      cursor = nextCursor;

      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } while (cursor !== "0");

  } catch (error) {
    console.error("Redis cache invalidation error:", error.message);
  }
};
