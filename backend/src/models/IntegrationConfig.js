const mongoose = require("mongoose");

const integrationConfigSchema = new mongoose.Schema(
  {
    integrationName: {
      type: String,
      required: true,
      trim: true,
    },
    programmeCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    apiCredentialKey: {
      type: String,
      trim: true,
      default: "",
    },
    webhookUrl: {
      type: String,
      trim: true,
      default: "",
    },
    webhookSecret: {
      type: String,
      trim: true,
      default: "",
    },
    subscribedEvents: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      trim: true,
      uppercase: true,
      default: "ACTIVE",
      index: true,
    },
    lastSuccessfulCommunicationAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

integrationConfigSchema.index({ integrationName: 1, programmeCode: 1 }, { unique: true });

module.exports = mongoose.model("IntegrationConfig", integrationConfigSchema);
