const mongoose = require("mongoose");

// Three roles:
// ADMIN: everything, and the only role that can create users or change roles.
// PROGRAMME_OPERATOR: everything except user management.
// VIEWER: read only, and no access to the admin section.
const USER_ROLES = ["ADMIN", "PROGRAMME_OPERATOR", "VIEWER"];

const userSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: "" },
    role: { type: String, required: true, enum: USER_ROLES },
    passwordHash: { type: String, required: true },
    active: { type: Boolean, default: true },
    createdBy: { type: String, default: "SYSTEM" },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

module.exports = {
  User: mongoose.model("User", userSchema),
  USER_ROLES,
};
