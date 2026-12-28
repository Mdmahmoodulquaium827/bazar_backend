
import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    title: {
      type: String,
      required: true
    },

    unitPrice: {
      type: Number,
      required: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    size: {
      type: String,
      enum: ["Small", "Medium", "Large", "Extra Large"],
      default: "Small"
    }
  },
  {
    _id: false
  }
);

const orderSchema = new mongoose.Schema(
  {
    orderCode: {
      type: String,
      required: true,
      unique: true
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    items: {
      type: [orderItemSchema],
      required: true
    },

    shipping: {
      fullName: String,
      phone: String,
      address: String,
      city: String
    },

    paymentMethod: {
      type: String,
      enum: ["cod", "card"],
      required: true
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },

    status: {
      type: String,
      enum: [
        "confirmed",
        "shipping",
        "delivered",
        "cancelled"
      ],
      default: "confirmed"
    }
  },
  {
    timestamps: true
  }
);

export const Order = mongoose.model(
  "Order",
  orderSchema
);
