
import request from "supertest";
import app from "../../src/app.js";
import { Product } from "../../src/models/Product.model.js";
import { Cart } from "../../src/models/Cart.model.js";
import { User } from "../../src/models/User.model.js";

const authToken = "test-token";

describe("Cart API", () => {
  let user;
  let product;

  beforeEach(async () => {
    user = await User.create({
      firebaseUid: "test-user-123",
      name: "Test User",
      email: "testuser@example.com",
      role: "customer"
    });

    product = await Product.create({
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
  });

  // Test 1: Get customer cart
  test("GET /api/cart should return customer cart", async () => {
    const response = await request(app)
      .get("/api/cart")
      .set("Authorization", `Bearer ${authToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  // Test 2: Add product to cart
  test("POST /api/cart/items should add product", async () => {
    const response = await request(app)
      .post("/api/cart/items")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        productId: product._id.toString(),
        quantity: 2,
        size: "Medium"
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  // Test 3: Update cart quantity
  test("PATCH /api/cart/items/:id should update quantity", async () => {
    const cart = await Cart.create({
      userId: user._id,
      items: [{
        productId: product._id,
        quantity: 1,
        size: "Medium"
      }]
    });

    const response = await request(app)
      .patch(`/api/cart/items/${cart.items[0]._id}`)
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        quantity: 3
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

});
