const jwt = require("jsonwebtoken");
const properties = require("../config/properties");
const { User } = require("../models/User");
const { ensureDefaultUsers } = require("../services/authService");

const deny = (res, statusCode, message) =>
  res.status(statusCode).json({ success: false, message, errors: [] });

const requireAuth = async (req, res, next) => {
  const internalSecret = req.header("X-Internal-Service-Secret");

  if (internalSecret && internalSecret === properties.auth.internalServiceSecret) {
    req.user = {
      username: "internal-service",
      fullName: "Internal Service",
      role: "ADMIN",
    };
    return next();
  }

  const authHeader = req.header("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!token) {
    return deny(res, 401, "Authentication required");
  }

  let payload;
  try {
    payload = jwt.verify(token, properties.auth.jwtSecret);
  } catch (error) {
    return deny(res, 401, "Invalid or expired token");
  }

  try {
    // Read the current role, so an admin's change applies at once.
    await ensureDefaultUsers();
    const user = await User.findOne({ username: payload.username }).lean();
    if (!user || !user.active) {
      return deny(res, 401, "Account is inactive or no longer exists");
    }

    req.user = {
      username: user.username,
      fullName: user.fullName,
      role: user.role,
    };
    return next();
  } catch (error) {
    return next(error);
  }
};

// Permission levels:
// view          ADMIN, PROGRAMME_OPERATOR, VIEWER  (read only)
// edit          ADMIN, PROGRAMME_OPERATOR          (create, update, decide)
// adminSection  ADMIN, PROGRAMME_OPERATOR          (systems, audit, integrations config, users list)
// manageUsers   ADMIN                              (create users, change roles)
const PERMISSIONS = {
  view: ["ADMIN", "PROGRAMME_OPERATOR", "VIEWER"],
  edit: ["ADMIN", "PROGRAMME_OPERATOR"],
  adminSection: ["ADMIN", "PROGRAMME_OPERATOR"],
  manageUsers: ["ADMIN"],
};

const requirePermission = (permission) => (req, res, next) => {
  if (!req.user) {
    return deny(res, 401, "Authentication required");
  }

  if (!PERMISSIONS[permission].includes(req.user.role)) {
    return deny(res, 403, "Forbidden");
  }

  return next();
};

const canView = requirePermission("view");
const canEdit = requirePermission("edit");
const canSeeAdminSection = requirePermission("adminSection");
const canManageUsers = requirePermission("manageUsers");

module.exports = {
  PERMISSIONS,
  requireAuth,
  requirePermission,
  canView,
  canEdit,
  canSeeAdminSection,
  canManageUsers,
};
