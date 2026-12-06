const mongoose = require("mongoose");
const properties = require("../config/properties");

const lifecycleEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    eventType: {
      type: String,
      required: true,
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
      index: true,
    },
    previousStatus: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },
    newStatus: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    milestone: {
      type: String,
      trim: true,
      default: "",
    },
    completionPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    sourceSystem: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      default: properties.webhook.sourceSystem,
    },
    occurredAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model("LifecycleEvent", lifecycleEventSchema);
