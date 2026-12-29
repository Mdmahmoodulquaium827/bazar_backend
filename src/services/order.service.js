
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

import { Order } from "../models/Order.model.js";
import { Cart } from "../models/Cart.model.js";
import { Product } from "../models/Product.model.js";
import { ApiError } from "../utils/ApiError.js";
import { invalidateByPrefix } from "../utils/cache.util.js";

// 1. Create a new order
export const createOrder = async (
  userId,
  orderData
) => {
  const session = await mongoose.startSession();

  let createdOrder;

  try {
    await session.withTransaction(async () => {
      // Find customer's cart
      const cart = await Cart.findOne({ userId })
        .session(session);

      if (!cart || cart.items.length === 0) {
        throw new ApiError(400, "Your cart is empty");
      }

      const orderItems = [];
      let totalAmount = 0;

      // Process each cart item
      for (const item of cart.items) {
        const quantity = item.quantity;

        // Atomically check stock and decrease it
        const product = await Product.findOneAndUpdate(
          {
            _id: item.productId,
            stock: { $gte: quantity }
          },
          {
            $inc: { stock: -quantity }
          },
          {
            new: true,
            session
          }
        );

        if (!product) {
          throw new ApiError(
            400,
            "Product not found or insufficient stock"
          );
        }

        // Calculate price using database value
        const unitPrice = product.price;
        const subtotal = unitPrice * quantity;

        totalAmount += subtotal;

        // Save purchase-time product information
        orderItems.push({
          productId: product._id,
          title: product.title,
          unitPrice,
          quantity,
          size: item.size
        });
      }

      // Create order
      const [order] = await Order.create(
        [{
          orderCode: `BAZAR-${randomUUID()}`,
          userId,
          items: orderItems,
          shipping: orderData.shipping,
          paymentMethod: orderData.paymentMethod,
          totalAmount
        }],
        { session }
      );

      createdOrder = order;

      // Clear cart after successful order creation
      cart.items = [];
      await cart.save({ session });
    });

    // Clear outdated product caches after transaction commits
    await Promise.all([
      invalidateByPrefix("bazar:products:list:"),
      invalidateByPrefix("bazar:products:item:"),
      invalidateByPrefix("bazar:categories:all")
    ]);

    return createdOrder;

  } finally {
    await session.endSession();
  }
};

// 2. Get all orders of a customer
export const getMyOrders = async (userId) => {
  const orders = await Order.find({ userId })
    .sort({ createdAt: -1 });

  return orders;
};

// 3. Get a single customer's order
export const getOrderById = async (userId, orderId) => {
  const order = await Order.findOne({
    _id: orderId,
    userId
  });

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  return order;
};
