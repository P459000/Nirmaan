import api from "./api";

export const getTrackerDashboard = async (params = {}) => {
  const response = await api.get("/tracker/dashboard", { params });
  return response.data?.data;
};

export const exportTrackerDashboard = async (params = {}) => {
  const response = await api.get("/tracker/dashboard/export", {
    params,
    responseType: "blob",
  });
  return response.data;
};

export const getTrackerBeneficiaries = async (params = {}) => {
  const response = await api.get("/tracker/beneficiaries", { params });
  return (
    response.data?.data || {
      summary: { totalBeneficiaries: 0, totalTrendPercent: 0, programs: [] },
      filterOptions: { programs: [], statuses: [], locations: [] },
      pagination: { page: 1, pageSize: 10, totalRows: 0, totalPages: 1 },
      rows: [],
    }
  );
};

export const exportTrackerBeneficiaries = async (params = {}) => {
  const response = await api.get("/tracker/beneficiaries/export", {
    params,
    responseType: "blob",
  });
  return response.data;
};

export const getTrackerBeneficiaryById = async (beneficiaryId) => {
  const response = await api.get(`/tracker/beneficiaries/${beneficiaryId}`);
  return response.data?.data;
};

export const getTrackerJourneyById = async (beneficiaryId) => {
  const response = await api.get(`/tracker/beneficiaries/${beneficiaryId}/journey`);
  return response.data?.data;
};

export const getTrackerProgress = async (params = {}) => {
  const response = await api.get("/tracker/progress", { params });
  return (
    response.data?.data || {
      totalRows: 0,
      completedCount: 0,
      inProgressCount: 0,
      completionRate: 0,
      needsAttentionCount: 0,
      filterOptions: { programs: [], statuses: [], locations: [] },
      rows: [],
    }
  );
};

export const exportTrackerProgress = async (params = {}) => {
  const response = await api.get("/tracker/progress/export", {
    params,
    responseType: "blob",
  });
  return response.data;
};

export const getTrackerRecommendations = async (params = {}) => {
  const response = await api.get("/tracker/recommendations", { params });
  const data = response.data?.data;
  if (Array.isArray(data)) {
    return data;
  }

  return data?.rows || [];
};

export const getTrackerRecommendationQueue = async (params = {}) => {
  const response = await api.get("/tracker/recommendations", { params });
  const data = response.data?.data;

  if (Array.isArray(data)) {
    return {
      summary: {
        pendingCount: data.filter((item) => item.status === "PENDING_REVIEW").length,
        approvedCount: data.filter((item) => item.status === "APPROVED").length,
        rejectedCount: data.filter((item) => item.status === "REJECTED").length,
        totalCount: data.length,
        approvedTrend: 0,
        rejectedTrend: 0,
        pendingTrend: 0,
      },
      filterOptions: {
        programs: [],
        statuses: [],
        confidenceLevels: ["HIGH", "MEDIUM", "LOW", "NEEDS_REVIEW"],
      },
      pagination: {
        page: 1,
        pageSize: data.length || 10,
        totalRows: data.length,
        totalPages: 1,
      },
      rows: data,
    };
  }

  return (
    data || {
      summary: {
        pendingCount: 0,
        approvedCount: 0,
        rejectedCount: 0,
        totalCount: 0,
        approvedTrend: 0,
        rejectedTrend: 0,
        pendingTrend: 0,
      },
      filterOptions: {
        programs: [],
        statuses: [],
        confidenceLevels: ["HIGH", "MEDIUM", "LOW", "NEEDS_REVIEW"],
      },
      pagination: { page: 1, pageSize: 10, totalRows: 0, totalPages: 1 },
      rows: [],
    }
  );
};

export const updateTrackerRecommendationStatus = async (
  recommendationId,
  payload,
) => {
  const response = await api.patch(
    `/tracker/recommendations/${recommendationId}`,
    payload,
  );
  return response.data?.data;
};

export const getTrackerRecommendationById = async (recommendationId) => {
  const response = await api.get(`/tracker/recommendations/${recommendationId}`);
  return response.data?.data;
};

export const recalculateTrackerRecommendations = async (beneficiaryId) => {
  const response = await api.post(
    `/tracker/recommendations/recalculate/${beneficiaryId}`,
  );
  return response.data?.data;
};

export const getTrackerAlerts = async (params = {}) => {
  const response = await api.get("/tracker/alerts", { params });
  const data = response.data?.data;
  if (Array.isArray(data)) {
    return data;
  }

  return data?.rows || [];
};

export const getTrackerAttentionCentre = async (params = {}) => {
  const response = await api.get("/tracker/alerts", { params });
  const data = response.data?.data;

  if (Array.isArray(data)) {
    const openRows = data.filter((item) => item.status !== "RESOLVED");
    return {
      summary: {
        totalOpen: openRows.length,
        highSeverity: openRows.filter((item) => item.severity === "HIGH").length,
        overdue: openRows.filter((item) => item.type === "PROGRAMME_OVERDUE").length,
        noUpdate30: openRows.filter((item) => item.type === "NO_PROGRESS_UPDATE").length,
        missingInfo: openRows.filter((item) => item.type === "MISSING_DATA").length,
        openTrend: 0,
        highTrend: 0,
        overdueTrend: 0,
      },
      queues: {
        all: openRows.length,
        high: openRows.filter((item) => item.severity === "HIGH").length,
        medium: openRows.filter((item) => item.severity === "MEDIUM").length,
        low: openRows.filter((item) => item.severity === "LOW").length,
        resolved: data.filter((item) => item.status === "RESOLVED").length,
      },
      typeBreakdown: [],
      filterOptions: {
        programs: [],
        types: [],
        severities: ["LOW", "MEDIUM", "HIGH"],
        statuses: ["OPEN", "ACKNOWLEDGED", "RESOLVED"],
        queueOptions: ["ALL", "HIGH", "MEDIUM", "LOW", "RESOLVED"],
      },
      pagination: {
        page: 1,
        pageSize: data.length || 10,
        totalRows: data.length,
        totalPages: 1,
      },
      rows: data,
    };
  }

  return (
    data || {
      summary: {
        totalOpen: 0,
        highSeverity: 0,
        overdue: 0,
        noUpdate30: 0,
        missingInfo: 0,
        openTrend: 0,
        highTrend: 0,
        overdueTrend: 0,
      },
      queues: { all: 0, high: 0, medium: 0, low: 0, resolved: 0 },
      typeBreakdown: [],
      filterOptions: {
        programs: [],
        types: [],
        severities: ["LOW", "MEDIUM", "HIGH"],
        statuses: ["OPEN", "ACKNOWLEDGED", "RESOLVED"],
        queueOptions: ["ALL", "HIGH", "MEDIUM", "LOW", "RESOLVED"],
      },
      pagination: { page: 1, pageSize: 10, totalRows: 0, totalPages: 1 },
      rows: [],
    }
  );
};

export const exportTrackerAlerts = async (params = {}) => {
  const response = await api.get("/tracker/alerts/export", {
    params,
    responseType: "blob",
  });
  return response.data;
};

export const updateTrackerAlertStatus = async (alertId, payload) => {
  const response = await api.patch(`/tracker/alerts/${alertId}`, payload);
  return response.data?.data;
};

export const getTrackerIntegrationEvents = async (params = {}) => {
  const response = await api.get("/tracker/integration-events", { params });
  const data = response.data?.data;

  if (Array.isArray(data)) {
    return {
      summary: {
        totalEvents: data.length,
        processedSuccessfully: data.filter((item) => item.processingStatus === "PROCESSED").length,
        failed: data.filter((item) => item.processingStatus === "FAILED").length,
        retrying: data.filter((item) => item.processingStatus === "RETRY_PENDING").length,
        duplicatesIgnored: data.filter((item) => item.processingStatus === "DUPLICATE").length,
        successRate: data.length
          ? Math.round(
              (data.filter((item) => item.processingStatus === "PROCESSED").length / data.length) *
                100,
            )
          : 0,
        totalEventsTrend: 0,
        processedTrend: 0,
        failedTrend: 0,
      },
      queues: {
        recent: data.length,
        failed: data.filter((item) => item.processingStatus === "FAILED").length,
        retry: data.filter((item) => item.processingStatus === "RETRY_PENDING").length,
        duplicate: data.filter((item) => item.processingStatus === "DUPLICATE").length,
      },
      filterOptions: {
        sourceSystems: [...new Set(data.map((item) => item.sourceSystem).filter(Boolean))],
        eventTypes: [...new Set(data.map((item) => item.eventType).filter(Boolean))],
        statuses: ["RECEIVED", "PROCESSING", "PROCESSED", "FAILED", "DUPLICATE", "RETRY_PENDING"],
        queueOptions: ["RECENT", "FAILED", "RETRY", "DUPLICATE"],
      },
      healthCards: [],
      pagination: {
        page: 1,
        pageSize: data.length || 10,
        totalRows: data.length,
        totalPages: 1,
      },
      rows: data,
    };
  }

  return (
    data || {
      summary: {
        totalEvents: 0,
        processedSuccessfully: 0,
        failed: 0,
        retrying: 0,
        duplicatesIgnored: 0,
        successRate: 0,
        totalEventsTrend: 0,
        processedTrend: 0,
        failedTrend: 0,
      },
      queues: { recent: 0, failed: 0, retry: 0, duplicate: 0 },
      filterOptions: {
        sourceSystems: [],
        eventTypes: [],
        statuses: ["RECEIVED", "PROCESSING", "PROCESSED", "FAILED", "DUPLICATE", "RETRY_PENDING"],
        queueOptions: ["RECENT", "FAILED", "RETRY", "DUPLICATE"],
      },
      healthCards: [],
      pagination: { page: 1, pageSize: 10, totalRows: 0, totalPages: 1 },
      rows: [],
    }
  );
};

export const retryTrackerIntegrationEvent = async (eventId) => {
  const response = await api.post(`/tracker/integration-events/${eventId}/retry`);
  return response.data?.data;
};

export const retryTrackerFailedIntegrationEvents = async (payload = {}) => {
  const response = await api.post("/tracker/integration-events/retry-failed", payload);
  return response.data?.data;
};

export const getTrackerIntegrationErrorLogs = async (params = {}) => {
  const response = await api.get("/tracker/integration-events/error-logs", { params });
  return response.data?.data || [];
};

export const exportTrackerIntegrationLogs = async (params = {}) => {
  const response = await api.get("/tracker/integration-events/export", {
    params,
    responseType: "blob",
  });
  return response.data;
};

export const testTrackerIntegrationConnections = async () => {
  const response = await api.get("/tracker/integration-events/test-connection");
  return response.data?.data;
};

export const runTrackerReconciliation = async () => {
  const response = await api.post("/tracker/reconciliation/run");
  return response.data?.data;
};

export const getTrackerReferrals = async (params = {}) => {
  const response = await api.get("/tracker/referrals", { params });
  return response.data?.data || [];
};

export const createTrackerReferral = async (payload, idempotencyKey = "") => {
  const response = await api.post("/tracker/referrals", payload, {
    headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {},
  });
  return response.data?.data;
};

export const getTrackerReferralById = async (referralId) => {
  const response = await api.get(`/tracker/referrals/${referralId}`);
  return response.data?.data;
};

export const updateTrackerReferralStatus = async (referralId, payload) => {
  const response = await api.patch(`/tracker/referrals/${referralId}/status`, payload);
  return response.data?.data;
};

export const getTrackerDuplicateReviews = async (params = {}) => {
  const response = await api.get("/tracker/duplicates", { params });
  return response.data?.data || [];
};

export const detectTrackerDuplicate = async (payload) => {
  const response = await api.post("/tracker/duplicates/detect", payload);
  return response.data?.data;
};

export const decideTrackerDuplicateReview = async (reviewId, payload) => {
  const response = await api.patch(`/tracker/duplicates/${reviewId}/decision`, payload);
  return response.data?.data;
};

export const getTrackerIntegrationConfigs = async (params = {}) => {
  const response = await api.get("/tracker/integrations/configs", { params });
  return response.data?.data || [];
};

export const createTrackerIntegrationConfig = async (payload) => {
  const response = await api.post("/tracker/integrations/configs", payload);
  return response.data?.data;
};

export const updateTrackerIntegrationConfig = async (configId, payload) => {
  const response = await api.patch(`/tracker/integrations/configs/${configId}`, payload);
  return response.data?.data;
};

export const getTrackerAuditLogs = async (params = {}) => {
  const response = await api.get("/tracker/audit-logs", { params });
  return response.data?.data || [];
};
