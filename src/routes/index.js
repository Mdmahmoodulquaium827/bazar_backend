import { Router } from "express";

import productRoutes from "./product.routes.js";
import cartRoutes from "./cart.routes.js";
import wishlistRoutes from "./wishlist.routes.js";
import orderRoutes from "./order.routes.js";
import userRoutes from "./user.routes.js";
import contactRoutes from "./contact.routes.js";
import adminRoutes from "./admin.routes.js";

const router = Router();

// Mount all application routes
router.use("/products", productRoutes);
router.use("/cart", cartRoutes);
router.use("/wishlist", wishlistRoutes);
router.use("/orders", orderRoutes);
router.use("/users", userRoutes);
router.use("/contact", contactRoutes);
router.use("/admin", adminRoutes);

export default router;
