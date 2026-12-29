
import mongoose from "mongoose";
import dotenv from "dotenv";

import { Product } from "../models/Product.model.js";

dotenv.config();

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

    // Convert DummyJSON products to BAZAR product format
    const products = data.products.map((item) => ({
      title: item.title,
      slug: item.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
      description: item.description,
      category: item.category,
      brand: item.brand || "",
      price: item.price,
      stock: item.stock || 0,
      rating: item.rating || 0,
      thumbnail: item.thumbnail,
      images: item.images || [],
      isFeatured: item.rating >= 4.5
    }));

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
