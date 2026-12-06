const mongoose = require("mongoose");
const properties = require("../config/properties");

const alertSchema = new mongoose.Schema(
  {
    alertId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    beneficiaryId: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      index: true,
    },
    type: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      enum: properties.tracker.alerts.types,
    },
    programCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      index: true,
    },
    severity: {
      type: String,
      trim: true,
      uppercase: true,
      default: "LOW",
      enum: properties.tracker.alerts.severities,
    },
    message: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      trim: true,
      uppercase: true,
      default: "OPEN",
      enum: properties.tracker.alerts.statuses,
    },
    fingerprint: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model("Alert", alertSchema);
