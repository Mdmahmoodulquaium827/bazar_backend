
import request from "supertest";
import app from "../../src/app.js";
import { Product } from "../../src/models/Product.model.js";

describe("Product API", () => {

  // Test 1: Get all products
  test("GET /api/products should return products", async () => {

    await Product.create({
      title: "Test T-Shirt",
      slug: "test-t-shirt",
      description: "A test product",
      category: "clothing",
      brand: "BAZAR",
      price: 500,
      stock: 20,
      rating: 4.5,
      thumbnail: "https://example.com/shirt.jpg",
      images: [],
      isFeatured: true
    });

    const response = await request(app)
      .get("/api/products");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toBeDefined();
  });

  // Test 2: Get product by ID
  test("GET /api/products/:id should return one product", async () => {

    const product = await Product.create({
      title: "Test Shoes",
      slug: "test-shoes",
      description: "A test shoe product",
      category: "footwear",
      brand: "BAZAR",
      price: 1200,
      stock: 10,
      rating: 4.2,
      thumbnail: "https://example.com/shoes.jpg",
      images: [],
      isFeatured: false
    });

    const response = await request(app)
      .get(`/api/products/${product._id}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  // Test 3: Invalid product ID
  test("GET /api/products/:id should return 400 for invalid ID", async () => {

    const response = await request(app)
      .get("/api/products/invalid-id");

    expect(response.status).toBe(400);
  });

});
