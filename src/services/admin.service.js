import { randomUUID } from "node:crypto";
import { Order } from "../models/Order.model.js";
import { Product } from "../models/Product.model.js";
import { User } from "../models/User.model.js";
import { ContactMessage } from "../models/ContactMessage.model.js";
import { AuditLog } from "../models/AuditLog.model.js";
import { ApiError } from "../utils/ApiError.js";
import { invalidateByPrefix } from "../utils/cache.util.js";
import {
  ROLES,
  ROLE_LABELS,
  buildUserVisibilityFilter,
  canAccessAdminPanel,
  canManageUserRole,
  canViewUserProfile,
  getPermissionsForUser,
  normalizeRole,
  resolveUserRole,
} from "../policies/abac.policy.js";

const escapeRegex = (str) =>
  String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const logAudit = async (actor, action, targetType, targetId, details = "") => {
  try {
    await AuditLog.create({
      actorId: actor?._id || undefined,
      actorName: actor?.name || "System",
      actorEmail: actor?.email || "",
      action,
      targetType,
      targetId: targetId ? String(targetId) : "",
      details,
    });
  } catch (err) {
    console.warn("[AuditLog] Failed to write log:", err.message);
  }
};

const getStatusCounts = async () => {
  const agg = await Order.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const counts = {
    all: 0,
    confirmed: 0,
    shipping: 0,
    delivered: 0,
    cancelled: 0,
  };

  for (const row of agg) {
    if (row._id && counts[row._id] !== undefined) {
      counts[row._id] = row.count;
    }
    counts.all += row.count;
  }

  return counts;
};

// 1. Overview & Order Queue KPIs
export const getOverviewStats = async () => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    statusCounts,
    revenueAgg,
    todayDeliveredCount,
    todayRevenueAgg,
    totalProducts,
    lowStockProductsCount,
    totalCustomers,
    unreadMessagesCount,
    recentOrders,
    dailyAgg,
    lowStockProducts,
  ] = await Promise.all([
    getStatusCounts(),
    Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
          orderCount: { $sum: 1 },
        },
      },
    ]),
    Order.countDocuments({
      status: "delivered",
      updatedAt: { $gte: startOfToday },
    }),
    Order.aggregate([
      {
        $match: {
          status: { $ne: "cancelled" },
          createdAt: { $gte: startOfToday },
        },
      },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } },
    ]),
    Product.countDocuments(),
    Product.countDocuments({ stock: { $lte: 10 } }),
    User.countDocuments({ role: "customer" }),
    ContactMessage.countDocuments({ status: "new" }),
    Order.find({})
      .sort({ createdAt: -1 })
      .limit(6)
      .populate("userId", "name email phone"),
    Order.aggregate([
      {
        $match: {
          status: { $ne: "cancelled" },
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          revenue: { $sum: "$totalAmount" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Product.find({ stock: { $lte: 10 } })
      .sort({ stock: 1 })
      .limit(5)
      .select("title category stock price thumbnail"),
  ]);

  const totalRevenue = Number((revenueAgg[0]?.totalRevenue || 0).toFixed(2));
  const billableOrders = revenueAgg[0]?.orderCount || 0;
  const avgOrderValue =
    billableOrders > 0 ? Number((totalRevenue / billableOrders).toFixed(2)) : 0;
  const revenueToday = Number((todayRevenueAgg[0]?.total || 0).toFixed(2));

  const dailyMap = new Map(dailyAgg.map((d) => [d._id, d]));
  const revenueSeries = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    const entry = dailyMap.get(key);
    revenueSeries.push({
      date: key,
      label,
      revenue: Number((entry?.revenue || 0).toFixed(2)),
      orders: entry?.orders || 0,
    });
  }

  return {
    totalOrders: statusCounts.all,
    unfulfilledCount: statusCounts.confirmed,
    processingCount: statusCounts.shipping,
    fulfilledTodayCount: todayDeliveredCount,
    deliveredCount: statusCounts.delivered,
    cancelledCount: statusCounts.cancelled,
    revenueToday,
    totalRevenue,
    avgOrderValue,
    totalProducts,
    lowStockProductsCount,
    totalCustomers,
    unreadMessagesCount,
    statusCounts,
    revenueSeries,
    recentOrders,
    lowStockProducts,
  };
};

// 2. Get paginated admin orders
export const getAdminOrders = async (query = {}) => {
  const { page = 1, limit = 10, search = "", status = "all" } = query;
  const filter = {};

  if (status && status !== "all") {
    filter.status = status;
  }

  const trimmed = String(search || "").trim();
  if (trimmed) {
    const rx = new RegExp(escapeRegex(trimmed), "i");
    const matchedUsers = await User.find({
      $or: [{ name: rx }, { email: rx }],
    }).select("_id");
    const userIds = matchedUsers.map((u) => u._id);

    filter.$or = [
      { orderCode: rx },
      { "shipping.fullName": rx },
      { "shipping.phone": rx },
      { "items.title": rx },
      ...(userIds.length ? [{ userId: { $in: userIds } }] : []),
    ];
  }

  const currentPage = Math.max(1, Number(page));
  const perPage = Math.min(100, Math.max(1, Number(limit)));
  const skip = (currentPage - 1) * perPage;

  const [orders, totalOrders, statusCounts] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(perPage)
      .populate("userId", "name email phone"),
    Order.countDocuments(filter),
    getStatusCounts(),
  ]);

  return {
    orders,
    statusCounts,
    pagination: {
      currentPage,
      perPage,
      totalOrders,
      totalPages: Math.max(1, Math.ceil(totalOrders / perPage)),
    },
  };
};

// 3. Get single admin order
export const getAdminOrderById = async (id) => {
  const order = await Order.findById(id).populate("userId", "name email phone");
  if (!order) {
    throw new ApiError(404, "Order not found");
  }
  return order;
};

// 4. Create order from admin panel
export const createAdminOrder = async (actor, payload) => {
  let targetUserId = payload.userId;

  if (!targetUserId && payload.customerEmail) {
    const foundUser = await User.findOne({
      email: payload.customerEmail.toLowerCase(),
    });
    if (foundUser) {
      targetUserId = foundUser._id;
    }
  }

  if (!targetUserId) {
    targetUserId = actor._id;
  }

  const orderItems = [];
  let totalAmount = 0;

  for (const item of payload.items) {
    const product = await Product.findOneAndUpdate(
      { _id: item.productId, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
      { new: true }
    );

    if (!product) {
      for (const prev of orderItems) {
        await Product.findByIdAndUpdate(prev.productId, {
          $inc: { stock: prev.quantity },
        });
      }
      throw new ApiError(
        400,
        "Product not found or insufficient stock for manual order"
      );
    }

    totalAmount += product.price * item.quantity;
    orderItems.push({
      productId: product._id,
      title: product.title,
      unitPrice: product.price,
      quantity: item.quantity,
      size: item.size || "Small",
    });
  }

  const order = await Order.create({
    orderCode: `BAZAR-${randomUUID().slice(0, 8).toUpperCase()}`,
    userId: targetUserId,
    items: orderItems,
    shipping: payload.shipping,
    paymentMethod: payload.paymentMethod || "cod",
    totalAmount: Number(totalAmount.toFixed(2)),
    status: payload.status || "confirmed",
  });

  await Promise.all([
    invalidateByPrefix("bazar:products:list:"),
    invalidateByPrefix("bazar:products:item:"),
    logAudit(
      actor,
      "order.created",
      "order",
      order._id,
      `Created order ${order.orderCode} for ${payload.shipping.fullName} ($${order.totalAmount.toFixed(2)})`
    ),
  ]);

  return await order.populate("userId", "name email phone");
};

// 5. Update order status
export const updateOrderStatus = async (actor, id, nextStatus) => {
  const order = await Order.findById(id);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  const previousStatus = order.status;
  if (previousStatus === nextStatus) {
    return await order.populate("userId", "name email phone");
  }

  if (nextStatus === "cancelled" && previousStatus !== "cancelled") {
    await Promise.all(
      order.items.map((item) =>
        Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: item.quantity },
        })
      )
    );
    await Promise.all([
      invalidateByPrefix("bazar:products:list:"),
      invalidateByPrefix("bazar:products:item:"),
    ]);
  }

  order.status = nextStatus;
  await order.save();

  await logAudit(
    actor,
    "order.status_updated",
    "order",
    order._id,
    `${order.orderCode}: ${previousStatus} → ${nextStatus}`
  );

  return await order.populate("userId", "name email phone");
};

/**
 * Shared ABAC-filtered user listing helper.
 */
async function listVisibleUsers(actor, query = {}, { includeSelf = false } = {}) {
  const { page = 1, limit = 20, search = "", role } = query;

  const clauses = [];
  const visibilityFilter = buildUserVisibilityFilter(actor, { includeSelf });
  if (Object.keys(visibilityFilter).length > 0) {
    clauses.push(visibilityFilter);
  }

  if (role && role !== "all") {
    const normalizedFilterRole = normalizeRole(role);
    const dbRoles =
      normalizedFilterRole === ROLES.SUB_ADMIN
        ? [ROLES.SUB_ADMIN, "admin"]
        : normalizedFilterRole === ROLES.SUPER_ADMIN
          ? [ROLES.SUPER_ADMIN, "superadmin"]
          : [normalizedFilterRole];
    clauses.push({ role: { $in: dbRoles } });
  }

  const trimmed = String(search || "").trim();
  if (trimmed) {
    const rx = new RegExp(escapeRegex(trimmed), "i");
    clauses.push({ $or: [{ name: rx }, { email: rx }, { phone: rx }] });
  }

  const filter = clauses.length > 0 ? { $and: clauses } : {};

  const currentPage = Math.max(1, Number(page));
  const perPage = Math.min(100, Math.max(1, Number(limit)));
  const skip = (currentPage - 1) * perPage;

  const [users, totalUsers] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(perPage).lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const orderStats = await Order.aggregate([
    { $match: { userId: { $in: userIds }, status: { $ne: "cancelled" } } },
    {
      $group: {
        _id: "$userId",
        orderCount: { $sum: 1 },
        totalSpent: { $sum: "$totalAmount" },
        lastOrderAt: { $max: "$createdAt" },
      },
    },
  ]);

  const statsMap = new Map(orderStats.map((s) => [String(s._id), s]));

  const items = users.map((u) => {
    const stat = statsMap.get(String(u._id));
    return {
      ...u,
      role: normalizeRole(u.role),
      orderCount: stat?.orderCount || 0,
      totalSpent: Number((stat?.totalSpent || 0).toFixed(2)),
      lastOrderAt: stat?.lastOrderAt || null,
    };
  });

  return {
    items,
    pagination: {
      currentPage,
      perPage,
      totalItems: totalUsers,
      totalCustomers: totalUsers,
      totalPages: Math.max(1, Math.ceil(totalUsers / perPage)),
    },
  };
}

// 6. Get customers visible to actor (ABAC enforced, excludes peers/higher/self)
export const getAdminCustomers = async (actor, query = {}) => {
  const result = await listVisibleUsers(actor, query, { includeSelf: false });
  return {
    customers: result.items,
    pagination: result.pagination,
  };
};

// 6b. Get staff directory visible to actor (includes self as read-only + strictly lower ranks)
export const getAdminStaff = async (actor, query = {}) => {
  const result = await listVisibleUsers(actor, query, { includeSelf: true });
  return {
    staff: result.items,
    pagination: result.pagination,
  };
};

// 6c. Get single user profile (ABAC isolated — returns 403 for peers/higher ranks)
export const getAdminUserById = async (actor, id) => {
  const target = await User.findById(id).lean();
  if (!target) {
    throw new ApiError(404, "User not found");
  }

  if (!canViewUserProfile(actor, target)) {
    throw new ApiError(403, "Access denied to view this profile");
  }

  const [orderStat] = await Order.aggregate([
    { $match: { userId: target._id, status: { $ne: "cancelled" } } },
    {
      $group: {
        _id: "$userId",
        orderCount: { $sum: 1 },
        totalSpent: { $sum: "$totalAmount" },
        lastOrderAt: { $max: "$createdAt" },
      },
    },
  ]);

  return {
    ...target,
    role: normalizeRole(target.role),
    orderCount: orderStat?.orderCount || 0,
    totalSpent: Number((orderStat?.totalSpent || 0).toFixed(2)),
    lastOrderAt: orderStat?.lastOrderAt || null,
  };
};

// 7. Update user role / position (ABAC enforced)
export const updateUserRole = async (actor, id, nextRoleRaw) => {
  const target = await User.findById(id);
  if (!target) {
    throw new ApiError(404, "User not found");
  }

  const check = canManageUserRole(actor, target, nextRoleRaw);
  if (!check.allowed) {
    throw new ApiError(403, check.reason);
  }

  const previousRole = normalizeRole(target.role);
  const nextRole = check.normalizedNextRole;

  target.role = nextRole;
  if (nextRole === ROLES.CUSTOMER) {
    target.sadminAccessStatus = "none";
    target.sadminApprovedBy = null;
  } else {
    target.sadminAccessStatus = "approved";
    target.sadminApprovedBy = actor._id;
  }
  await target.save();

  const actorRoleLabel = ROLE_LABELS[resolveUserRole(actor)];
  await logAudit(
    actor,
    nextRole === ROLES.CUSTOMER ? "user.position_removed" : "user.role_updated",
    "user",
    target._id,
    `${target.email}: ${previousRole} → ${nextRole} (by ${actorRoleLabel})`
  );

  const obj = target.toObject();
  return {
    ...obj,
    role: nextRole,
  };
};

// 7b. Access request approval workflow
export const requestPanelAccess = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (canAccessAdminPanel(user)) {
    const obj = user.toObject();
    const role = resolveUserRole(obj);
    return {
      ...obj,
      role,
      permissions: getPermissionsForUser({ ...obj, role }),
    };
  }

  if (user.sadminAccessStatus !== "pending") {
    user.sadminAccessStatus = "pending";
    user.sadminRequestedAt = new Date();
    await user.save();

    await logAudit(
      user,
      "user.access_requested",
      "user",
      user._id,
      `${user.email} requested access to Bazar Sadmin`
    );
  }

  const obj = user.toObject();
  const role = resolveUserRole(obj);
  return {
    ...obj,
    role,
    permissions: getPermissionsForUser({ ...obj, role }),
  };
};

export const getPendingAccessRequests = async (actor) => {
  const visibility = buildUserVisibilityFilter(actor, { includeSelf: false });
  const filter =
    Object.keys(visibility).length > 0
      ? { $and: [{ sadminAccessStatus: "pending" }, visibility] }
      : { sadminAccessStatus: "pending" };

  const requests = await User.find(filter)
    .sort({ sadminRequestedAt: -1, createdAt: -1 })
    .lean();

  return requests.map((u) => ({
    ...u,
    role: resolveUserRole(u),
  }));
};

export const approveAccessRequest = async (actor, targetId, roleRaw) => {
  const target = await User.findById(targetId);
  if (!target) {
    throw new ApiError(404, "User not found");
  }

  const check = canManageUserRole(actor, target, roleRaw);
  if (!check.allowed) {
    throw new ApiError(403, check.reason);
  }

  if (check.normalizedNextRole === ROLES.CUSTOMER) {
    throw new ApiError(
      400,
      "Please select a staff or admin position to approve"
    );
  }

  const nextRole = check.normalizedNextRole;
  target.role = nextRole;
  target.sadminAccessStatus = "approved";
  target.sadminApprovedBy = actor._id;
  await target.save();

  const actorRoleLabel = ROLE_LABELS[resolveUserRole(actor)];
  await logAudit(
    actor,
    "user.access_approved",
    "user",
    target._id,
    `${target.email} approved as ${ROLE_LABELS[nextRole]} (by ${actorRoleLabel})`
  );

  const obj = target.toObject();
  return {
    ...obj,
    role: nextRole,
  };
};

export const rejectAccessRequest = async (actor, targetId) => {
  const target = await User.findById(targetId);
  if (!target) {
    throw new ApiError(404, "User not found");
  }

  const check = canManageUserRole(actor, target, ROLES.CUSTOMER);
  if (!check.allowed) {
    throw new ApiError(403, check.reason);
  }

  target.role = ROLES.CUSTOMER;
  target.sadminAccessStatus = "rejected";
  target.sadminApprovedBy = null;
  await target.save();

  const actorRoleLabel = ROLE_LABELS[resolveUserRole(actor)];
  await logAudit(
    actor,
    "user.access_rejected",
    "user",
    target._id,
    `${target.email} access request declined (by ${actorRoleLabel})`
  );

  const obj = target.toObject();
  return {
    ...obj,
    role: ROLES.CUSTOMER,
  };
};

// 8. Contact messages management
export const getAdminMessages = async (query = {}) => {
  const { status, search = "", page = 1, limit = 15 } = query;
  const filter = {};

  if (status && status !== "all") {
    filter.status = status;
  }

  const trimmed = String(search || "").trim();
  if (trimmed) {
    const rx = new RegExp(escapeRegex(trimmed), "i");
    filter.$or = [{ name: rx }, { email: rx }, { message: rx }];
  }

  const currentPage = Math.max(1, Number(page));
  const perPage = Math.min(100, Math.max(1, Number(limit)));
  const skip = (currentPage - 1) * perPage;

  const [messages, totalMessages, newCount] = await Promise.all([
    ContactMessage.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(perPage),
    ContactMessage.countDocuments(filter),
    ContactMessage.countDocuments({ status: "new" }),
  ]);

  return {
    messages,
    newCount,
    pagination: {
      currentPage,
      perPage,
      totalMessages,
      totalPages: Math.max(1, Math.ceil(totalMessages / perPage)),
    },
  };
};

export const updateMessageStatus = async (actor, id, status) => {
  if (!["new", "replied"].includes(status)) {
    throw new ApiError(400, "Invalid message status");
  }

  const msg = await ContactMessage.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true }
  );

  if (!msg) {
    throw new ApiError(404, "Contact message not found");
  }

  await logAudit(
    actor,
    "message.status_updated",
    "contact_message",
    msg._id,
    `${msg.email} marked as ${status}`
  );

  return msg;
};

// 9. Analytics (Super Admin & Sub Admin only)
export const getAnalytics = async () => {
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const [dailyAgg, paymentAgg, topProductsAgg, categoryCounts] =
    await Promise.all([
      Order.aggregate([
        {
          $match: {
            status: { $ne: "cancelled" },
            createdAt: { $gte: fourteenDaysAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            revenue: { $sum: "$totalAmount" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: "cancelled" } } },
        {
          $group: {
            _id: "$paymentMethod",
            count: { $sum: 1 },
            revenue: { $sum: "$totalAmount" },
          },
        },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: "cancelled" } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.title",
            units: { $sum: "$items.quantity" },
            revenue: {
              $sum: { $multiply: ["$items.unitPrice", "$items.quantity"] },
            },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 8 },
      ]),
      Product.aggregate([
        {
          $group: {
            _id: "$category",
            products: { $sum: 1 },
            totalStock: { $sum: "$stock" },
            avgPrice: { $avg: "$price" },
          },
        },
        { $sort: { products: -1 } },
        { $limit: 10 },
      ]),
    ]);

  const dailyMap = new Map(dailyAgg.map((d) => [d._id, d]));
  const revenueTrend = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    const entry = dailyMap.get(key);
    revenueTrend.push({
      date: key,
      label,
      revenue: Number((entry?.revenue || 0).toFixed(2)),
      orders: entry?.orders || 0,
    });
  }

  return {
    revenueTrend,
    paymentBreakdown: paymentAgg.map((p) => ({
      method: p._id === "card" ? "Card Payment" : "Cash on Delivery",
      key: p._id,
      count: p.count,
      revenue: Number((p.revenue || 0).toFixed(2)),
    })),
    topProducts: topProductsAgg.map((p) => ({
      title: p._id,
      units: p.units,
      revenue: Number((p.revenue || 0).toFixed(2)),
    })),
    categoryBreakdown: categoryCounts.map((c) => ({
      category: c._id,
      products: c.products,
      totalStock: c.totalStock,
      avgPrice: Number((c.avgPrice || 0).toFixed(2)),
    })),
  };
};

// 10. Audit logs (sub_admin cannot see super_admin's actions)
export const getAuditLogs = async (actor, query = {}) => {
  const { page = 1, limit = 25 } = query;
  const currentPage = Math.max(1, Number(page));
  const perPage = Math.min(100, Math.max(1, Number(limit)));
  const skip = (currentPage - 1) * perPage;

  const filter = {};
  if (normalizeRole(actor?.role) !== ROLES.SUPER_ADMIN) {
    const superAdmins = await User.find({
      role: { $in: [ROLES.SUPER_ADMIN, "superadmin"] },
    }).select("_id");
    const superIds = superAdmins.map((u) => u._id);
    if (superIds.length > 0) {
      filter.actorId = { $nin: superIds };
    }
  }

  const [logs, totalLogs] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(perPage),
    AuditLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      currentPage,
      perPage,
      totalLogs,
      totalPages: Math.max(1, Math.ceil(totalLogs / perPage)),
    },
  };
};

// 11. First-admin bootstrap (creates initial super_admin)
export const getBootstrapStatus = async () => {
  const adminCount = await User.countDocuments({
    role: { $in: [ROLES.SUPER_ADMIN, "superadmin"] },
  });
  return { hasAdmin: adminCount > 0, adminCount };
};

export const bootstrapFirstAdmin = async (userId) => {
  const { hasAdmin } = await getBootstrapStatus();
  if (hasAdmin) {
    throw new ApiError(
      403,
      "A Super Admin account already exists. Ask the Super Admin to assign your role."
    );
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { role: ROLES.SUPER_ADMIN },
    { new: true }
  );

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  await logAudit(
    user,
    "admin.bootstrapped",
    "user",
    user._id,
    `Initial Super Admin setup completed for ${user.email}`
  );

  const obj = user.toObject();
  return {
    ...obj,
    role: ROLES.SUPER_ADMIN,
    permissions: getPermissionsForUser({ ...obj, role: ROLES.SUPER_ADMIN }),
  };
};
