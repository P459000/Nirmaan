const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema(
  {
    state: {
      type: String,
      required: true,
      trim: true,
    },
    district: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false },
);

const beneficiarySchema = new mongoose.Schema(
  {
    beneficiaryId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      trim: true,
      default: "",
    },
    dateOfBirth: {
      type: Date,
      required: true,
    },
    phone: {
      type: String,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      index: true,
    },
    aadhaarNumber: {
      type: String,
      trim: true,
      index: true,
    },
    location: {
      type: locationSchema,
      required: true,
    },
    educationLevel: {
      type: String,
      required: true,
      trim: true,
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
      index: true,
    },
    identityVerification: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    donorId: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      index: true,
    },
    donorName: {
      type: String,
      trim: true,
      default: "",
    },
    consentGiven: {
      type: Boolean,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model("Beneficiary", beneficiarySchema);
