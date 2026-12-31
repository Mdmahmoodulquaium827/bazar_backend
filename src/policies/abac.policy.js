export const ROLES = {
  CUSTOMER: "customer",
  EMPLOYEE: "employee",
  STAFF: "staff",
  MANAGER: "manager",
  SUB_ADMIN: "sub_admin",
  SUPER_ADMIN: "super_admin",
};

export const VALID_ROLES = [
  ROLES.CUSTOMER,
  ROLES.EMPLOYEE,
  ROLES.STAFF,
  ROLES.MANAGER,
  ROLES.SUB_ADMIN,
  ROLES.SUPER_ADMIN,
];

export const ROLE_LEVEL = {
  [ROLES.CUSTOMER]: 0,
  [ROLES.EMPLOYEE]: 1,
  [ROLES.STAFF]: 2,
  [ROLES.MANAGER]: 3,
  [ROLES.SUB_ADMIN]: 4,
  [ROLES.SUPER_ADMIN]: 5,
};

export const ROLE_LABELS = {
  [ROLES.CUSTOMER]: "Customer",
  [ROLES.EMPLOYEE]: "Employee",
  [ROLES.STAFF]: "Staff",
  [ROLES.MANAGER]: "Manager",
  [ROLES.SUB_ADMIN]: "Sub Admin",
  [ROLES.SUPER_ADMIN]: "Super Admin",
};

export const DEFAULT_SUPER_ADMIN_EMAILS = ["quaium827@gmail.com"];

/**
 * Returns true if the email is permanently designated as Super Admin
 * (via DEFAULT_SUPER_ADMIN_EMAILS or SUPER_ADMIN_EMAILS / ADMIN_EMAILS env vars).
 */
export function isSuperAdminEmail(email) {
  if (!email) return false;
  const normalized = String(email).trim().toLowerCase();
  const allowed = new Set(DEFAULT_SUPER_ADMIN_EMAILS);

  for (const raw of [
    process.env.SUPER_ADMIN_EMAILS || "",
    process.env.ADMIN_EMAILS || "",
  ]) {
    raw
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean)
      .forEach((entry) => allowed.add(entry));
  }

  return allowed.has(normalized);
}

/**
 * Normalize legacy role strings ("admin" -> "sub_admin", "superadmin" -> "super_admin").
 */
export function normalizeRole(role) {
  if (!role) return ROLES.CUSTOMER;
  const r = String(role).trim().toLowerCase();
  if (r === "superadmin" || r === "super_admin") return ROLES.SUPER_ADMIN;
  if (r === "admin" || r === "subadmin" || r === "sub_admin") {
    return ROLES.SUB_ADMIN;
  }
  if (r === "manager") return ROLES.MANAGER;
  if (r === "staff") return ROLES.STAFF;
  if (r === "employee") return ROLES.EMPLOYEE;
  return ROLES.CUSTOMER;
}

/**
 * Always resolves permanent Super Admin emails to "super_admin",
 * regardless of what role string is stored in MongoDB.
 */
export function resolveUserRole(user) {
  if (isSuperAdminEmail(user?.email)) {
    return ROLES.SUPER_ADMIN;
  }
  return normalizeRole(user?.role);
}

export function getRoleLevel(role) {
  return ROLE_LEVEL[normalizeRole(role)] ?? 0;
}

/**
 * Expand normalized roles to include legacy DB aliases for MongoDB queries.
 */
function expandLegacyAliases(roles) {
  const expanded = new Set(roles);
  if (expanded.has(ROLES.SUB_ADMIN)) {
    expanded.add("admin");
  }
  if (expanded.has(ROLES.SUPER_ADMIN)) {
    expanded.add("superadmin");
  }
  return Array.from(expanded);
}

export function canAccessAdminPanel(actor) {
  if (resolveUserRole(actor) === ROLES.SUPER_ADMIN) {
    return true;
  }
  if (
    actor?.sadminAccessStatus === "pending" ||
    actor?.sadminAccessStatus === "rejected"
  ) {
    return false;
  }
  return getRoleLevel(resolveUserRole(actor)) >= ROLE_LEVEL[ROLES.EMPLOYEE];
}

export function canManageProducts(actor) {
  return getRoleLevel(resolveUserRole(actor)) >= ROLE_LEVEL[ROLES.SUB_ADMIN];
}

export function canViewAnalytics(actor) {
  return getRoleLevel(resolveUserRole(actor)) >= ROLE_LEVEL[ROLES.SUB_ADMIN];
}

export function canViewAuditLogs(actor) {
  return getRoleLevel(resolveUserRole(actor)) >= ROLE_LEVEL[ROLES.SUB_ADMIN];
}

export function canAccessStaffPage(actor) {
  return getRoleLevel(resolveUserRole(actor)) >= ROLE_LEVEL[ROLES.SUB_ADMIN];
}

/**
 * Normalized roles strictly viewable by actor:
 * - super_admin: ALL roles
 * - everyone else: ONLY roles strictly lower than actor's own rank
 */
export function getViewableRoles(actor) {
  const role = resolveUserRole(actor);
  if (role === ROLES.SUPER_ADMIN) {
    return [...VALID_ROLES];
  }
  const actorLevel = getRoleLevel(role);
  return VALID_ROLES.filter((r) => ROLE_LEVEL[r] < actorLevel);
}

/**
 * Build MongoDB visibility filter enforcing strict peer/upward isolation.
 */
export function buildUserVisibilityFilter(actor, { includeSelf = false } = {}) {
  const actorRole = resolveUserRole(actor);
  if (actorRole === ROLES.SUPER_ADMIN) {
    return {};
  }

  const viewableDbRoles = expandLegacyAliases(getViewableRoles(actor));

  if (includeSelf && actor?._id) {
    return {
      $or: [
        { _id: actor._id },
        ...(viewableDbRoles.length > 0
          ? [{ role: { $in: viewableDbRoles } }]
          : []),
      ],
    };
  }

  if (viewableDbRoles.length === 0) {
    return { _id: null };
  }

  return { role: { $in: viewableDbRoles } };
}

/**
 * Check if actor is allowed to view target user's profile.
 */
export function canViewUserProfile(actor, target) {
  if (!actor || !target) return false;
  if (String(actor._id) === String(target._id)) return true;

  const actorRole = resolveUserRole(actor);
  if (actorRole === ROLES.SUPER_ADMIN) return true;

  return getRoleLevel(resolveUserRole(target)) < getRoleLevel(actorRole);
}

/**
 * Roles this actor is allowed to assign when promoting/demoting/removing position.
 */
export function getAssignableRoles(actor) {
  const role = resolveUserRole(actor);
  if (role === ROLES.SUPER_ADMIN) {
    return [
      ROLES.SUB_ADMIN,
      ROLES.MANAGER,
      ROLES.STAFF,
      ROLES.EMPLOYEE,
      ROLES.CUSTOMER,
    ];
  }
  if (role === ROLES.SUB_ADMIN) {
    return [ROLES.MANAGER, ROLES.STAFF, ROLES.EMPLOYEE, ROLES.CUSTOMER];
  }
  return [];
}

/**
 * Strict ABAC check for promoting, demoting, or removing a user's position.
 */
export function canManageUserRole(actor, target, nextRoleRaw) {
  if (!actor || !target) {
    return { allowed: false, reason: "Invalid actor or target user" };
  }

  const actorRole = resolveUserRole(actor);
  const targetRole = resolveUserRole(target);
  const nextRole = normalizeRole(nextRoleRaw);

  if (
    !VALID_ROLES.includes(String(nextRoleRaw || "").toLowerCase()) &&
    nextRoleRaw !== "admin"
  ) {
    return {
      allowed: false,
      reason: `Invalid role "${nextRoleRaw}". Must be one of: ${VALID_ROLES.join(", ")}`,
    };
  }

  if (String(actor._id) === String(target._id)) {
    return { allowed: false, reason: "You cannot modify your own role" };
  }

  if (isSuperAdminEmail(target.email)) {
    return {
      allowed: false,
      reason: "Permanent Super Admin account cannot be modified",
    };
  }

  if (actorRole !== ROLES.SUPER_ADMIN && actorRole !== ROLES.SUB_ADMIN) {
    return {
      allowed: false,
      reason:
        "Only Super Admin and Sub Admin can promote, demote, or remove positions",
    };
  }

  if (targetRole === ROLES.SUPER_ADMIN) {
    return {
      allowed: false,
      reason: "Super Admin accounts cannot be modified",
    };
  }

  if (getRoleLevel(targetRole) >= getRoleLevel(actorRole)) {
    return {
      allowed: false,
      reason: `A ${ROLE_LABELS[actorRole]} cannot manage a ${ROLE_LABELS[targetRole]}`,
    };
  }

  const assignable = getAssignableRoles(actor);
  if (!assignable.includes(nextRole)) {
    return {
      allowed: false,
      reason: `A ${ROLE_LABELS[actorRole]} cannot assign the ${ROLE_LABELS[nextRole]} role`,
    };
  }

  return { allowed: true, normalizedNextRole: nextRole };
}

/**
 * Returns the full computed capability object attached to /users/me responses.
 */
export function getPermissionsForUser(actor) {
  const role = resolveUserRole(actor);
  return {
    role,
    level: getRoleLevel(role),
    label: ROLE_LABELS[role] || "Customer",
    isSuperAdmin: role === ROLES.SUPER_ADMIN,
    sadminAccessStatus:
      role === ROLES.SUPER_ADMIN
        ? "approved"
        : actor?.sadminAccessStatus || "none",
    canAccessPanel: canAccessAdminPanel(actor),
    canManageRoles: canAccessStaffPage(actor),
    canManageProducts: canManageProducts(actor),
    canViewAnalytics: canViewAnalytics(actor),
    canViewAuditLogs: canViewAuditLogs(actor),
    viewableRoles: getViewableRoles(actor),
    assignableRoles: getAssignableRoles(actor),
  };
}
