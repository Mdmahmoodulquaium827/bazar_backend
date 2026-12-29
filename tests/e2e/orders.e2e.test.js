
import request from "supertest";
import app from "../../src/app.js";
import { Product } from "../../src/models/Product.model.js";
import { Cart } from "../../src/models/Cart.model.js";
import { User } from "../../src/models/User.model.js";
import { Order } from "../../src/models/Order.model.js";

const authToken = "test-token";

describe("Order API", () => {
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

    await Cart.create({
      userId: user._id,
      items: [{
        productId: product._id,
        quantity: 2,
        size: "Medium"
      }]
    });
  });

  // Test 1: Create an order
  test("POST /api/orders should create an order", async () => {
    const response = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        shipping: {
          fullName: "Test User",
          phone: "01712345678",
          address: "Dhaka, Bangladesh",
          city: "Dhaka"
        },
        paymentMethod: "cod"
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });

  // Test 2: Get customer's orders
  test("GET /api/orders/my should return customer orders", async () => {
    await Order.create({
      orderCode: "BAZAR-TEST-001",
      userId: user._id,
      items: [{
        productId: product._id,
        title: product.title,
        unitPrice: product.price,
        quantity: 2,
        size: "Medium"
      }],
      shipping: {
        fullName: "Test User",
        phone: "01712345678",
        address: "Dhaka, Bangladesh",
        city: "Dhaka"
      },
      paymentMethod: "cod",
      totalAmount: 1000,
      status: "confirmed"
    });

    const response = await request(app)
      .get("/api/orders/my")
      .set("Authorization", `Bearer ${authToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

});
