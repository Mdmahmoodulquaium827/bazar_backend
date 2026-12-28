
import { ContactMessage } from "../models/ContactMessage.model.js";
import { ApiError } from "../utils/ApiError.js";

// Create a new contact message
export const createContactMessage = async (messageData) => {
  const { name, email, message } = messageData;

  const contactMessage = await ContactMessage.create({
    name,
    email,
    message
  });

  return contactMessage;
};

// Get all contact messages
export const getContactMessages = async (query = {}) => {
  const { status, page = 1, limit = 10 } = query;

  const filter = {};

  // Filter messages by status
  if (status) {
    filter.status = status;
  }

  const currentPage = Number(page);
  const perPage = Number(limit);
  const skip = (currentPage - 1) * perPage;

  const [messages, totalMessages] = await Promise.all([
    ContactMessage.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(perPage),

    ContactMessage.countDocuments(filter)
  ]);

  return {
    messages,
    pagination: {
      currentPage,
      perPage,
      totalMessages,
      totalPages: Math.ceil(totalMessages / perPage)
    }
  };
};
