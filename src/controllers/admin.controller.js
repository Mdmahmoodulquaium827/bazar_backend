import * as adminService from "../services/admin.service.js";

export const getBootstrapStatus = async (req, res, next) => {
  try {
    const status = await adminService.getBootstrapStatus();
    res.status(200).json({
      success: true,
      message: "Bootstrap status retrieved",
      data: status,
    });
  } catch (error) {
    next(error);
  }
};

export const bootstrapFirstAdmin = async (req, res, next) => {
  try {
    const user = await adminService.bootstrapFirstAdmin(req.user._id);
    res.status(200).json({
      success: true,
      message: "Super Admin access granted successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const getOverview = async (req, res, next) => {
  try {
    const data = await adminService.getOverviewStats();
    res.status(200).json({
      success: true,
      message: "Overview stats retrieved successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getOrders = async (req, res, next) => {
  try {
    const result = await adminService.getAdminOrders(req.query);
    res.status(200).json({
      success: true,
      message: "Orders retrieved successfully",
      data: result.orders,
      statusCounts: result.statusCounts,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const getOrderById = async (req, res, next) => {
  try {
    const order = await adminService.getAdminOrderById(req.params.id);
    res.status(200).json({
      success: true,
      message: "Order retrieved successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const createOrder = async (req, res, next) => {
  try {
    const order = await adminService.createAdminOrder(req.user, req.body);
    res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const order = await adminService.updateOrderStatus(
      req.user,
      req.params.id,
      req.body.status
    );
    res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomers = async (req, res, next) => {
  try {
    const result = await adminService.getAdminCustomers(req.user, req.query);
    res.status(200).json({
      success: true,
      message: "Customers retrieved successfully",
      data: result.customers,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const getStaff = async (req, res, next) => {
  try {
    const result = await adminService.getAdminStaff(req.user, req.query);
    res.status(200).json({
      success: true,
      message: "Staff directory retrieved successfully",
      data: result.staff,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    const user = await adminService.getAdminUserById(req.user, req.params.id);
    res.status(200).json({
      success: true,
      message: "User profile retrieved successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const user = await adminService.updateUserRole(
      req.user,
      req.params.id,
      req.body.role
    );
    res.status(200).json({
      success: true,
      message: "User role updated successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const requestAccess = async (req, res, next) => {
  try {
    const user = await adminService.requestPanelAccess(req.user._id);
    res.status(200).json({
      success: true,
      message: "Access request submitted successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const getAccessRequests = async (req, res, next) => {
  try {
    const requests = await adminService.getPendingAccessRequests(req.user);
    res.status(200).json({
      success: true,
      message: "Pending access requests retrieved successfully",
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

export const approveAccessRequest = async (req, res, next) => {
  try {
    const user = await adminService.approveAccessRequest(
      req.user,
      req.params.id,
      req.body.role
    );
    res.status(200).json({
      success: true,
      message: "Access request approved successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const rejectAccessRequest = async (req, res, next) => {
  try {
    const user = await adminService.rejectAccessRequest(
      req.user,
      req.params.id
    );
    res.status(200).json({
      success: true,
      message: "Access request declined",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const result = await adminService.getAdminMessages(req.query);
    res.status(200).json({
      success: true,
      message: "Messages retrieved successfully",
      data: result.messages,
      newCount: result.newCount,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const updateMessageStatus = async (req, res, next) => {
  try {
    const message = await adminService.updateMessageStatus(
      req.user,
      req.params.id,
      req.body.status
    );
    res.status(200).json({
      success: true,
      message: "Message status updated successfully",
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

export const getAnalytics = async (req, res, next) => {
  try {
    const data = await adminService.getAnalytics();
    res.status(200).json({
      success: true,
      message: "Analytics retrieved successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getAuditLogs = async (req, res, next) => {
  try {
    const result = await adminService.getAuditLogs(req.user, req.query);
    res.status(200).json({
      success: true,
      message: "Audit logs retrieved successfully",
      data: result.logs,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};
