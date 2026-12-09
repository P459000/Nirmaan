const mongoose = require("mongoose");

const duplicateDecisionSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    actor: {
      type: String,
      trim: true,
      default: "SYSTEM",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const duplicateReviewSchema = new mongoose.Schema(
  {
    reviewId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    incomingPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    matchedBeneficiaryId: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      index: true,
    },
    matchScore: {
      type: Number,
      default: null,
    },
    matchBand: {
      type: String,
      default: "",
    },
    matchBreakdown: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    matchNotes: {
      type: [String],
      default: [],
    },
    idProof: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    status: {
      type: String,
      trim: true,
      uppercase: true,
      default: "PENDING_REVIEW",
      index: true,
    },
    decisions: {
      type: [duplicateDecisionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model("DuplicateReview", duplicateReviewSchema);
