
import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true
    },

    description: {
      type: String,
      required: true,
      maxlength: 2000
    },

    category: {
      type: String,
      required: true,
      lowercase: true,
      index: true
    },

    brand: {
      type: String,
      default: "",
      trim: true
    },

    price: {
      type: Number,
      required: true,
      min: 0
    },

    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },

    thumbnail: {
      type: String,
      required: true
    },

    images: [
      {
        type: String
      }
    ],

    isFeatured: {
      type: Boolean,
      default: false,
      index: true
    },

    isPublished: {
      type: Boolean,
      default: false,
      index: true
    },

    publishedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Compound index
productSchema.index({
  category: 1,
  isFeatured: 1
});

// Text search index
productSchema.index({
  title: "text",
  description: "text",
  brand: "text"
});

// Create Product model
export const Product = mongoose.model("Product", productSchema);
