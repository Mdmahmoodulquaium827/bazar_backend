
import request from "supertest";
import app from "../../src/app.js";
import { Product } from "../../src/models/Product.model.js";
import { User } from "../../src/models/User.model.js";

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

  // Test 4: Publish validation requires all 9 product details
  test("PATCH /api/products/:id blocks publishing incomplete product and allows complete publish/unpublish", async () => {
    await User.create({
      firebaseUid: "test-super-uid",
      name: "Super Admin",
      email: "super@example.com",
      role: "super_admin",
      sadminAccessStatus: "approved",
    });

    const incomplete = await Product.create({
      title: "Draft Shoes",
      slug: "draft-shoes",
      description: "Missing brand and stock",
      category: "mens-shoes",
      brand: "",
      price: 50,
      stock: 0,
      rating: 4.2,
      thumbnail: "https://example.com/draft.jpg",
      images: [],
      isFeatured: false,
      isPublished: false,
    });

    const failRes = await request(app)
      .patch(`/api/products/${incomplete._id}`)
      .set("Authorization", "Bearer test-token-super")
      .send({ isPublished: true, isFeatured: true });

    expect(failRes.status).toBe(400);
    expect(failRes.body.message).toMatch(/Brand/i);
    expect(failRes.body.message).toMatch(/Stock/i);

    const publishRes = await request(app)
      .patch(`/api/products/${incomplete._id}`)
      .set("Authorization", "Bearer test-token-super")
      .send({ brand: "BAZAR", stock: 12, isPublished: true, isFeatured: true });

    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.isPublished).toBe(true);
    expect(publishRes.body.data.isFeatured).toBe(true);
    expect(publishRes.body.data.publishedAt).toBeTruthy();

    const storefrontRes = await request(app).get(
      "/api/products?published=true&featured=true"
    );
    expect(storefrontRes.status).toBe(200);
    expect(storefrontRes.body.data.map((p) => p.slug)).toContain("draft-shoes");

    const hideRes = await request(app)
      .patch(`/api/products/${incomplete._id}`)
      .set("Authorization", "Bearer test-token-super")
      .send({ isPublished: false, isFeatured: false });
    expect(hideRes.status).toBe(200);

    const afterHide = await request(app).get("/api/products?published=true");
    expect(afterHide.body.data.map((p) => p.slug)).not.toContain("draft-shoes");
  });

});
