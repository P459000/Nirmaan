const mongoose = require("mongoose");
const properties = require("../config/properties");

const processedWebhookEventSchema = new mongoose.Schema(
  {
    sourceSystem: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    eventId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    eventType: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    beneficiaryId: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      index: true,
    },
    enrollmentId: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      index: true,
    },
    programCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      index: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      trim: true,
      uppercase: true,
      default: "RECEIVED",
      enum: properties.tracker.integration.statuses,
    },
    receivedAt: {
      type: Date,
      default: Date.now,
    },
    processedAt: {
      type: Date,
      default: null,
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    errorMessage: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

processedWebhookEventSchema.index({ sourceSystem: 1, eventId: 1 }, { unique: true });

module.exports = mongoose.model("ProcessedWebhookEvent", processedWebhookEventSchema);
