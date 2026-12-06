const mongoose = require("mongoose");
const properties = require("../config/properties");

const recommendationSchema = new mongoose.Schema(
  {
    beneficiaryId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    recommendedProgram: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    reason: {
      type: String,
      trim: true,
      default: "",
    },
    ruleMatched: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    status: {
      type: String,
      trim: true,
      uppercase: true,
      default: "PENDING_REVIEW",
      enum: properties.tracker.recommendations.statuses,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewNotes: {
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

recommendationSchema.index(
  { beneficiaryId: 1, recommendedProgram: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["PENDING_REVIEW", "APPROVED"] },
    },
  },
);

module.exports = mongoose.model("Recommendation", recommendationSchema);
