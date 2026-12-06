const mongoose = require("mongoose");
const properties = require("../config/properties");

const ENROLLMENT_STATUSES = properties.enrollment.statuses;

const programEnrollmentSchema = new mongoose.Schema(
  {
    enrollmentId: {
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
    programCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    status: {
      type: String,
      required: true,
      enum: ENROLLMENT_STATUSES,
      default: properties.enrollment.defaultStatus,
    },
    enrollmentDate: {
      type: Date,
      required: true,
    },
    completionPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    currentMilestone: {
      type: String,
      trim: true,
      default: "",
    },
    coordinatorName: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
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

programEnrollmentSchema.index({ beneficiaryId: 1, programCode: 1, status: 1 });

module.exports = {
  ProgramEnrollment: mongoose.model("ProgramEnrollment", programEnrollmentSchema),
  ENROLLMENT_STATUSES,
};
