
import request from "supertest";
import app from "../../src/app.js";
import { ContactMessage } from "../../src/models/ContactMessage.model.js";

describe("Contact API", () => {

  // Test 1: Submit a contact message
  test("POST /api/contact should create a contact message", async () => {

    const response = await request(app)
      .post("/api/contact")
      .send({
        name: "Test User",
        email: "testuser@example.com",
        message: "I need help with my order."
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    const savedMessage = await ContactMessage.findOne({
      email: "testuser@example.com"
    });

    expect(savedMessage).not.toBeNull();
    expect(savedMessage.message).toBe(
      "I need help with my order."
    );
  });

  // Test 2: Reject invalid email
  test("POST /api/contact should reject an invalid email", async () => {

    const response = await request(app)
      .post("/api/contact")
      .send({
        name: "Test User",
        email: "invalid-email",
        message: "I need help."
      });

    expect(response.status).toBe(400);
  });

  // Test 3: Reject missing message
  test("POST /api/contact should reject an empty message", async () => {

    const response = await request(app)
      .post("/api/contact")
      .send({
        name: "Test User",
        email: "testuser@example.com",
        message: ""
      });

    expect(response.status).toBe(400);
  });

});
