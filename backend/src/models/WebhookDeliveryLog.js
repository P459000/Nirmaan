const mongoose = require("mongoose");
const properties = require("../config/properties");

const webhookDeliveryLogSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    sourceSystem: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      default: properties.webhook.sourceSystem,
    },
    destination: {
      type: String,
      trim: true,
      default: "",
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      trim: true,
      uppercase: true,
      default: "PENDING",
    },
    responseStatusCode: {
      type: Number,
      default: null,
    },
    errorMessage: {
      type: String,
      trim: true,
      default: "",
    },
    attemptedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model("WebhookDeliveryLog", webhookDeliveryLogSchema);
