const Counter = require("../models/Counter");
const Beneficiary = require("../models/Beneficiary");
const { ProgramEnrollment } = require("../models/ProgramEnrollment");
const LifecycleEvent = require("../models/LifecycleEvent");
const UnifiedBeneficiary = require("../models/UnifiedBeneficiary");
const UnifiedEnrollment = require("../models/UnifiedEnrollment");
const UnifiedLifecycleEvent = require("../models/UnifiedLifecycleEvent");
const DuplicateReview = require("../models/DuplicateReview");
const { logAudit } = require("./auditService");

const DUPLICATE_REVIEW_STATUSES = [
  "PENDING_REVIEW",
  "CONFIRMED_NEW",
  "MERGED",
  "REJECTED",
];

const findPotentialDuplicate = async (payload = {}) => {
  const phone = payload.phone ? String(payload.phone).trim() : "";
  const email = payload.email ? String(payload.email).trim().toLowerCase() : "";
  const aadhaarNumber = payload.aadhaarNumber
    ? String(payload.aadhaarNumber).replace(/\s+/g, "")
    : "";

  const checks = [];
  if (phone) {
    checks.push({ phone });
  }
  if (email) {
    checks.push({ email });
  }
  if (aadhaarNumber) {
    checks.push({ aadhaarNumber });
  }

  if (!checks.length) {
    return null;
  }

  const existing = await Beneficiary.findOne({ $or: checks }).lean();
  return existing || null;
};

const generateReviewId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { key: "duplicate-review" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  const serial = 10000 + counter.seq;
  return `DUP-${serial}`;
};

const toDto = (item) => ({
  id: item._id,
  reviewId: item.reviewId,
  incomingPayload: item.incomingPayload,
  matchedBeneficiaryId: item.matchedBeneficiaryId,
  status: item.status,
  decisions: item.decisions,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

const createDuplicateReview = async (payload = {}, actor = "SYSTEM") => {
  const existing = await findPotentialDuplicate(payload);

  if (!existing) {
    return null;
  }

  const reviewId = await generateReviewId();

  const created = await DuplicateReview.create({
    reviewId,
    incomingPayload: payload,
    matchedBeneficiaryId: existing.beneficiaryId,
    status: "PENDING_REVIEW",
    decisions: [
      {
        action: "POTENTIAL_DUPLICATE_DETECTED",
        actor,
        notes: "Potential duplicate detected by identity/contact match",
      },
    ],
  });

  await logAudit({
    action: "DUPLICATE_DETECTED",
    source: actor,
    entityType: "DUPLICATE_REVIEW",
    entityId: created.reviewId,
    newValue: { status: created.status },
    metadata: {
      matchedBeneficiaryId: created.matchedBeneficiaryId,
    },
  });

  return toDto(created);
};

const listDuplicateReviews = async (filters = {}) => {
  const query = {};

  if (filters.status) {
    query.status = String(filters.status).toUpperCase();
  }

  const rows = await DuplicateReview.find(query).sort({ createdAt: -1 });
  return rows.map(toDto);
};

const mergeBeneficiaryRecords = async ({ sourceBeneficiaryId, targetBeneficiaryId }) => {
  const sourceId = String(sourceBeneficiaryId || "").toUpperCase();
  const targetId = String(targetBeneficiaryId || "").toUpperCase();

  if (!sourceId || !targetId || sourceId === targetId) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = ["sourceBeneficiaryId and targetBeneficiaryId must be different"];
    throw error;
  }

  const [source, target] = await Promise.all([
    Beneficiary.findOne({ beneficiaryId: sourceId }),
    Beneficiary.findOne({ beneficiaryId: targetId }),
  ]);

  if (!source || !target) {
    const error = new Error("Validation failed");
    error.statusCode = 404;
    error.errors = ["Both source and target beneficiary records must exist"];
    throw error;
  }

  await Promise.all([
    ProgramEnrollment.updateMany({ beneficiaryId: sourceId }, { $set: { beneficiaryId: targetId } }),
    LifecycleEvent.updateMany({ beneficiaryId: sourceId }, { $set: { beneficiaryId: targetId } }),
    UnifiedEnrollment.updateMany({ beneficiaryId: sourceId }, { $set: { beneficiaryId: targetId } }),
    UnifiedLifecycleEvent.updateMany({ beneficiaryId: sourceId }, { $set: { beneficiaryId: targetId } }),
  ]);

  await Promise.all([
    Beneficiary.deleteOne({ beneficiaryId: sourceId }),
    UnifiedBeneficiary.deleteOne({ beneficiaryId: sourceId }),
  ]);
};

const decideDuplicateReview = async (reviewId, payload = {}, actor = "SYSTEM") => {
  const normalizedId = String(reviewId || "").toUpperCase();
  const action = String(payload.action || "").toUpperCase();

  const review = await DuplicateReview.findOne({ reviewId: normalizedId });
  if (!review) {
    return null;
  }

  if (review.status !== "PENDING_REVIEW") {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = ["Review is already closed"];
    throw error;
  }

  const nextStatusByAction = {
    CONFIRM_NEW: "CONFIRMED_NEW",
    MERGE: "MERGED",
    REJECT: "REJECTED",
  };

  const nextStatus = nextStatusByAction[action];

  if (!nextStatus || !DUPLICATE_REVIEW_STATUSES.includes(nextStatus)) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = ["action must be one of: CONFIRM_NEW, MERGE, REJECT"];
    throw error;
  }

  if (action === "MERGE") {
    await mergeBeneficiaryRecords({
      sourceBeneficiaryId: payload.sourceBeneficiaryId,
      targetBeneficiaryId: payload.targetBeneficiaryId || review.matchedBeneficiaryId,
    });
  }

  review.status = nextStatus;
  review.decisions.push({
    action,
    actor,
    notes: String(payload.notes || "").trim(),
  });

  await review.save();

  await logAudit({
    action: "DUPLICATE_DECISION_RECORDED",
    source: actor,
    entityType: "DUPLICATE_REVIEW",
    entityId: review.reviewId,
    newValue: { status: review.status, action },
    metadata: {
      matchedBeneficiaryId: review.matchedBeneficiaryId,
      sourceBeneficiaryId: payload.sourceBeneficiaryId || "",
      targetBeneficiaryId: payload.targetBeneficiaryId || review.matchedBeneficiaryId,
    },
  });

  return toDto(review);
};

module.exports = {
  findPotentialDuplicate,
  createDuplicateReview,
  listDuplicateReviews,
  decideDuplicateReview,
};
