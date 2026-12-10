const Alert = require("../models/Alert");
const Counter = require("../models/Counter");
const UnifiedBeneficiary = require("../models/UnifiedBeneficiary");
const UnifiedEnrollment = require("../models/UnifiedEnrollment");
const Recommendation = require("../models/Recommendation");
const ProcessedWebhookEvent = require("../models/ProcessedWebhookEvent");
const WebhookDeliveryLog = require("../models/WebhookDeliveryLog");
const properties = require("../config/properties");

const ALERT_STATUSES = properties.tracker.alerts.statuses;
const ALERT_SEVERITIES = properties.tracker.alerts.severities;
const ALERT_TYPES = properties.tracker.alerts.types;

const ALERT_TYPE_LABELS = {
  NO_PROGRESS_UPDATE: "No update for 30+ days",
  PROGRAMME_OVERDUE: "Programme overdue",
  POSSIBLE_DUPLICATE: "Possible duplicate",
  NEXT_PROGRAMME_ELIGIBLE: "Next programme eligible",
  MISSING_DATA: "Missing information",
  WEBHOOK_FAILED: "Integration issue",
  INTEGRATION_OUT_OF_SYNC: "Integration issue",
};

const ALERT_DETAIL_BY_TYPE = {
  NO_PROGRESS_UPDATE: "No activity recorded",
  PROGRAMME_OVERDUE: "Expected completion date passed",
  POSSIBLE_DUPLICATE: "Potential duplicate profile",
  NEXT_PROGRAMME_ELIGIBLE: "Eligible for next programme",
  MISSING_DATA: "Key details incomplete",
  WEBHOOK_FAILED: "Webhook processing issue",
  INTEGRATION_OUT_OF_SYNC: "Sync requires intervention",
};

const daysBetween = (fromDate, toDate = new Date()) => {
  if (!fromDate) {
    return null;
  }

  const from = new Date(fromDate);
  const to = new Date(toDate);
  const millisecondsInDay = 1000 * 60 * 60 * 24;
  return Math.max(0, Math.floor((to - from) / millisecondsInDay));
};

const generateAlertId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { key: "alert" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  const serial = 10000 + counter.seq;
  return `ALT-${serial}`;
};

const buildAlertFingerprint = ({ beneficiaryId, type, programCode }) =>
  [String(beneficiaryId || ""), String(type || ""), String(programCode || "")].join("|");

const ensureAlert = async ({ beneficiaryId = "", type, severity, message, programCode = "" }) => {
  const fingerprint = buildAlertFingerprint({ beneficiaryId, type, programCode });
  const existing = await Alert.findOne({
    beneficiaryId: beneficiaryId || "",
    type,
    programCode: programCode || "",
    status: { $in: ["OPEN", "ACKNOWLEDGED"] },
  });

  if (existing) {
    existing.message = message;
    existing.severity = severity;
    await existing.save();
    return existing;
  }

  const alertId = await generateAlertId();
  return Alert.create({
    alertId,
    beneficiaryId: beneficiaryId || "",
    type,
    severity,
    message,
    programCode: programCode || "",
    status: "OPEN",
    fingerprint,
  });
};

const closeObsoleteAlerts = async (activeFingerprints = new Set()) => {
  const openAlerts = await Alert.find({ status: { $in: ["OPEN", "ACKNOWLEDGED"] } }).lean();

  const toResolve = openAlerts.filter((item) => {
    const fingerprint = buildAlertFingerprint({
      beneficiaryId: item.beneficiaryId,
      type: item.type,
      programCode: item.programCode,
    });

    return !activeFingerprints.has(fingerprint);
  });

  if (!toResolve.length) {
    return;
  }

  await Alert.updateMany(
    { _id: { $in: toResolve.map((item) => item._id) } },
    {
      $set: {
        status: "RESOLVED",
      },
    },
  );
};

const toAlertTypeLabel = (type = "") => ALERT_TYPE_LABELS[String(type).toUpperCase()] || "Other";

const toAlertDetail = (item = {}) => {
  const type = String(item.type || "").toUpperCase();
  if (ALERT_DETAIL_BY_TYPE[type]) {
    return ALERT_DETAIL_BY_TYPE[type];
  }

  return String(item.message || "").trim() || "Needs review";
};

const toDateFilter = (filters = {}) => {
  const createdAt = {};

  if (filters.fromDate) {
    const from = new Date(filters.fromDate);
    if (!Number.isNaN(from.getTime())) {
      from.setUTCHours(0, 0, 0, 0);
      createdAt.$gte = from;
    }
  }

  if (filters.toDate) {
    const to = new Date(filters.toDate);
    if (!Number.isNaN(to.getTime())) {
      to.setUTCHours(23, 59, 59, 999);
      createdAt.$lte = to;
    }
  }

  return Object.keys(createdAt).length ? createdAt : null;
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

const applyQueueFilter = (rows = [], queue = "ALL") => {
  const normalized = String(queue || "ALL").toUpperCase();

  if (normalized === "HIGH") {
    return rows.filter((item) => item.severity === "HIGH" && item.status !== "RESOLVED");
  }

  if (normalized === "MEDIUM") {
    return rows.filter((item) => item.severity === "MEDIUM" && item.status !== "RESOLVED");
  }

  if (normalized === "LOW") {
    return rows.filter((item) => item.severity === "LOW" && item.status !== "RESOLVED");
  }

  if (normalized === "RESOLVED") {
    return rows.filter((item) => item.status === "RESOLVED");
  }

  return rows.filter((item) => item.status !== "RESOLVED");
};

const escapeCsv = (value) => {
  const text = String(value ?? "");
  if (text.includes(",") || text.includes("\n") || text.includes("\"")) {
    return `"${text.replaceAll("\"", "\"\"")}"`;
  }

  return text;
};

const createOrRefreshAlerts = async () => {
  const [beneficiaries, enrollments, recommendations, failedEvents, failedDeliveries] =
    await Promise.all([
      UnifiedBeneficiary.find({}).lean(),
      UnifiedEnrollment.find({}).lean(),
      Recommendation.find({ status: { $in: ["PENDING_REVIEW", "APPROVED"] } }).lean(),
      ProcessedWebhookEvent.find({ status: { $in: ["FAILED", "RETRY_PENDING"] } })
        .sort({ updatedAt: -1 })
        .limit(20)
        .lean(),
      WebhookDeliveryLog.find({ status: "FAILED" }).sort({ attemptedAt: -1 }).limit(20).lean(),
    ]);

  const beneficiaryById = new Map(beneficiaries.map((item) => [item.beneficiaryId, item]));
  const fingerprints = new Set();

  for (const enrollment of enrollments) {
    const beneficiary = beneficiaryById.get(enrollment.beneficiaryId);
    const staleDays = daysBetween(enrollment.updatedAt);
    const daysSinceEnrollment = daysBetween(enrollment.createdAt);

    if (staleDays > properties.tracker.progressThresholds.staleUpdateDays) {
      const type = "NO_PROGRESS_UPDATE";
      fingerprints.add(
        buildAlertFingerprint({
          beneficiaryId: enrollment.beneficiaryId,
          type,
          programCode: enrollment.programCode,
        }),
      );
      await ensureAlert({
        beneficiaryId: enrollment.beneficiaryId,
        type,
        severity: "MEDIUM",
        message: `No progress update for ${staleDays} days`,
        programCode: enrollment.programCode,
      });
    }

    if (
      ["ENROLLED", "IN_PROGRESS"].includes(enrollment.status) &&
      daysSinceEnrollment > properties.tracker.progressThresholds.overdueDays &&
      enrollment.completionPercentage < 100
    ) {
      const type = "PROGRAMME_OVERDUE";
      fingerprints.add(
        buildAlertFingerprint({
          beneficiaryId: enrollment.beneficiaryId,
          type,
          programCode: enrollment.programCode,
        }),
      );
      await ensureAlert({
        beneficiaryId: enrollment.beneficiaryId,
        type,
        severity: "MEDIUM",
        message: `Programme overdue for ${daysSinceEnrollment} days since enrolment`,
        programCode: enrollment.programCode,
      });
    }

    if (!beneficiary?.phone || !beneficiary?.email || !beneficiary?.location?.state) {
      const type = "MISSING_DATA";
      fingerprints.add(
        buildAlertFingerprint({
          beneficiaryId: enrollment.beneficiaryId,
          type,
          programCode: enrollment.programCode,
        }),
      );
      await ensureAlert({
        beneficiaryId: enrollment.beneficiaryId,
        type,
        severity: "LOW",
        message: "Beneficiary profile has missing required contact/location fields",
        programCode: enrollment.programCode,
      });
    }
  }

  const contactMap = new Map();
  beneficiaries.forEach((item) => {
    const keys = [item.phone, item.email].filter(Boolean);
    keys.forEach((key) => {
      const normalized = String(key).toLowerCase();
      if (!contactMap.has(normalized)) {
        contactMap.set(normalized, new Set());
      }
      contactMap.get(normalized).add(item.beneficiaryId);
    });
  });

  for (const ids of contactMap.values()) {
    if (ids.size < 2) {
      continue;
    }

    for (const beneficiaryId of ids.values()) {
      const type = "POSSIBLE_DUPLICATE";
      fingerprints.add(buildAlertFingerprint({ beneficiaryId, type, programCode: "" }));
      await ensureAlert({
        beneficiaryId,
        type,
        severity: "MEDIUM",
        message: "Possible duplicate beneficiary detected by contact match",
      });
    }
  }

  for (const recommendation of recommendations) {
    const type = "NEXT_PROGRAMME_ELIGIBLE";
    fingerprints.add(
      buildAlertFingerprint({
        beneficiaryId: recommendation.beneficiaryId,
        type,
        programCode: recommendation.recommendedProgram,
      }),
    );
    await ensureAlert({
      beneficiaryId: recommendation.beneficiaryId,
      type,
      severity: "LOW",
      message: `Eligible for ${recommendation.recommendedProgram}`,
      programCode: recommendation.recommendedProgram,
    });
  }

  for (const failed of failedEvents) {
    const type = "INTEGRATION_OUT_OF_SYNC";
    fingerprints.add(buildAlertFingerprint({ beneficiaryId: "", type, programCode: "" }));
    await ensureAlert({
      type,
      severity: "HIGH",
      message: `Tracker processing failed for event ${failed.eventId}`,
    });
  }

  for (const failed of failedDeliveries) {
    const type = "WEBHOOK_FAILED";
    fingerprints.add(buildAlertFingerprint({ beneficiaryId: "", type, programCode: "" }));
    await ensureAlert({
      type,
      severity: "HIGH",
      message: `Webhook delivery failed for event ${failed.eventId}`,
    });
  }

  await closeObsoleteAlerts(fingerprints);
};

const listAlerts = async (filters = {}) => {
  await createOrRefreshAlerts();

  const query = {};

  if (filters.type) {
    query.type = String(filters.type).toUpperCase();
  }

  if (filters.severity) {
    query.severity = String(filters.severity).toUpperCase();
  }

  if (filters.status) {
    query.status = String(filters.status).toUpperCase();
  }

  if (filters.programCode) {
    query.programCode = String(filters.programCode).toUpperCase();
  }

  const createdAtFilter = toDateFilter(filters);
  if (createdAtFilter) {
    query.createdAt = createdAtFilter;
  }

  const sortBy = String(filters.sortBy || "createdAt");
  const sortOrder = String(filters.sortOrder || "desc").toLowerCase() === "asc" ? 1 : -1;
  const sortField = new Set(["createdAt", "updatedAt", "severity", "status", "beneficiaryId"]).has(sortBy)
    ? sortBy
    : "createdAt";

  const rawRows = await Alert.find(query).sort({ [sortField]: sortOrder }).lean();
  const beneficiaryIds = [...new Set(rawRows.map((item) => item.beneficiaryId).filter(Boolean))];

  const beneficiaries = beneficiaryIds.length
    ? await UnifiedBeneficiary.find(
        { beneficiaryId: { $in: beneficiaryIds } },
        { beneficiaryId: 1, fullName: 1, phone: 1 },
      ).lean()
    : [];

  const beneficiaryMap = new Map(beneficiaries.map((item) => [item.beneficiaryId, item]));

  const enrichedRows = rawRows.map((item) => {
    const beneficiary = beneficiaryMap.get(item.beneficiaryId) || null;

    return {
      alertId: item.alertId,
      beneficiaryId: item.beneficiaryId,
      beneficiaryName: beneficiary?.fullName || item.beneficiaryId || "System",
      beneficiaryPhone: beneficiary?.phone || "",
      type: item.type,
      typeLabel: toAlertTypeLabel(item.type),
      detail: toAlertDetail(item),
      severity: item.severity,
      status: item.status,
      message: item.message,
      programCode: item.programCode,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  });

  const search = String(filters.search || "").trim().toLowerCase();
  const searchedRows = search
    ? enrichedRows.filter((item) => {
        const haystack = [
          item.alertId,
          item.beneficiaryId,
          item.beneficiaryName,
          item.beneficiaryPhone,
          item.type,
          item.typeLabel,
          item.programCode,
          item.message,
          item.detail,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return haystack.includes(search);
      })
    : enrichedRows;

  const queueFilteredRows = applyQueueFilter(searchedRows, filters.queue);
  const baseOpenRows = searchedRows.filter((item) => item.status !== "RESOLVED");
  const baseResolvedRows = searchedRows.filter((item) => item.status === "RESOLVED");

  const page = clampPage(filters.page);
  const pageSize = clampPageSize(filters.pageSize);
  const totalRows = queueFilteredRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const boundedPage = Math.min(page, totalPages);
  const start = (boundedPage - 1) * pageSize;
  const rows = queueFilteredRows.slice(start, start + pageSize);

  const openRows = queueFilteredRows.filter((item) => item.status !== "RESOLVED");
  const totalOpen = openRows.length;
  const highSeverity = openRows.filter((item) => item.severity === "HIGH").length;
  const overdue = openRows.filter((item) => item.type === "PROGRAMME_OVERDUE").length;
  const noUpdate30 = openRows.filter((item) => item.type === "NO_PROGRESS_UPDATE").length;
  const missingInfo = openRows.filter((item) => item.type === "MISSING_DATA").length;

  const queues = {
    all: baseOpenRows.length,
    high: baseOpenRows.filter((item) => item.severity === "HIGH").length,
    medium: baseOpenRows.filter((item) => item.severity === "MEDIUM").length,
    low: baseOpenRows.filter((item) => item.severity === "LOW").length,
    resolved: baseResolvedRows.length,
  };

  const { currentStart, currentEnd, previousStart, previousEnd } = toMonthWindow();
  const currentRows = queueFilteredRows.filter(
    (item) => item.createdAt >= currentStart && item.createdAt < currentEnd,
  );
  const previousRows = queueFilteredRows.filter(
    (item) => item.createdAt >= previousStart && item.createdAt < previousEnd,
  );

  const openTrend = calculateTrendPercent(
    currentRows.filter((item) => item.status !== "RESOLVED").length,
    previousRows.filter((item) => item.status !== "RESOLVED").length,
  );

  const highTrend = calculateTrendPercent(
    currentRows.filter((item) => item.status !== "RESOLVED" && item.severity === "HIGH").length,
    previousRows.filter((item) => item.status !== "RESOLVED" && item.severity === "HIGH").length,
  );

  const overdueTrend = calculateTrendPercent(
    currentRows.filter((item) => item.status !== "RESOLVED" && item.type === "PROGRAMME_OVERDUE").length,
    previousRows.filter((item) => item.status !== "RESOLVED" && item.type === "PROGRAMME_OVERDUE").length,
  );

  const typeBreakdown = [
    {
      type: "NO_PROGRESS_UPDATE",
      label: "No update for 30+ days",
      count: baseOpenRows.filter((item) => item.type === "NO_PROGRESS_UPDATE").length,
    },
    {
      type: "PROGRAMME_OVERDUE",
      label: "Programme overdue",
      count: baseOpenRows.filter((item) => item.type === "PROGRAMME_OVERDUE").length,
    },
    {
      type: "MISSING_DATA",
      label: "Missing information",
      count: baseOpenRows.filter((item) => item.type === "MISSING_DATA").length,
    },
    {
      type: "INTEGRATION_ISSUE",
      label: "Integration issue",
      count: baseOpenRows.filter(
        (item) => item.type === "INTEGRATION_OUT_OF_SYNC" || item.type === "WEBHOOK_FAILED",
      ).length,
    },
    {
      type: "POSSIBLE_DUPLICATE",
      label: "Possible duplicate",
      count: baseOpenRows.filter((item) => item.type === "POSSIBLE_DUPLICATE").length,
    },
    {
      type: "NEXT_PROGRAMME_ELIGIBLE",
      label: "Next programme eligible",
      count: baseOpenRows.filter((item) => item.type === "NEXT_PROGRAMME_ELIGIBLE").length,
    },
    {
      type: "OTHER",
      label: "Other",
      count: baseOpenRows.filter(
        (item) =>
          ![
            "NO_PROGRESS_UPDATE",
            "PROGRAMME_OVERDUE",
            "MISSING_DATA",
            "INTEGRATION_OUT_OF_SYNC",
            "WEBHOOK_FAILED",
            "POSSIBLE_DUPLICATE",
            "NEXT_PROGRAMME_ELIGIBLE",
          ].includes(item.type),
      ).length,
    },
  ];

  return {
    summary: {
      totalOpen,
      highSeverity,
      overdue,
      noUpdate30,
      missingInfo,
      openTrend,
      highTrend,
      overdueTrend,
    },
    queues,
    typeBreakdown,
    filterOptions: {
      programs: Object.values(properties.programs.codes),
      types: ALERT_TYPES,
      severities: ALERT_SEVERITIES,
      statuses: ALERT_STATUSES,
      queueOptions: ["ALL", "HIGH", "MEDIUM", "LOW", "RESOLVED"],
    },
    pagination: {
      page: boundedPage,
      pageSize,
      totalRows,
      totalPages,
    },
    rows,
  };
};

const exportAlertsCsv = async (filters = {}) => {
  const list = await listAlerts({ ...filters, page: 1, pageSize: 10000 });
  const rows = list.rows || [];

  const header = [
    "Alert ID",
    "Beneficiary ID",
    "Beneficiary Name",
    "Alert Type",
    "Programme",
    "Severity",
    "Status",
    "Message",
    "Created At",
  ];

  const lines = rows.map((item) => [
    item.alertId,
    item.beneficiaryId,
    item.beneficiaryName,
    item.typeLabel,
    item.programCode,
    item.severity,
    item.status,
    item.message,
    item.createdAt ? new Date(item.createdAt).toISOString() : "",
  ]);

  return [header, ...lines]
    .map((row) => row.map((cell) => escapeCsv(cell)).join(","))
    .join("\n");
};

const updateAlertStatus = async (alertId, payload = {}) => {
  const nextStatus = String(payload.status || "").toUpperCase();

  if (!ALERT_STATUSES.includes(nextStatus)) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = [`status must be one of: ${ALERT_STATUSES.join(", ")}`];
    throw error;
  }

  const alert = await Alert.findOne({ alertId: alertId.toUpperCase() });

  if (!alert) {
    return null;
  }

  alert.status = nextStatus;
  await alert.save();

  return {
    alertId: alert.alertId,
    beneficiaryId: alert.beneficiaryId,
    type: alert.type,
    severity: alert.severity,
    message: alert.message,
    programCode: alert.programCode,
    status: alert.status,
    createdAt: alert.createdAt,
    updatedAt: alert.updatedAt,
  };
};

module.exports = {
  createOrRefreshAlerts,
  listAlerts,
  exportAlertsCsv,
  updateAlertStatus,
};
