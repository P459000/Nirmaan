const mongoose = require("mongoose");
const properties = require("../config/properties");

const unifiedBeneficiarySchema = new mongoose.Schema(
  {
    beneficiaryId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    fullName: {
      type: String,
      trim: true,
      default: "",
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    aadhaarNumber: {
      type: String,
      trim: true,
      default: "",
    },
    location: {
      state: { type: String, trim: true, default: "" },
      district: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, default: "" },
    },
    fatherName: {
      type: String,
      trim: true,
      default: "",
    },
    apaarId: {
      type: String,
      trim: true,
      default: "",
    },
    donorId: {
      type: String,
      trim: true,
      default: "",
    },
    donorName: {
      type: String,
      trim: true,
      default: "",
    },
    educationLevel: {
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

module.exports = mongoose.model("UnifiedBeneficiary", unifiedBeneficiarySchema);
