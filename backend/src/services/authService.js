const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const properties = require("../config/properties");
const { User, USER_ROLES } = require("../models/User");
const Counter = require("../models/Counter");
const { logAudit } = require("./auditService");

const USERNAME_REGEX = /^[a-z0-9._-]{3,30}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

const toAuthUserDto = (user) => ({
  username: user.username,
  fullName: user.fullName,
  role: user.role,
});

const toUserDto = (user) => ({
  userId: user.userId,
  username: user.username,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  active: user.active,
  createdBy: user.createdBy,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
});

const validationError = (errors, statusCode = 400) => {
  const error = new Error(statusCode === 409 ? "Duplicate user" : "Validation failed");
  error.statusCode = statusCode;
  error.errors = errors;
  return error;
};

const generateUserId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { key: "user" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  return `USR-${1000 + counter.seq}`;
};

// Creates the demo users once, when the users collection is empty.
let defaultsReady = null;
const ensureDefaultUsers = async () => {
  // A running check is shared, so parallel logins do not create users twice.
  if (!defaultsReady) {
    defaultsReady = (async () => {
      if (await User.countDocuments({}, { limit: 1 })) return;
      for (const demo of properties.auth.demoUsers) {
        await User.updateOne(
          { username: demo.username },
          {
            $setOnInsert: {
              userId: await generateUserId(),
              username: demo.username,
              fullName: demo.fullName,
              email: `${demo.username}@nirmaan.demo`,
              role: demo.role,
              passwordHash: demo.passwordHash,
              createdBy: "SYSTEM",
            },
          },
          { upsert: true },
        );
      }
    })().finally(() => {
      defaultsReady = null;
    });
  }
  return defaultsReady;
};

const authenticateUser = async (username, password) => {
  await ensureDefaultUsers();
  const user = await User.findOne({ username: String(username || "").trim().toLowerCase() });

  if (!user || !user.active) {
    return null;
  }

  const matches = await bcrypt.compare(String(password || ""), user.passwordHash);
  if (!matches) {
    return null;
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = jwt.sign(
    { username: user.username, role: user.role, fullName: user.fullName },
    properties.auth.jwtSecret,
    { expiresIn: properties.auth.tokenExpiresIn },
  );

  return { accessToken, user: toAuthUserDto(user) };
};

const getUserFromTokenPayload = (payload) => ({
  username: payload.username,
  fullName: payload.fullName,
  role: payload.role,
});

const listUsers = async () => {
  await ensureDefaultUsers();
  const users = await User.find({}).sort({ createdAt: 1 });
  return users.map(toUserDto);
};

const createUser = async (payload = {}, actor = "SYSTEM") => {
  const username = String(payload.username || "").trim().toLowerCase();
  const fullName = String(payload.fullName || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  const role = String(payload.role || "").trim().toUpperCase();
  const password = String(payload.password || "");
  const errors = [];

  if (!USERNAME_REGEX.test(username)) {
    errors.push("Username must be 3-30 characters: lower-case letters, digits, dot, dash or underscore");
  }
  if (!fullName) errors.push("Full name is required");
  if (email && !EMAIL_REGEX.test(email)) errors.push("Email format is invalid");
  if (!USER_ROLES.includes(role)) errors.push(`Role must be one of: ${USER_ROLES.join(", ")}`);
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.push(`Password must have at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  if (errors.length) throw validationError(errors);

  await ensureDefaultUsers();
  if (await User.exists({ username })) {
    throw validationError([`Username "${username}" already exists`], 409);
  }

  const user = await User.create({
    userId: await generateUserId(),
    username,
    fullName,
    email,
    role,
    passwordHash: await bcrypt.hash(password, 10),
    createdBy: actor,
  });

  await logAudit({
    action: "USER_CREATED",
    source: actor,
    entityType: "USER",
    entityId: user.userId,
    newValue: { username, role },
  });

  return toUserDto(user);
};

// Admin changes a user's role, active status, or password.
const updateUser = async (userId, payload = {}, actor = "SYSTEM") => {
  const user = await User.findOne({ userId: String(userId || "").toUpperCase() });
  if (!user) return null;

  const errors = [];
  const before = { role: user.role, active: user.active };

  if (payload.role !== undefined) {
    const role = String(payload.role).toUpperCase();
    if (!USER_ROLES.includes(role)) errors.push(`Role must be one of: ${USER_ROLES.join(", ")}`);
    else user.role = role;
  }
  if (payload.active !== undefined) user.active = payload.active === true;
  if (payload.fullName !== undefined && String(payload.fullName).trim()) {
    user.fullName = String(payload.fullName).trim();
  }
  if (payload.password !== undefined) {
    if (String(payload.password).length < MIN_PASSWORD_LENGTH) {
      errors.push(`Password must have at least ${MIN_PASSWORD_LENGTH} characters`);
    } else {
      user.passwordHash = await bcrypt.hash(String(payload.password), 10);
    }
  }

  // An admin cannot lock themself out.
  if (user.username === actor && (user.role !== "ADMIN" || !user.active)) {
    errors.push("You cannot remove your own admin role or deactivate yourself");
  }

  // Keep at least one active admin.
  if (before.role === "ADMIN" && before.active && (user.role !== "ADMIN" || !user.active)) {
    const otherAdmins = await User.countDocuments({
      role: "ADMIN",
      active: true,
      userId: { $ne: user.userId },
    });
    if (!otherAdmins) errors.push("At least one active admin must remain");
  }

  if (errors.length) throw validationError(errors);

  await user.save();
  await logAudit({
    action: "USER_UPDATED",
    source: actor,
    entityType: "USER",
    entityId: user.userId,
    previousValue: before,
    newValue: { role: user.role, active: user.active, passwordChanged: payload.password !== undefined },
  });

  return toUserDto(user);
};

module.exports = {
  USER_ROLES,
  authenticateUser,
  getUserFromTokenPayload,
  ensureDefaultUsers,
  listUsers,
  createUser,
  updateUser,
};
