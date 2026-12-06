const ProcessedWebhookEvent = require("../models/ProcessedWebhookEvent");
const UnifiedBeneficiary = require("../models/UnifiedBeneficiary");
const UnifiedEnrollment = require("../models/UnifiedEnrollment");
const UnifiedLifecycleEvent = require("../models/UnifiedLifecycleEvent");
const properties = require("../config/properties");
const { processProgrammeWebhook } = require("./trackerWebhookService");

const INTEGRATION_QUEUE_OPTIONS = ["RECENT", "FAILED", "RETRY", "DUPLICATE"];

const toDateFilter = (filters = {}) => {
  const dateFilter = {};

  if (filters.fromDate) {
    const from = new Date(filters.fromDate);
    if (!Number.isNaN(from.getTime())) {
      from.setUTCHours(0, 0, 0, 0);
      dateFilter.$gte = from;
    }
  }

  if (filters.toDate) {
    const to = new Date(filters.toDate);
    if (!Number.isNaN(to.getTime())) {
      to.setUTCHours(23, 59, 59, 999);
      dateFilter.$lte = to;
    }
  }

  return Object.keys(dateFilter).length ? dateFilter : null;
};

const clampPageSize = (value) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    return 10;
  }

  return Math.min(100, Math.max(5, parsed));
};

const clampPage = (value) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    return 1;
  }

  return Math.max(1, parsed);
};

const toMonthWindow = (now = new Date()) => {
  const currentStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
  const currentEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0));
  const previousStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0));

  return {
    currentStart,
    currentEnd,
    previousStart,
    previousEnd: currentStart,
  };
};

const calculateTrendPercent = (current, previous) => {
  if (!previous) {
    return current > 0 ? 100 : 0;
  }

  return Math.round(((current - previous) / previous) * 100);
};

const applyQueueFilter = (rows = [], queue = "RECENT") => {
  const normalizedQueue = String(queue || "RECENT").toUpperCase();
  if (normalizedQueue === "FAILED") {
    return rows.filter((item) => item.processingStatus === "FAILED");
  }
  if (normalizedQueue === "RETRY") {
    return rows.filter((item) => item.processingStatus === "RETRY_PENDING");
  }
  if (normalizedQueue === "DUPLICATE") {
    return rows.filter((item) => item.processingStatus === "DUPLICATE");
  }
  return rows;
};

const toIntegrationRows = (rows = []) =>
  rows.map((item) => ({
    eventId: item.eventId,
    sourceSystem: item.sourceSystem,
    eventType: item.eventType,
    beneficiaryId: item.beneficiaryId,
    enrollmentId: item.enrollmentId,
    programCode: item.programCode,
    receivedAt: item.receivedAt,
    processingStatus: item.status,
    retryCount: item.retryCount,
    errorMessage: item.errorMessage,
    processedAt: item.processedAt,
    updatedAt: item.updatedAt,
  }));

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

const listIntegrationEvents = async (filters = {}) => {
  const query = {};

  if (filters.eventId) {
    query.eventId = String(filters.eventId).toUpperCase();
  }

  if (filters.status) {
    query.status = filters.status.toUpperCase();
  }

  if (filters.sourceSystem) {
    query.sourceSystem = filters.sourceSystem.toUpperCase();
  }

  if (filters.beneficiaryId) {
    query.beneficiaryId = filters.beneficiaryId.toUpperCase();
  }

  if (filters.eventType) {
    query.eventType = filters.eventType.toUpperCase();
  }

  const receivedAtFilter = toDateFilter(filters);
  if (receivedAtFilter) {
    query.receivedAt = receivedAtFilter;
  }

  const sortBy = String(filters.sortBy || "receivedAt");
  const sortOrder = String(filters.sortOrder || "desc").toLowerCase() === "asc" ? 1 : -1;
  const allowedSortBy = new Set(["receivedAt", "processedAt", "updatedAt", "retryCount"]);
  const sortField = allowedSortBy.has(sortBy) ? sortBy : "receivedAt";

  const rawRows = await ProcessedWebhookEvent.find(query).sort({ [sortField]: sortOrder }).lean();
  const allRows = toIntegrationRows(rawRows);

  const queueCounts = {
    recent: allRows.length,
    failed: allRows.filter((item) => item.processingStatus === "FAILED").length,
    retry: allRows.filter((item) => item.processingStatus === "RETRY_PENDING").length,
    duplicate: allRows.filter((item) => item.processingStatus === "DUPLICATE").length,
  };

  const queue = String(filters.queue || "RECENT").toUpperCase();
  const queueRows = applyQueueFilter(allRows, queue);

  const page = clampPage(filters.page);
  const pageSize = clampPageSize(filters.pageSize);
  const totalRows = queueRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const boundedPage = Math.min(page, totalPages);
  const start = (boundedPage - 1) * pageSize;
  const rows = queueRows.slice(start, start + pageSize);

  const totalEvents = allRows.length;
  const processedSuccessfully = allRows.filter((item) => item.processingStatus === "PROCESSED").length;
  const failed = queueCounts.failed;
  const retrying = queueCounts.retry;
  const duplicatesIgnored = queueCounts.duplicate;

  const { currentStart, currentEnd, previousStart, previousEnd } = toMonthWindow();
  const currentMonthRows = allRows.filter(
    (item) => item.receivedAt && item.receivedAt >= currentStart && item.receivedAt < currentEnd,
  );
  const previousMonthRows = allRows.filter(
    (item) => item.receivedAt && item.receivedAt >= previousStart && item.receivedAt < previousEnd,
  );

  const summary = {
    totalEvents,
    processedSuccessfully,
    failed,
    retrying,
    duplicatesIgnored,
    successRate: totalEvents ? Math.round((processedSuccessfully / totalEvents) * 100) : 0,
    totalEventsTrend: calculateTrendPercent(currentMonthRows.length, previousMonthRows.length),
    processedTrend: calculateTrendPercent(
      currentMonthRows.filter((item) => item.processingStatus === "PROCESSED").length,
      previousMonthRows.filter((item) => item.processingStatus === "PROCESSED").length,
    ),
    failedTrend: calculateTrendPercent(
      currentMonthRows.filter((item) => item.processingStatus === "FAILED").length,
      previousMonthRows.filter((item) => item.processingStatus === "FAILED").length,
    ),
  };

  const sourceSystems = [...new Set(allRows.map((item) => item.sourceSystem).filter(Boolean))].sort();
  const eventTypes = [...new Set(allRows.map((item) => item.eventType).filter(Boolean))].sort();

  const healthCards = sourceSystems.slice(0, 3).map((system) => {
    const systemRows = allRows.filter((item) => item.sourceSystem === system);
    const failedCount = systemRows.filter((item) => item.processingStatus === "FAILED").length;
    const healthy = systemRows.length ? failedCount / systemRows.length <= 0.2 : true;

    return {
      system,
      status: healthy ? "HEALTHY" : "UNHEALTHY",
      lastEventAt: systemRows[0]?.receivedAt || null,
    };
  });

  return {
    summary,
    queues: queueCounts,
    filterOptions: {
      sourceSystems,
      eventTypes,
      statuses: properties.tracker.integration.statuses,
      queueOptions: INTEGRATION_QUEUE_OPTIONS,
    },
    healthCards,
    pagination: {
      page: boundedPage,
      pageSize,
      totalRows,
      totalPages,
    },
    rows,
  };
};

const retryIntegrationEvent = async (eventId) => {
  const normalizedEventId = eventId.toUpperCase();

  const record = await ProcessedWebhookEvent.findOne({ eventId: normalizedEventId });

  if (!record) {
    return null;
  }

  if (record.status !== "FAILED") {
    const error = new Error("Only failed events can be retried");
    error.statusCode = 400;
    error.errors = ["Only failed events can be retried"];
    throw error;
  }

  if (record.retryCount >= properties.tracker.integration.maxRetryAttempts) {
    const error = new Error("Retry limit reached for this event");
    error.statusCode = 400;
    error.errors = [
      `Retry limit reached. Max allowed: ${properties.tracker.integration.maxRetryAttempts}`,
    ];
    throw error;
  }

  const payload = {
    ...(record.payload || {}),
    eventId: record.eventId,
    eventType: record.eventType,
    sourceSystem: record.sourceSystem,
    beneficiaryId: record.beneficiaryId,
    enrollmentId: record.enrollmentId,
    programCode: record.programCode,
  };

  if (!payload.beneficiaryId) {
    const error = new Error("Retry payload is incomplete for this event");
    error.statusCode = 400;
    error.errors = ["beneficiaryId is missing in stored integration event payload"];
    throw error;
  }

  await ProcessedWebhookEvent.findByIdAndUpdate(record._id, {
    $set: {
      status: "RETRY_PENDING",
      errorMessage: "",
    },
  });

  await processProgrammeWebhook(payload, { isRetry: true });

  const updated = await ProcessedWebhookEvent.findById(record._id).lean();

  return {
    eventId: updated.eventId,
    processingStatus: updated.status,
    retryCount: updated.retryCount,
    processedAt: updated.processedAt,
    errorMessage: updated.errorMessage,
  };
};

const retryFailedIntegrationEvents = async (limit = 20) => {
  const maxLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
  const failedRows = await ProcessedWebhookEvent.find({ status: "FAILED" })
    .sort({ updatedAt: -1 })
    .limit(maxLimit)
    .lean();

  const result = {
    attempted: failedRows.length,
    retried: 0,
    skipped: 0,
    failures: [],
  };

  for (const item of failedRows) {
    if (!item.eventId) {
      result.skipped += 1;
      continue;
    }

    try {
      await retryIntegrationEvent(item.eventId);
      result.retried += 1;
    } catch (error) {
      result.failures.push({
        eventId: item.eventId,
        reason: error.message || "Retry failed",
      });
    }
  }

  return result;
};

const listIntegrationErrorLogs = async (filters = {}) => {
  const limit = Math.min(200, Math.max(10, Number.parseInt(filters.limit, 10) || 50));
  const failedRows = await ProcessedWebhookEvent.find({ status: "FAILED" })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .lean();

  return failedRows.map((item) => ({
    eventId: item.eventId,
    sourceSystem: item.sourceSystem,
    eventType: item.eventType,
    beneficiaryId: item.beneficiaryId,
    retryCount: item.retryCount,
    errorMessage: item.errorMessage || "Unknown integration error",
    failedAt: item.updatedAt || item.receivedAt,
  }));
};

const exportIntegrationLogsCsv = async (filters = {}) => {
  const query = {};

  if (filters.status) {
    query.status = String(filters.status).toUpperCase();
  }

  if (filters.sourceSystem) {
    query.sourceSystem = String(filters.sourceSystem).toUpperCase();
  }

  const receivedAtFilter = toDateFilter(filters);
  if (receivedAtFilter) {
    query.receivedAt = receivedAtFilter;
  }

  const rows = await ProcessedWebhookEvent.find(query).sort({ updatedAt: -1 }).lean();
  const normalizedRows = toIntegrationRows(rows);

  const header = [
    "Event ID",
    "Source System",
    "Event Type",
    "Beneficiary ID",
    "Status",
    "Retry Count",
    "Error Message",
    "Received At",
    "Processed At",
    "Updated At",
  ];

  const lines = normalizedRows.map((item) => [
    item.eventId,
    item.sourceSystem,
    item.eventType,
    item.beneficiaryId,
    item.processingStatus,
    item.retryCount,
    item.errorMessage,
    item.receivedAt,
    item.processedAt,
    item.updatedAt,
  ]);

  return [header, ...lines]
    .map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
};

const testIntegrationConnections = async () => {
  const sourceSystems = ["PROGRAMME_PORTAL", "SCHOOL_SYSTEM", "SKILL_SYSTEM"];
  const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const checks = await Promise.all(
    sourceSystems.map(async (sourceSystem) => {
      const recentRows = await ProcessedWebhookEvent.find({
        sourceSystem,
        receivedAt: { $gte: last24Hours },
      })
        .sort({ receivedAt: -1 })
        .limit(25)
        .lean();

      const failedCount = recentRows.filter((item) => item.status === "FAILED").length;
      const status = recentRows.length === 0 || failedCount / recentRows.length <= 0.3 ? "PASS" : "FAIL";

      return {
        sourceSystem,
        status,
        totalRecentEvents: recentRows.length,
        failedRecentEvents: failedCount,
        lastEventAt: recentRows[0]?.receivedAt || null,
      };
    }),
  );

  return {
    checkedAt: new Date().toISOString(),
    healthyCount: checks.filter((item) => item.status === "PASS").length,
    totalCount: checks.length,
    checks,
  };
};

const runReconciliation = async () => {
  const mismatches = [];
  const baseUrl = properties.webhook.programmePortalBaseUrl;

  const sourceBeneficiaries = await fetchJson(`${baseUrl}/api/beneficiaries`);
  const trackerBeneficiaries = await UnifiedBeneficiary.find({}).lean();
  const trackerBeneficiaryMap = new Map(
    trackerBeneficiaries.map((item) => [item.beneficiaryId, item]),
  );

  for (const sourceBeneficiary of sourceBeneficiaries) {
    const trackerBeneficiary = trackerBeneficiaryMap.get(sourceBeneficiary.beneficiaryId);

    if (!trackerBeneficiary) {
      mismatches.push({
        mismatchType: "MISSING_BENEFICIARY",
        beneficiaryId: sourceBeneficiary.beneficiaryId,
        enrollmentId: "",
        sourceValue: sourceBeneficiary,
        trackerValue: null,
        recommendedAction: "Trigger beneficiary sync via webhook replay/retry",
      });
      continue;
    }

    const sourceEnrollments = await fetchJson(
      `${baseUrl}/api/beneficiaries/${sourceBeneficiary.beneficiaryId}/enrollments`,
    );

    for (const sourceEnrollment of sourceEnrollments) {
      const trackerEnrollment = await UnifiedEnrollment.findOne({
        enrollmentId: sourceEnrollment.enrollmentId,
      }).lean();

      if (!trackerEnrollment) {
        mismatches.push({
          mismatchType: "MISSING_ENROLLMENT",
          beneficiaryId: sourceBeneficiary.beneficiaryId,
          enrollmentId: sourceEnrollment.enrollmentId,
          sourceValue: sourceEnrollment,
          trackerValue: null,
          recommendedAction: "Retry latest webhook event for this beneficiary",
        });
        continue;
      }

      if (trackerEnrollment.status !== sourceEnrollment.status) {
        mismatches.push({
          mismatchType: "STATUS_DIFFERENCE",
          beneficiaryId: sourceBeneficiary.beneficiaryId,
          enrollmentId: sourceEnrollment.enrollmentId,
          sourceValue: sourceEnrollment.status,
          trackerValue: trackerEnrollment.status,
          recommendedAction: "Run event retry then recheck status alignment",
        });
      }

      const sourceHistory = await fetchJson(
        `${baseUrl}/api/enrollments/${sourceEnrollment.enrollmentId}/history`,
      );

      const trackerEvents = await UnifiedLifecycleEvent.find({
        enrollmentId: sourceEnrollment.enrollmentId,
      }).lean();
      const trackerEventIds = new Set(trackerEvents.map((item) => item.eventId));

      for (const sourceEvent of sourceHistory) {
        if (!trackerEventIds.has(sourceEvent.eventId)) {
          mismatches.push({
            mismatchType: "MISSING_LIFECYCLE_EVENT",
            beneficiaryId: sourceBeneficiary.beneficiaryId,
            enrollmentId: sourceEnrollment.enrollmentId,
            sourceValue: sourceEvent.eventId,
            trackerValue: null,
            recommendedAction: "Replay missing event via retry endpoint",
          });
        }
      }
    }
  }

  return {
    totalMismatches: mismatches.length,
    mismatches,
  };
};

module.exports = {
  listIntegrationEvents,
  retryIntegrationEvent,
  retryFailedIntegrationEvents,
  listIntegrationErrorLogs,
  exportIntegrationLogsCsv,
  testIntegrationConnections,
  runReconciliation,
};
