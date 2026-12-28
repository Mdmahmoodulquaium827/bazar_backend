
import { Cart } from "../models/Cart.model.js";
import { Product } from "../models/Product.model.js";
import { ApiError } from "../utils/ApiError.js";

// 1. Get user's cart
export const getCart = async (userId) => {
  let cart = await Cart.findOne({ userId })
    .populate("items.productId");

  if (!cart) {
    cart = await Cart.create({
      userId,
      items: []
    });
  }

  return cart;
};

// 2. Add product to cart
export const addToCart = async (
  userId,
  productId,
  quantity = 1,
  size = "Small"
) => {
  // Check whether product exists
  const product = await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  // Check available stock
  if (product.stock < quantity) {
    throw new ApiError(400, "Insufficient product stock");
  }

  // Find user's cart or create one
  let cart = await Cart.findOne({ userId });

  if (!cart) {
    cart = await Cart.create({
      userId,
      items: []
    });
  }

  // Check whether same product and size already exist
  const existingItem = cart.items.find(
    (item) =>
      item.productId.toString() === productId &&
      item.size === size
  );

  if (existingItem) {
    const newQuantity = existingItem.quantity + quantity;

    if (newQuantity > product.stock) {
      throw new ApiError(400, "Insufficient product stock");
    }

    existingItem.quantity = newQuantity;
  } else {
    cart.items.push({
      productId,
      quantity,
      size
    });
  }

  await cart.save();

  return await cart.populate("items.productId");
};

// 3. Update cart item quantity
export const updateCartQuantity = async (
  userId,
  productId,
  quantity,
  size = "Small"
) => {
  const cart = await Cart.findOne({ userId });

  if (!cart) {
    throw new ApiError(404, "Cart not found");
  }

  const item = cart.items.find(
    (item) =>
      item.productId.toString() === productId &&
      item.size === size
  );

  if (!item) {
    throw new ApiError(404, "Cart item not found");
  }

  const product = await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  if (quantity > product.stock) {
    throw new ApiError(400, "Insufficient product stock");
  }

  item.quantity = quantity;

  await cart.save();

  return await cart.populate("items.productId");
};

// 4. Remove product from cart
export const removeFromCart = async (
  userId,
  productId,
  size = "Small"
) => {
  const cart = await Cart.findOne({ userId });

  if (!cart) {
    throw new ApiError(404, "Cart not found");
  }

  const itemIndex = cart.items.findIndex(
    (item) =>
      item.productId.toString() === productId &&
      item.size === size
  );

  if (itemIndex === -1) {
    throw new ApiError(404, "Cart item not found");
  }

  cart.items.splice(itemIndex, 1);

  await cart.save();

  return await cart.populate("items.productId");
};

// 5. Clear entire cart
export const clearCart = async (userId) => {
  const cart = await Cart.findOne({ userId });

  if (!cart) {
    throw new ApiError(404, "Cart not found");
  }

  cart.items = [];

  await cart.save();

  return cart;
};
