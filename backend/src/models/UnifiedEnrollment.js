const mongoose = require("mongoose");
const properties = require("../config/properties");

const unifiedEnrollmentSchema = new mongoose.Schema(
  {
    enrollmentId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    beneficiaryId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    programCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    status: {
      type: String,
      trim: true,
      uppercase: true,
      default: "REGISTERED",
    },
    completionPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    currentMilestone: {
      type: String,
      trim: true,
      default: "",
    },
    sourceSystem: {
      type: String,
      trim: true,
      uppercase: true,
      default: properties.webhook.sourceSystem,
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model("UnifiedEnrollment", unifiedEnrollmentSchema);
