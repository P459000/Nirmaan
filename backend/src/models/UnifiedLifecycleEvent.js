const mongoose = require("mongoose");
const properties = require("../config/properties");

const unifiedLifecycleEventSchema = new mongoose.Schema(
  {
    eventId: {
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
    enrollmentId: {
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
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    status: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    milestone: {
      type: String,
      trim: true,
      default: "",
    },
    occurredAt: {
      type: Date,
      default: Date.now,
    },
    sourceSystem: {
      type: String,
      trim: true,
      uppercase: true,
      default: properties.webhook.sourceSystem,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model("UnifiedLifecycleEvent", unifiedLifecycleEventSchema);
