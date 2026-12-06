const Beneficiary = require("../models/Beneficiary");
const Program = require("../models/Program");
const Counter = require("../models/Counter");
const {
  ProgramEnrollment,
  ENROLLMENT_STATUSES,
} = require("../models/ProgramEnrollment");
const {
  createLifecycleEvent,
  getLifecycleEventsByEnrollmentId,
} = require("./lifecycleEventService");
const { sendProgrammeWebhookEvent } = require("./webhookDispatcherService");
const { logAudit } = require("./auditService");
const properties = require("../config/properties");

const ACTIVE_STATUSES = properties.enrollment.activeStatuses;
const PROGRAM_MILESTONES = properties.programs.milestones;
const STATUS_TRANSITIONS = properties.enrollment.transitions;

const toEnrollmentDto = (enrollment) => ({
  id: enrollment._id,
  enrollmentId: enrollment.enrollmentId,
  beneficiaryId: enrollment.beneficiaryId,
  programCode: enrollment.programCode,
  status: enrollment.status,
  enrollmentDate: enrollment.enrollmentDate,
  completionPercentage: enrollment.completionPercentage,
  currentMilestone: enrollment.currentMilestone,
  coordinatorName: enrollment.coordinatorName,
  notes: enrollment.notes,
  createdAt: enrollment.createdAt,
  updatedAt: enrollment.updatedAt,
});

const cleanOptional = (value) => {
  if (value === undefined || value === null) {
    return undefined;
  }

  const trimmed = String(value).trim();
  return trimmed.length ? trimmed : undefined;
};

const isStatusTransitionAllowed = (previousStatus, nextStatus) => {
  if (!previousStatus || previousStatus === nextStatus) {
    return true;
  }

  const allowed = STATUS_TRANSITIONS[previousStatus] || [];
  return allowed.includes(nextStatus);
};

const validateMilestoneByProgram = (programCode, milestone) => {
  if (!milestone) {
    return true;
  }

  const allowedMilestones = PROGRAM_MILESTONES[programCode];

  if (!allowedMilestones) {
    return true;
  }

  return allowedMilestones.includes(milestone);
};

const normalizePayload = (payload) => ({
  beneficiaryId: payload.beneficiaryId?.trim().toUpperCase(),
  programCode: payload.programCode?.trim().toUpperCase(),
  status: payload.status?.trim().toUpperCase(),
  enrollmentDate: payload.enrollmentDate,
  completionPercentage: payload.completionPercentage,
  currentMilestone: cleanOptional(payload.currentMilestone) || "",
  coordinatorName: payload.coordinatorName?.trim(),
  notes: cleanOptional(payload.notes) || "",
});

const validatePayload = (payload, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || payload.beneficiaryId !== undefined) {
    if (!payload.beneficiaryId) {
      errors.push("beneficiaryId is required");
    }
  }

  if (!isUpdate || payload.programCode !== undefined) {
    if (!payload.programCode) {
      errors.push("programCode is required");
    }
  }

  if (!isUpdate || payload.status !== undefined) {
    if (!payload.status) {
      errors.push("status is required");
    } else if (!ENROLLMENT_STATUSES.includes(payload.status)) {
      errors.push("status is invalid");
    }
  }

  if (!isUpdate || payload.enrollmentDate !== undefined) {
    if (!payload.enrollmentDate) {
      errors.push("enrollmentDate is required");
    } else {
      const parsedDate = new Date(payload.enrollmentDate);

      if (Number.isNaN(parsedDate.getTime())) {
        errors.push("enrollmentDate is invalid");
      }
    }
  }

  if (!isUpdate || payload.coordinatorName !== undefined) {
    if (!payload.coordinatorName) {
      errors.push("coordinatorName is required");
    }
  }

  if (payload.completionPercentage !== undefined) {
    const value = Number(payload.completionPercentage);
    if (Number.isNaN(value) || value < 0 || value > 100) {
      errors.push("completionPercentage must be between 0 and 100");
    }
  }

  return errors;
};

const ensureReferencesExist = async ({ beneficiaryId, programCode }) => {
  if (beneficiaryId) {
    const beneficiary = await Beneficiary.findOne({ beneficiaryId });

    if (!beneficiary) {
      const error = new Error("Beneficiary not found");
      error.statusCode = 404;
      error.errors = [];
      throw error;
    }
  }

  if (programCode) {
    const program = await Program.findOne({ code: programCode, active: true });

    if (!program) {
      const error = new Error("Program not found or inactive");
      error.statusCode = 404;
      error.errors = [];
      throw error;
    }
  }
};

const ensureNoDuplicateActiveEnrollment = async ({
  beneficiaryId,
  programCode,
  excludeEnrollmentId,
}) => {
  if (!beneficiaryId || !programCode) {
    return;
  }

  const query = {
    beneficiaryId,
    programCode,
    status: { $in: ACTIVE_STATUSES },
  };

  if (excludeEnrollmentId) {
    query.enrollmentId = { $ne: excludeEnrollmentId };
  }

  const existing = await ProgramEnrollment.findOne(query).lean();

  if (!existing) {
    return;
  }

  const error = new Error("Duplicate active enrolment is not allowed");
  error.statusCode = 409;
  error.errors = [
    "An active enrolment for this beneficiary and programme already exists",
  ];
  throw error;
};

const generateEnrollmentId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { key: "enrollment" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  const serial = 10000 + counter.seq;
  return `ENR-${serial}`;
};

const createEnrollment = async (payload) => {
  const normalized = normalizePayload(payload);
  const errors = validatePayload(normalized);

  if (errors.length) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = errors;
    throw error;
  }

  await ensureReferencesExist({
    beneficiaryId: normalized.beneficiaryId,
    programCode: normalized.programCode,
  });

  await ensureNoDuplicateActiveEnrollment({
    beneficiaryId: normalized.beneficiaryId,
    programCode: normalized.programCode,
  });

  const enrollmentId = await generateEnrollmentId();

  const enrollment = await ProgramEnrollment.create({
    ...normalized,
    enrollmentId,
    enrollmentDate: new Date(normalized.enrollmentDate),
    completionPercentage:
      normalized.completionPercentage !== undefined
        ? Number(normalized.completionPercentage)
        : 0,
  });

  await createLifecycleEvent({
    eventType: properties.lifecycle.eventTypes.programmeEnrolled,
    beneficiaryId: enrollment.beneficiaryId,
    enrollmentId: enrollment.enrollmentId,
    programCode: enrollment.programCode,
    previousStatus: null,
    newStatus: enrollment.status,
    milestone: enrollment.currentMilestone,
    completionPercentage: enrollment.completionPercentage,
    notes: enrollment.notes,
    sourceSystem: properties.webhook.sourceSystem,
  });

  await sendProgrammeWebhookEvent({
    eventType: properties.webhook.eventTypes.programmeEnrollmentCreated,
    beneficiaryId: enrollment.beneficiaryId,
    enrollmentId: enrollment.enrollmentId,
    programCode: enrollment.programCode,
  });

  await logAudit({
    action: "PROGRAMME_ENROLLED",
    source: properties.webhook.sourceSystem,
    entityType: "ENROLLMENT",
    entityId: enrollment.enrollmentId,
    newValue: toEnrollmentDto(enrollment),
    metadata: {
      beneficiaryId: enrollment.beneficiaryId,
      programCode: enrollment.programCode,
    },
  });

  return toEnrollmentDto(enrollment);
};

const listEnrollments = async (filters = {}) => {
  const query = {};

  if (filters.beneficiaryId) {
    query.beneficiaryId = filters.beneficiaryId.toUpperCase();
  }

  if (filters.programCode) {
    query.programCode = filters.programCode.toUpperCase();
  }

  if (filters.status) {
    query.status = filters.status.toUpperCase();
  }

  const enrollments = await ProgramEnrollment.find(query).sort({ createdAt: -1 });
  return enrollments.map(toEnrollmentDto);
};

const getEnrollmentByEnrollmentId = async (enrollmentId) => {
  const enrollment = await ProgramEnrollment.findOne({
    enrollmentId: enrollmentId.toUpperCase(),
  });

  if (!enrollment) {
    return null;
  }

  return toEnrollmentDto(enrollment);
};

const getEnrollmentsByBeneficiaryId = async (beneficiaryId) => {
  const enrollments = await ProgramEnrollment.find({
    beneficiaryId: beneficiaryId.toUpperCase(),
  }).sort({ createdAt: -1 });

  return enrollments.map(toEnrollmentDto);
};

const updateEnrollmentByEnrollmentId = async (enrollmentId, payload) => {
  const normalized = normalizePayload(payload);
  const errors = validatePayload(normalized, true);

  if (errors.length) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = errors;
    throw error;
  }

  const existing = await ProgramEnrollment.findOne({
    enrollmentId: enrollmentId.toUpperCase(),
  });

  if (!existing) {
    return null;
  }

  const nextBeneficiaryId = normalized.beneficiaryId || existing.beneficiaryId;
  const nextProgramCode = normalized.programCode || existing.programCode;

  await ensureReferencesExist({
    beneficiaryId: normalized.beneficiaryId,
    programCode: normalized.programCode,
  });

  await ensureNoDuplicateActiveEnrollment({
    beneficiaryId: nextBeneficiaryId,
    programCode: nextProgramCode,
    excludeEnrollmentId: existing.enrollmentId,
  });

  const updates = {
    ...normalized,
  };

  Object.keys(updates).forEach((key) => {
    if (updates[key] === undefined) {
      delete updates[key];
    }
  });

  if (updates.enrollmentDate) {
    updates.enrollmentDate = new Date(updates.enrollmentDate);
  }

  if (updates.completionPercentage !== undefined) {
    updates.completionPercentage = Number(updates.completionPercentage);
  }

  const updated = await ProgramEnrollment.findOneAndUpdate(
    { enrollmentId: enrollmentId.toUpperCase() },
    { $set: updates },
    { new: true },
  );

  const hasStatusOrProgressChange =
    updates.status !== undefined ||
    updates.currentMilestone !== undefined ||
    updates.completionPercentage !== undefined;

  if (hasStatusOrProgressChange) {
    await createLifecycleEvent({
      eventType: properties.lifecycle.eventTypes.programmeStatusUpdated,
      beneficiaryId: updated.beneficiaryId,
      enrollmentId: updated.enrollmentId,
      programCode: updated.programCode,
      previousStatus: existing.status,
      newStatus: updated.status,
      milestone: updated.currentMilestone,
      completionPercentage: updated.completionPercentage,
      notes: updates.notes || updated.notes,
      sourceSystem: properties.webhook.sourceSystem,
    });

    await sendProgrammeWebhookEvent({
      eventType: properties.webhook.eventTypes.programmeStatusUpdated,
      beneficiaryId: updated.beneficiaryId,
      enrollmentId: updated.enrollmentId,
      programCode: updated.programCode,
    });
  } else {
    await sendProgrammeWebhookEvent({
      eventType: properties.webhook.eventTypes.programmeEnrollmentUpdated,
      beneficiaryId: updated.beneficiaryId,
      enrollmentId: updated.enrollmentId,
      programCode: updated.programCode,
    });
  }

  await logAudit({
    action: hasStatusOrProgressChange
      ? "PROGRAMME_STATUS_UPDATED"
      : "PROGRAMME_ENROLLMENT_UPDATED",
    source: properties.webhook.sourceSystem,
    entityType: "ENROLLMENT",
    entityId: updated.enrollmentId,
    previousValue: toEnrollmentDto(existing),
    newValue: toEnrollmentDto(updated),
    metadata: {
      beneficiaryId: updated.beneficiaryId,
      programCode: updated.programCode,
    },
  });

  return toEnrollmentDto(updated);
};

const updateEnrollmentStatusByEnrollmentId = async (enrollmentId, payload) => {
  const enrollment = await ProgramEnrollment.findOne({
    enrollmentId: enrollmentId.toUpperCase(),
  });

  if (!enrollment) {
    return null;
  }

  const nextStatus = payload.status?.trim().toUpperCase();
  const milestone = cleanOptional(payload.milestone) || "";
  const notes = cleanOptional(payload.notes) || "";
  const overrideTransition = payload.authorizedOverride === true;
  const completionPercentage =
    payload.completionPercentage !== undefined
      ? Number(payload.completionPercentage)
      : enrollment.completionPercentage;

  const errors = [];

  if (!nextStatus) {
    errors.push("status is required");
  } else if (!ENROLLMENT_STATUSES.includes(nextStatus)) {
    errors.push("status is invalid");
  }

  if (
    completionPercentage !== undefined &&
    (Number.isNaN(completionPercentage) ||
      completionPercentage < 0 ||
      completionPercentage > 100)
  ) {
    errors.push("completionPercentage must be between 0 and 100");
  }

  if (!validateMilestoneByProgram(enrollment.programCode, milestone)) {
    errors.push("milestone is not valid for this programme");
  }

  if (
    nextStatus &&
    !overrideTransition &&
    !isStatusTransitionAllowed(enrollment.status, nextStatus)
  ) {
    errors.push(
      `Invalid status transition from ${enrollment.status} to ${nextStatus}`,
    );
  }

  if (errors.length) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = errors;
    throw error;
  }

  const updates = {
    status: nextStatus,
    currentMilestone: milestone,
    completionPercentage:
      nextStatus === "COMPLETED" ? 100 : completionPercentage,
    notes: notes || enrollment.notes,
  };

  const updated = await ProgramEnrollment.findOneAndUpdate(
    { enrollmentId: enrollmentId.toUpperCase() },
    { $set: updates },
    { new: true },
  );

  await createLifecycleEvent({
    eventType: properties.lifecycle.eventTypes.programmeStatusUpdated,
    beneficiaryId: updated.beneficiaryId,
    enrollmentId: updated.enrollmentId,
    programCode: updated.programCode,
    previousStatus: enrollment.status,
    newStatus: updated.status,
    milestone: updated.currentMilestone,
    completionPercentage: updated.completionPercentage,
    notes: notes || updated.notes,
    sourceSystem: properties.webhook.sourceSystem,
  });

  await sendProgrammeWebhookEvent({
    eventType: properties.webhook.eventTypes.programmeStatusUpdated,
    beneficiaryId: updated.beneficiaryId,
    enrollmentId: updated.enrollmentId,
    programCode: updated.programCode,
  });

  await logAudit({
    action: "PROGRAMME_STATUS_UPDATED",
    source: properties.webhook.sourceSystem,
    entityType: "ENROLLMENT",
    entityId: updated.enrollmentId,
    previousValue: { status: enrollment.status },
    newValue: {
      status: updated.status,
      completionPercentage: updated.completionPercentage,
      milestone: updated.currentMilestone,
    },
    metadata: {
      beneficiaryId: updated.beneficiaryId,
      programCode: updated.programCode,
    },
  });

  return toEnrollmentDto(updated);
};

const getEnrollmentStatusHistory = async (enrollmentId) =>
  getLifecycleEventsByEnrollmentId(enrollmentId);

module.exports = {
  ACTIVE_STATUSES,
  ENROLLMENT_STATUSES,
  PROGRAM_MILESTONES,
  createEnrollment,
  listEnrollments,
  getEnrollmentByEnrollmentId,
  getEnrollmentsByBeneficiaryId,
  updateEnrollmentByEnrollmentId,
  updateEnrollmentStatusByEnrollmentId,
  getEnrollmentStatusHistory,
};
