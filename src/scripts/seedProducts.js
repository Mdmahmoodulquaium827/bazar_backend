
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import dotenv from "dotenv";

import { Product } from "../models/Product.model.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const seedProducts = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected for seeding");

    // Fetch products from DummyJSON
    const response = await fetch(
      "https://dummyjson.com/products?limit=100"
    );

    if (!response.ok) {
      throw new Error("Failed to fetch products from DummyJSON");
    }

    const data = await response.json();

    // Convert DummyJSON products to BAZAR product format with guaranteed unique slugs
    const seenSlugs = new Set();
    const products = data.products.map((item, idx) => {
      const baseSlug = item.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      let slug = baseSlug || `product-${item.id || idx + 1}`;
      if (seenSlugs.has(slug)) {
        slug = `${slug}-${item.id || idx + 1}`;
      }
      seenSlugs.add(slug);

      return {
        title: item.title,
        slug,
        description: item.description,
        category: item.category,
        brand: item.brand || "",
        price: item.price,
        stock: item.stock || 0,
        rating: item.rating || 0,
        thumbnail: item.thumbnail,
        images: item.images || [],
        isFeatured: item.rating >= 4.5,
        isPublished: true,
        publishedAt: new Date(),
      };
    });

    // Avoid duplicate products
    await Product.deleteMany({});

    // Insert products into MongoDB
    await Product.insertMany(products);

    console.log(`${products.length} products inserted successfully`);

  } catch (error) {
    console.error("Product seeding failed:", error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
  }
};

seedProducts();
