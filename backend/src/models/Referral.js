const mongoose = require("mongoose");

const referralStatusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
    actor: {
      type: String,
      trim: true,
      default: "SYSTEM",
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const referralSchema = new mongoose.Schema(
  {
    referralId: {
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
    sourceProgramCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    targetProgramCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    sourceSystem: {
      type: String,
      trim: true,
      uppercase: true,
      default: "PROGRAMME_PORTAL",
    },
    reason: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    supportingInfo: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      default: "SUBMITTED",
      index: true,
    },
    statusHistory: {
      type: [referralStatusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model("Referral", referralSchema);
