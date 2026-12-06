const mongoose = require("mongoose");

const idempotencyRecordSchema = new mongoose.Schema(
  {
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    endpoint: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    requestHash: {
      type: String,
      required: true,
      trim: true,
    },
    responseStatus: {
      type: Number,
      required: true,
      default: 200,
    },
    responseBody: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

idempotencyRecordSchema.index({ idempotencyKey: 1, endpoint: 1 }, { unique: true });

module.exports = mongoose.model("IdempotencyRecord", idempotencyRecordSchema);
