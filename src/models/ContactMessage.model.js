
import mongoose from "mongoose";

const contactMessageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },

    status: {
      type: String,
      enum: ["new", "replied"],
      default: "new"
    }
  },
  {
    timestamps: true
  }
);

// Index for filtering and sorting messages
contactMessageSchema.index({
  status: 1,
  createdAt: -1
});

export const ContactMessage = mongoose.model(
  "ContactMessage",
  contactMessageSchema
);
