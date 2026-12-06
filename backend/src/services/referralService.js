const Counter = require("../models/Counter");
const Referral = require("../models/Referral");
const Beneficiary = require("../models/Beneficiary");
const Program = require("../models/Program");
const { sendIntegrationWebhookEvent } = require("./webhookDispatcherService");
const {
  getIntegrationConfigByProgram,
  markIntegrationCommunicationSuccess,
} = require("./integrationConfigService");
const { logAudit } = require("./auditService");

const REFERRAL_STATUSES = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "MORE_INFORMATION_REQUIRED",
  "INFORMATION_PROVIDED",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN",
  "ENROLLED",
  "COMPLETED",
];

const ALLOWED_TRANSITIONS = {
  SUBMITTED: ["UNDER_REVIEW", "WITHDRAWN"],
  UNDER_REVIEW: ["MORE_INFORMATION_REQUIRED", "APPROVED", "REJECTED", "WITHDRAWN"],
  MORE_INFORMATION_REQUIRED: ["INFORMATION_PROVIDED", "WITHDRAWN"],
  INFORMATION_PROVIDED: ["UNDER_REVIEW", "APPROVED", "REJECTED"],
  APPROVED: ["ENROLLED", "WITHDRAWN"],
  REJECTED: [],
  WITHDRAWN: [],
  ENROLLED: ["COMPLETED"],
  COMPLETED: [],
};

const toDto = (item) => ({
  id: item._id,
  referralId: item.referralId,
  beneficiaryId: item.beneficiaryId,
  sourceProgramCode: item.sourceProgramCode,
  targetProgramCode: item.targetProgramCode,
  sourceSystem: item.sourceSystem,
  reason: item.reason,
  notes: item.notes,
  supportingInfo: item.supportingInfo,
  status: item.status,
  statusHistory: item.statusHistory,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

const generateReferralId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { key: "referral" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  const serial = 10000 + counter.seq;
  return `REF-${serial}`;
};

const validateBase = async ({ beneficiaryId, sourceProgramCode, targetProgramCode }) => {
  const errors = [];

  if (!beneficiaryId) {
    errors.push("beneficiaryId is required");
  }
  if (!sourceProgramCode) {
    errors.push("sourceProgramCode is required");
  }
  if (!targetProgramCode) {
    errors.push("targetProgramCode is required");
  }
  if (sourceProgramCode && targetProgramCode && sourceProgramCode === targetProgramCode) {
    errors.push("sourceProgramCode and targetProgramCode cannot be the same");
  }

  if (errors.length) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = errors;
    throw error;
  }

  const [beneficiary, sourceProgram, targetProgram] = await Promise.all([
    Beneficiary.findOne({ beneficiaryId }),
    Program.findOne({ code: sourceProgramCode, active: true }),
    Program.findOne({ code: targetProgramCode, active: true }),
  ]);

  if (!beneficiary || !sourceProgram || !targetProgram) {
    const error = new Error("Validation failed");
    error.statusCode = 404;
    error.errors = ["Beneficiary and programme references must exist and be active"];
    throw error;
  }
};

const createReferral = async (payload = {}, actor = "SYSTEM") => {
  const beneficiaryId = String(payload.beneficiaryId || "").toUpperCase();
  const sourceProgramCode = String(payload.sourceProgramCode || "").toUpperCase();
  const targetProgramCode = String(payload.targetProgramCode || "").toUpperCase();

  await validateBase({ beneficiaryId, sourceProgramCode, targetProgramCode });

  const referralId = await generateReferralId();

  const created = await Referral.create({
    referralId,
    beneficiaryId,
    sourceProgramCode,
    targetProgramCode,
    sourceSystem: String(payload.sourceSystem || "PROGRAMME_PORTAL").toUpperCase(),
    reason: String(payload.reason || "").trim(),
    notes: String(payload.notes || "").trim(),
    supportingInfo: payload.supportingInfo || {},
    status: "SUBMITTED",
    statusHistory: [
      {
        status: "SUBMITTED",
        note: "Referral submitted",
        actor,
      },
    ],
  });

  await logAudit({
    action: "REFERRAL_CREATED",
    source: actor,
    entityType: "REFERRAL",
    entityId: created.referralId,
    newValue: { status: created.status },
    metadata: {
      beneficiaryId,
      sourceProgramCode,
      targetProgramCode,
    },
  });

  return toDto(created);
};

const listReferrals = async (filters = {}) => {
  const query = {};

  if (filters.beneficiaryId) {
    query.beneficiaryId = String(filters.beneficiaryId).toUpperCase();
  }
  if (filters.status) {
    query.status = String(filters.status).toUpperCase();
  }
  if (filters.sourceProgramCode) {
    query.sourceProgramCode = String(filters.sourceProgramCode).toUpperCase();
  }
  if (filters.targetProgramCode) {
    query.targetProgramCode = String(filters.targetProgramCode).toUpperCase();
  }

  const rows = await Referral.find(query).sort({ createdAt: -1 });
  return rows.map(toDto);
};

const getReferralById = async (referralId) => {
  const row = await Referral.findOne({ referralId: String(referralId || "").toUpperCase() });
  return row ? toDto(row) : null;
};

const toStatusEventType = (status) => {
  const map = {
    SUBMITTED: "referral.created",
    UNDER_REVIEW: "referral.under_review",
    MORE_INFORMATION_REQUIRED: "referral.information_requested",
    INFORMATION_PROVIDED: "referral.information_provided",
    APPROVED: "referral.approved",
    REJECTED: "referral.rejected",
    WITHDRAWN: "referral.withdrawn",
    ENROLLED: "referral.enrolled",
    COMPLETED: "referral.completed",
  };

  return map[status] || "referral.updated";
};

const updateReferralStatus = async (referralId, payload = {}, actor = "SYSTEM") => {
  const normalizedId = String(referralId || "").toUpperCase();
  const nextStatus = String(payload.status || "").toUpperCase();

  if (!REFERRAL_STATUSES.includes(nextStatus)) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = [`status must be one of: ${REFERRAL_STATUSES.join(", ")}`];
    throw error;
  }

  const existing = await Referral.findOne({ referralId: normalizedId });
  if (!existing) {
    return null;
  }

  const allowed = ALLOWED_TRANSITIONS[existing.status] || [];
  if (existing.status !== nextStatus && !allowed.includes(nextStatus)) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = [`Invalid status transition from ${existing.status} to ${nextStatus}`];
    throw error;
  }

  const previousStatus = existing.status;

  existing.status = nextStatus;
  existing.notes = payload.notes !== undefined ? String(payload.notes || "").trim() : existing.notes;
  existing.supportingInfo = payload.supportingInfo !== undefined ? payload.supportingInfo || {} : existing.supportingInfo;
  existing.statusHistory.push({
    status: nextStatus,
    note: String(payload.statusNote || payload.notes || "").trim(),
    actor,
  });

  await existing.save();

  const integration = await getIntegrationConfigByProgram(existing.sourceProgramCode);
  const destination = integration?.webhookUrl || "";
  const secret = integration?.webhookSecret || "";

  if (destination) {
    const eventType = toStatusEventType(nextStatus);
    await sendIntegrationWebhookEvent({
      eventType,
      destination,
      webhookSecret: secret,
      sourceSystem: "GLOBAL_TRACKER",
      payload: {
        referralId: existing.referralId,
        beneficiaryId: existing.beneficiaryId,
        sourceProgramCode: existing.sourceProgramCode,
        targetProgramCode: existing.targetProgramCode,
        status: existing.status,
        notes: existing.notes,
      },
    });

    await markIntegrationCommunicationSuccess(existing.sourceProgramCode);
  }

  await logAudit({
    action: "REFERRAL_STATUS_UPDATED",
    source: actor,
    entityType: "REFERRAL",
    entityId: existing.referralId,
    previousValue: { status: previousStatus },
    newValue: { status: nextStatus },
    metadata: {
      beneficiaryId: existing.beneficiaryId,
      sourceProgramCode: existing.sourceProgramCode,
      targetProgramCode: existing.targetProgramCode,
    },
  });

  return toDto(existing);
};

module.exports = {
  REFERRAL_STATUSES,
  createReferral,
  listReferrals,
  getReferralById,
  updateReferralStatus,
};
