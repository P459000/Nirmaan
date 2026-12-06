const jwt = require("jsonwebtoken");
const properties = require("../config/properties");

const requireAuth = (req, res, next) => {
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
    return res.status(401).json({
      success: false,
      message: "Authentication required",
      errors: [],
    });
  }

  try {
    const payload = jwt.verify(token, properties.auth.jwtSecret);
    req.user = {
      username: payload.username,
      fullName: payload.fullName,
      role: payload.role,
    };
    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
      errors: [],
    });
  }
};

const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
      errors: [],
    });
  }

  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Forbidden",
      errors: [],
    });
  }

  return next();
};

module.exports = {
  requireAuth,
  authorizeRoles,
};
