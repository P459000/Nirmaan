const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    source: {
      type: String,
      trim: true,
      uppercase: true,
      default: "SYSTEM",
      index: true,
    },
    entityType: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      index: true,
    },
    entityId: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      index: true,
    },
    previousValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    newValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model("AuditLog", auditLogSchema);
