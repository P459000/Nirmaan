const Counter = require("../models/Counter");
const Beneficiary = require("../models/Beneficiary");
const { ProgramEnrollment } = require("../models/ProgramEnrollment");
const LifecycleEvent = require("../models/LifecycleEvent");
const UnifiedBeneficiary = require("../models/UnifiedBeneficiary");
const UnifiedEnrollment = require("../models/UnifiedEnrollment");
const UnifiedLifecycleEvent = require("../models/UnifiedLifecycleEvent");
const DuplicateReview = require("../models/DuplicateReview");
const { logAudit } = require("./auditService");
const {
  MIN_REPORTED_SCORE,
  normalizeApaar,
  normalizeName,
  normalizePhone,
  scoreMatch,
} = require("./matchScoringService");

const DUPLICATE_REVIEW_STATUSES = [
  "PENDING_REVIEW",
  "CONFIRMED_NEW",
  "MERGED",
  "REJECTED",
];

// Documents a staff member can check by hand to confirm identity.
const ID_PROOF_TYPES = {
  APAAR_CARD: "APAAR ID card",
  AADHAAR_CARD: "Aadhaar card (see only, do not record the number)",
  BIRTH_CERTIFICATE: "Birth certificate",
  SCHOOL_ID: "School ID card",
  TRANSFER_CERTIFICATE: "School transfer / leaving certificate",
  MARKS_MEMO: "Class 10 / 12 marks memo",
  RATION_CARD: "Ration card",
  VOTER_ID: "Voter ID",
  PAN_CARD: "PAN card",
  DRIVING_LICENCE: "Driving licence",
  PASSPORT: "Passport",
  DISABILITY_CERTIFICATE: "Disability certificate (UDID)",
  OTHER: "Other document",
};

// Returns a clean ID proof record, or null when the check is incomplete.
// Only the last 4 characters of the document number are kept.
const normalizeIdProof = (value) => {
  if (!value || typeof value !== "object") return null;
  const documentType = String(value.documentType || "").toUpperCase();
  if (!ID_PROOF_TYPES[documentType] || value.verified !== true) return null;

  const last4 = String(value.documentLast4 || "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-4)
    .toUpperCase();

  return {
    documentType,
    label: `${ID_PROOF_TYPES[documentType]}${last4 ? ` ending ${last4}` : ""}`,
    documentLast4: last4,
    notes: String(value.notes || "").trim().slice(0, 500),
  };
};

const escapeRegex =(value = "") => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Finds existing beneficiaries that may be the same person, scored by
// name, date of birth, father's name, APAAR ID, mobile and email.
// Aadhaar is not used.
const findPotentialMatches = async (payload = {}, { excludeBeneficiaryId, limit = 5 } = {}) => {
  const phone = normalizePhone(payload.phone);
  const email = payload.email ? String(payload.email).trim().toLowerCase() : "";
  const apaarId = normalizeApaar(payload.apaarId);
  const fullName =
    payload.fullName || [payload.firstName, payload.lastName].filter(Boolean).join(" ");
  const nameTokens = normalizeName(fullName).split(" ").filter((token) => token.length >= 3);
  const fatherTokens = normalizeName(payload.fatherName).split(" ").filter((t) => t.length >= 3);

  // Wide first filter. The score decides the result.
  const checks = [];
  if (phone) checks.push({ phone });
  if (email) checks.push({ email });
  if (apaarId) checks.push({ apaarId });
  if (payload.dateOfBirth && !Number.isNaN(new Date(payload.dateOfBirth).getTime())) {
    checks.push({ dateOfBirth: new Date(payload.dateOfBirth) });
  }
  nameTokens.forEach((token) => {
    const prefix = new RegExp(`^${escapeRegex(token.slice(0, 3))}`, "i");
    checks.push({ firstName: prefix }, { lastName: prefix });
  });
  fatherTokens.forEach((token) => {
    checks.push({ fatherName: new RegExp(escapeRegex(token), "i") });
  });

  if (!checks.length) {
    return [];
  }

  const query = { $or: checks };
  if (excludeBeneficiaryId) {
    query.beneficiaryId = { $ne: String(excludeBeneficiaryId).toUpperCase() };
  }

  const candidates = await Beneficiary.find(query).limit(300).lean();

  return candidates
    .map((existing) => ({
      beneficiaryId: existing.beneficiaryId,
      fullName: `${existing.firstName || ""} ${existing.lastName || ""}`.trim(),
      dateOfBirth: existing.dateOfBirth,
      fatherName: existing.fatherName || "",
      apaarId: existing.apaarId || "",
      phone: existing.phone,
      email: existing.email,
      ...scoreMatch(payload, existing),
    }))
    .filter((item) => item.score >= MIN_REPORTED_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
};

const findPotentialDuplicate = async (payload = {}) => {
  const [best] = await findPotentialMatches(payload, { limit: 1 });
  return best || null;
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
  matchScore: item.matchScore ?? null,
  matchBand: item.matchBand || "",
  matchBreakdown: item.matchBreakdown || [],
  matchNotes: item.matchNotes || [],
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
    matchScore: existing.score,
    matchBand: existing.band,
    matchBreakdown: existing.breakdown,
    matchNotes: existing.notes,
    status: "PENDING_REVIEW",
    decisions: [
      {
        action: "POTENTIAL_DUPLICATE_DETECTED",
        actor,
        notes: `Match score ${existing.score}% (${existing.band}) on name, date of birth, father's name, APAAR ID, mobile and email`,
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

  // Older reviews have no saved score. Score them against the matched record now.
  const unscoredIds = rows
    .filter((row) => row.matchScore == null && row.matchedBeneficiaryId)
    .map((row) => row.matchedBeneficiaryId);
  const matchedRecords = unscoredIds.length
    ? await Beneficiary.find({ beneficiaryId: { $in: unscoredIds } }).lean()
    : [];
  const byId = new Map(matchedRecords.map((item) => [item.beneficiaryId, item]));

  return rows.map((row) => {
    const dto = toDto(row);
    const existing = byId.get(row.matchedBeneficiaryId);
    if (dto.matchScore == null && existing) {
      const scored = scoreMatch(row.incomingPayload || {}, existing);
      Object.assign(dto, {
        matchScore: scored.score,
        matchBand: scored.band,
        matchBreakdown: scored.breakdown,
        matchNotes: scored.notes,
      });
    }
    return dto;
  });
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

  const idProof = normalizeIdProof(payload.idProof);
  if (action === "CONFIRM_NEW" && !idProof) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = ["Check an ID proof document before confirming a new person"];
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
    notes: [
      String(payload.notes || "").trim(),
      idProof ? `ID proof checked: ${idProof.label}` : "",
    ]
      .filter(Boolean)
      .join(" | "),
  });
  if (idProof) {
    review.idProof = { ...idProof, checkedBy: actor, checkedAt: new Date() };
  }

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
  ID_PROOF_TYPES,
  normalizeIdProof,
  findPotentialMatches,
  findPotentialDuplicate,
  createDuplicateReview,
  listDuplicateReviews,
  decideDuplicateReview,
};
