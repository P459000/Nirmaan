const ProcessedWebhookEvent = require("../models/ProcessedWebhookEvent");
const UnifiedBeneficiary = require("../models/UnifiedBeneficiary");
const UnifiedEnrollment = require("../models/UnifiedEnrollment");
const UnifiedLifecycleEvent = require("../models/UnifiedLifecycleEvent");
const properties = require("../config/properties");
const { evaluateRecommendationsForBeneficiary } = require("./recommendationService");
const { logAudit } = require("./auditService");

const validateWebhookPayload = (payload) => {
  const errors = [];

  if (!payload.eventId) {
    errors.push("eventId is required");
  }

  if (!payload.eventType) {
    errors.push("eventType is required");
  }

  if (!payload.sourceSystem) {
    errors.push("sourceSystem is required");
  }

  if (!payload.beneficiaryId) {
    errors.push("beneficiaryId is required");
  }

  if (errors.length) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = errors;
    throw error;
  }
};

const fetchJson = async (url) => {
  const response = await fetch(url, {
    headers: {
      "X-Internal-Service-Secret": properties.auth.internalServiceSecret,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed fetch: ${url}`);
  }

  const body = await response.json();

  if (!body.success) {
    throw new Error(body.message || `Request failed for ${url}`);
  }

  return body.data;
};

const upsertUnifiedData = async ({ beneficiary, enrollments }) => {
  if (beneficiary) {
    await UnifiedBeneficiary.findOneAndUpdate(
      { beneficiaryId: beneficiary.beneficiaryId },
      {
        $set: {
          beneficiaryId: beneficiary.beneficiaryId,
          fullName: `${beneficiary.firstName || ""} ${beneficiary.lastName || ""}`.trim(),
          dateOfBirth: beneficiary.dateOfBirth || null,
          phone: beneficiary.phone || "",
          email: beneficiary.email || "",
          aadhaarNumber: beneficiary.aadhaarNumber || "",
          location: beneficiary.location || { state: "", district: "", city: "" },
          educationLevel: beneficiary.educationLevel || "",
          fatherName: beneficiary.fatherName || "",
          apaarId: beneficiary.apaarId || "",
          donorId: beneficiary.donorId || "",
          donorName: beneficiary.donorName || "",
          sourceSystem: properties.webhook.sourceSystem,
          lastSyncedAt: new Date(),
        },
      },
      { upsert: true, new: true },
    );
  }

  for (const enrollment of enrollments || []) {
    await UnifiedEnrollment.findOneAndUpdate(
      { enrollmentId: enrollment.enrollmentId },
      {
        $set: {
          enrollmentId: enrollment.enrollmentId,
          beneficiaryId: enrollment.beneficiaryId,
          programCode: enrollment.programCode,
          status: enrollment.status,
          completionPercentage: enrollment.completionPercentage || 0,
          currentMilestone: enrollment.currentMilestone || "",
          sourceSystem: properties.webhook.sourceSystem,
          lastSyncedAt: new Date(),
        },
      },
      { upsert: true, new: true },
    );

    const historyUrl = `${properties.webhook.programmePortalBaseUrl}/api/enrollments/${enrollment.enrollmentId}/history`;
    const events = await fetchJson(historyUrl);

    for (const event of events || []) {
      await UnifiedLifecycleEvent.findOneAndUpdate(
        { eventId: event.eventId },
        {
          $set: {
            eventId: event.eventId,
            beneficiaryId: event.beneficiaryId,
            enrollmentId: event.enrollmentId,
            programCode: event.programCode,
            eventType: event.eventType,
            status: event.newStatus || event.status || "",
            milestone: event.milestone || "",
            occurredAt: event.occurredAt || new Date(),
            sourceSystem: event.sourceSystem || properties.webhook.sourceSystem,
          },
        },
        { upsert: true, new: true },
      );
    }
  }
};

const processProgrammeWebhook = async (payload, options = {}) => {
  const isRetry = options.isRetry === true;

  validateWebhookPayload(payload);

  const sourceSystem = payload.sourceSystem.toUpperCase();
  const eventId = payload.eventId.toUpperCase();

  const existing = await ProcessedWebhookEvent.findOne({
    sourceSystem,
    eventId,
  });

  if (existing && ["PROCESSED", "DUPLICATE"].includes(existing.status)) {
    if (existing.status !== "DUPLICATE") {
      await ProcessedWebhookEvent.findByIdAndUpdate(existing._id, {
        $set: {
          status: "DUPLICATE",
          processedAt: existing.processedAt || new Date(),
        },
      });
    }

    await logAudit({
      action: "WEBHOOK_DUPLICATE_IGNORED",
      source: sourceSystem,
      entityType: "WEBHOOK_EVENT",
      entityId: eventId,
      newValue: { status: "DUPLICATE" },
      metadata: {
        beneficiaryId: payload.beneficiaryId,
      },
    });

    return {
      duplicate: true,
      result: {
        success: true,
        message: "Duplicate event ignored safely",
        data: { eventId, status: "DUPLICATE" },
      },
    };
  }

  const eventRecord = existing
    ? await ProcessedWebhookEvent.findByIdAndUpdate(
        existing._id,
        {
          $set: {
            eventType: payload.eventType,
            beneficiaryId: payload.beneficiaryId || "",
            enrollmentId: payload.enrollmentId || "",
            programCode: payload.programCode || "",
            payload,
            status: "PROCESSING",
            errorMessage: "",
          },
          ...(isRetry ? { $inc: { retryCount: 1 } } : {}),
        },
        { new: true },
      )
    : await ProcessedWebhookEvent.create({
        sourceSystem,
        eventId,
        eventType: payload.eventType,
        beneficiaryId: payload.beneficiaryId || "",
        enrollmentId: payload.enrollmentId || "",
        programCode: payload.programCode || "",
        payload,
        status: "RECEIVED",
        receivedAt: new Date(),
        retryCount: 0,
      });

  if (!existing) {
    await ProcessedWebhookEvent.findByIdAndUpdate(eventRecord._id, {
      $set: {
        status: "PROCESSING",
      },
    });
  }

  try {
    const baseUrl = properties.webhook.programmePortalBaseUrl;

    const beneficiary = await fetchJson(
      `${baseUrl}/api/beneficiaries/${payload.beneficiaryId}`,
    );

    const enrollments = await fetchJson(
      `${baseUrl}/api/beneficiaries/${payload.beneficiaryId}/enrollments`,
    );

    await upsertUnifiedData({ beneficiary, enrollments });
    await evaluateRecommendationsForBeneficiary(payload.beneficiaryId);

    await ProcessedWebhookEvent.findByIdAndUpdate(eventRecord._id, {
      $set: {
        status: "PROCESSED",
        processedAt: new Date(),
        errorMessage: "",
      },
    });

    await logAudit({
      action: "WEBHOOK_PROCESSED",
      source: sourceSystem,
      entityType: "WEBHOOK_EVENT",
      entityId: eventId,
      newValue: { status: "PROCESSED" },
      metadata: {
        beneficiaryId: payload.beneficiaryId,
      },
    });

    return {
      duplicate: false,
      result: {
        success: true,
        message: "Webhook processed successfully",
        data: {
          eventId,
          status: "PROCESSED",
          beneficiaryId: payload.beneficiaryId,
        },
      },
    };
  } catch (error) {
    await ProcessedWebhookEvent.findByIdAndUpdate(eventRecord._id, {
      $set: {
        status: "FAILED",
        errorMessage: error.message,
      },
    });

    await logAudit({
      action: "WEBHOOK_FAILED",
      source: sourceSystem,
      entityType: "WEBHOOK_EVENT",
      entityId: eventId,
      newValue: { status: "FAILED", error: error.message },
      metadata: {
        beneficiaryId: payload.beneficiaryId,
      },
    });

    const processingError = new Error("Webhook processing failed");
    processingError.statusCode = 500;
    processingError.errors = [error.message];
    throw processingError;
  }
};

module.exports = {
  processProgrammeWebhook,
};
