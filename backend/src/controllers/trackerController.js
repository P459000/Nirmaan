const {
  listTrackerBeneficiaries,
  exportTrackerBeneficiariesCsv,
  getTrackerBeneficiaryById,
  getTrackerJourneyByBeneficiaryId,
  getTrackerDashboard,
  exportTrackerDashboardCsv,
  getTrackerProgress,
  exportTrackerProgressCsv,
} = require("../services/trackerService");
const {
  evaluateRecommendationsForBeneficiary,
  listRecommendations,
  getRecommendationById,
  updateRecommendationStatus,
} = require("../services/recommendationService");
const {
  listAlerts,
  exportAlertsCsv,
  updateAlertStatus,
} = require("../services/alertService");
const {
  listIntegrationEvents,
  retryIntegrationEvent,
  retryFailedIntegrationEvents,
  listIntegrationErrorLogs,
  exportIntegrationLogsCsv,
  testIntegrationConnections,
  runReconciliation,
} = require("../services/integrationMonitorService");
const { processProgrammeWebhook } = require("../services/trackerWebhookService");
const {
  createReferral,
  listReferrals,
  getReferralById,
  updateReferralStatus,
} = require("../services/referralService");
const {
  createDuplicateReview,
  listDuplicateReviews,
  decideDuplicateReview,
} = require("../services/duplicateReviewService");
const {
  listIntegrationConfigs,
  createIntegrationConfig,
  updateIntegrationConfig,
} = require("../services/integrationConfigService");
const { listAuditLogs } = require("../services/auditService");
const { getStoredResponse, storeResponse } = require("../services/idempotencyService");
const properties = require("../config/properties");

const REFERRAL_IDEMPOTENCY_ENDPOINT = "POST:/api/tracker/referrals";

const listTrackerBeneficiariesHandler = async (req, res, next) => {
  try {
    const beneficiaries = await listTrackerBeneficiaries(req.query);

    return res.status(200).json({
      success: true,
      message: beneficiaries.pagination.totalRows
        ? "Unified beneficiaries fetched successfully"
        : "No unified beneficiaries available yet",
      data: beneficiaries,
    });
  } catch (error) {
    return next(error);
  }
};

const exportTrackerBeneficiariesHandler = async (req, res, next) => {
  try {
    const csv = await exportTrackerBeneficiariesCsv(req.query);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=tracker-beneficiaries-${Date.now()}.csv`,
    );

    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
};

const getTrackerBeneficiaryHandler = async (req, res, next) => {
  try {
    const beneficiary = await getTrackerBeneficiaryById(req.params.beneficiaryId);

    return res.status(200).json({
      success: true,
      message: beneficiary
        ? "Unified beneficiary fetched successfully"
        : "Unified beneficiary not available yet",
      data: beneficiary,
    });
  } catch (error) {
    return next(error);
  }
};

const getTrackerJourneyHandler = async (req, res, next) => {
  try {
    const journey = await getTrackerJourneyByBeneficiaryId(req.params.beneficiaryId);

    return res.status(200).json({
      success: true,
      message:
        journey.beneficiary || journey.enrollments.length || journey.events.length
          ? "Unified journey fetched successfully"
          : "Unified journey is empty for this beneficiary",
      data: journey,
    });
  } catch (error) {
    return next(error);
  }
};

const getTrackerDashboardHandler = async (req, res, next) => {
  try {
    const dashboard = await getTrackerDashboard(req.query);

    return res.status(200).json({
      success: true,
      message:
        dashboard.totalBeneficiaries > 0
          ? "Tracker dashboard fetched successfully"
          : "Tracker dashboard is currently empty",
      data: dashboard,
    });
  } catch (error) {
    return next(error);
  }
};

const exportTrackerDashboardHandler = async (req, res, next) => {
  try {
    const csv = await exportTrackerDashboardCsv(req.query);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=tracker-overview-${Date.now()}.csv`,
    );

    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
};

const getTrackerProgressHandler = async (req, res, next) => {
  try {
    const progress = await getTrackerProgress(req.query);

    return res.status(200).json({
      success: true,
      message:
        progress.totalRows > 0
          ? "Tracker progress fetched successfully"
          : "No tracker progress records available yet",
      data: progress,
    });
  } catch (error) {
    return next(error);
  }
};

const exportTrackerProgressHandler = async (req, res, next) => {
  try {
    const csv = await exportTrackerProgressCsv(req.query);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=tracker-progress-${Date.now()}.csv`,
    );

    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
};

const listRecommendationsHandler = async (req, res, next) => {
  try {
    const recommendations = await listRecommendations(req.query);

    return res.status(200).json({
      success: true,
      message: recommendations.pagination.totalRows
        ? "Recommendations fetched successfully"
        : "No recommendations generated yet",
      data: recommendations,
    });
  } catch (error) {
    return next(error);
  }
};

const updateRecommendationStatusHandler = async (req, res, next) => {
  try {
    const updated = await updateRecommendationStatus(
      req.params.recommendationId,
      req.body,
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Recommendation not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Recommendation status updated successfully",
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

const getRecommendationDetailHandler = async (req, res, next) => {
  try {
    const recommendation = await getRecommendationById(req.params.recommendationId);

    if (!recommendation) {
      return res.status(404).json({
        success: false,
        message: "Recommendation not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Recommendation fetched successfully",
      data: recommendation,
    });
  } catch (error) {
    return next(error);
  }
};

const recalculateRecommendationsHandler = async (req, res, next) => {
  try {
    const created = await evaluateRecommendationsForBeneficiary(
      req.params.beneficiaryId,
    );

    return res.status(200).json({
      success: true,
      message: "Recommendation recalculation completed",
      data: {
        beneficiaryId: req.params.beneficiaryId.toUpperCase(),
        createdCount: created.length,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const listAlertsHandler = async (req, res, next) => {
  try {
    const alerts = await listAlerts(req.query);

    return res.status(200).json({
      success: true,
      message: alerts.pagination.totalRows
        ? "Alerts fetched successfully"
        : "No alerts found",
      data: alerts,
    });
  } catch (error) {
    return next(error);
  }
};

const exportAlertsHandler = async (req, res, next) => {
  try {
    const csv = await exportAlertsCsv(req.query);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=tracker-attention-${Date.now()}.csv`,
    );

    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
};

const updateAlertStatusHandler = async (req, res, next) => {
  try {
    const updated = await updateAlertStatus(req.params.alertId, req.body);

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Alert not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Alert status updated successfully",
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

const listIntegrationEventsHandler = async (req, res, next) => {
  try {
    const events = await listIntegrationEvents(req.query);

    return res.status(200).json({
      success: true,
      message: events.pagination.totalRows
        ? "Integration events fetched successfully"
        : "No integration events found",
      data: events,
    });
  } catch (error) {
    return next(error);
  }
};

const retryIntegrationEventHandler = async (req, res, next) => {
  try {
    const retried = await retryIntegrationEvent(req.params.eventId);

    if (!retried) {
      return res.status(404).json({
        success: false,
        message: "Integration event not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Integration event retried successfully",
      data: retried,
    });
  } catch (error) {
    return next(error);
  }
};

const retryFailedIntegrationEventsHandler = async (req, res, next) => {
  try {
    const result = await retryFailedIntegrationEvents(req.body?.limit);

    return res.status(200).json({
      success: true,
      message: "Failed integration events retry attempted",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const listIntegrationErrorLogsHandler = async (req, res, next) => {
  try {
    const logs = await listIntegrationErrorLogs(req.query);

    return res.status(200).json({
      success: true,
      message: logs.length ? "Integration error logs fetched successfully" : "No integration error logs found",
      data: logs,
    });
  } catch (error) {
    return next(error);
  }
};

const exportIntegrationLogsHandler = async (req, res, next) => {
  try {
    const csv = await exportIntegrationLogsCsv(req.query);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=tracker-integration-logs-${Date.now()}.csv`,
    );

    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
};

const testIntegrationConnectionsHandler = async (req, res, next) => {
  try {
    const result = await testIntegrationConnections();

    return res.status(200).json({
      success: true,
      message: "Integration connection test completed",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const runReconciliationHandler = async (req, res, next) => {
  try {
    const result = await runReconciliation();

    return res.status(200).json({
      success: true,
      message: "Reconciliation completed",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const receiveProgrammeWebhookHandler = async (req, res, next) => {
  try {
    const expectedSecret = properties.webhook.secret;
    const providedSecret = req.header("X-Webhook-Secret");

    if (!providedSecret || providedSecret !== expectedSecret) {
      return res.status(401).json({
        success: false,
        message: "Invalid webhook secret",
        errors: [],
      });
    }

    const processing = await processProgrammeWebhook(req.body);
    return res.status(200).json(processing.result);
  } catch (error) {
    return next(error);
  }
};

const createReferralHandler = async (req, res, next) => {
  try {
    const idempotencyKey = req.header("Idempotency-Key") || "";

    const stored = await getStoredResponse({
      idempotencyKey,
      endpoint: REFERRAL_IDEMPOTENCY_ENDPOINT,
      payload: req.body,
    });

    if (stored) {
      return res.status(stored.status).json(stored.body);
    }

    const created = await createReferral(req.body, req.user?.username || "SYSTEM");
    const responseBody = {
      success: true,
      message: "Referral created successfully",
      data: created,
    };

    await storeResponse({
      idempotencyKey,
      endpoint: REFERRAL_IDEMPOTENCY_ENDPOINT,
      payload: req.body,
      status: 201,
      body: responseBody,
    });

    return res.status(201).json(responseBody);
  } catch (error) {
    return next(error);
  }
};

const listReferralsHandler = async (req, res, next) => {
  try {
    const rows = await listReferrals(req.query);

    return res.status(200).json({
      success: true,
      message: rows.length ? "Referrals fetched successfully" : "No referrals found",
      data: rows,
    });
  } catch (error) {
    return next(error);
  }
};

const getReferralHandler = async (req, res, next) => {
  try {
    const referral = await getReferralById(req.params.referralId);

    if (!referral) {
      return res.status(404).json({
        success: false,
        message: "Referral not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Referral fetched successfully",
      data: referral,
    });
  } catch (error) {
    return next(error);
  }
};

const updateReferralStatusHandler = async (req, res, next) => {
  try {
    const referral = await updateReferralStatus(
      req.params.referralId,
      req.body,
      req.user?.username || "SYSTEM",
    );

    if (!referral) {
      return res.status(404).json({
        success: false,
        message: "Referral not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Referral status updated successfully",
      data: referral,
    });
  } catch (error) {
    return next(error);
  }
};

const detectDuplicateHandler = async (req, res, next) => {
  try {
    const review = await createDuplicateReview(req.body, req.user?.username || "SYSTEM");

    if (!review) {
      return res.status(200).json({
        success: true,
        message: "No duplicate detected",
        data: null,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Potential duplicate detected",
      data: review,
    });
  } catch (error) {
    return next(error);
  }
};

const listDuplicateReviewsHandler = async (req, res, next) => {
  try {
    const rows = await listDuplicateReviews(req.query);
    return res.status(200).json({
      success: true,
      message: rows.length
        ? "Duplicate reviews fetched successfully"
        : "No duplicate reviews found",
      data: rows,
    });
  } catch (error) {
    return next(error);
  }
};

const decideDuplicateReviewHandler = async (req, res, next) => {
  try {
    const updated = await decideDuplicateReview(
      req.params.reviewId,
      req.body,
      req.user?.username || "SYSTEM",
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Duplicate review not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Duplicate review decision saved",
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

const listIntegrationConfigsHandler = async (req, res, next) => {
  try {
    const rows = await listIntegrationConfigs(req.query);

    return res.status(200).json({
      success: true,
      message: rows.length
        ? "Integration configurations fetched successfully"
        : "No integration configurations found",
      data: rows,
    });
  } catch (error) {
    return next(error);
  }
};

const createIntegrationConfigHandler = async (req, res, next) => {
  try {
    const created = await createIntegrationConfig(req.body);

    return res.status(201).json({
      success: true,
      message: "Integration configuration created successfully",
      data: created,
    });
  } catch (error) {
    return next(error);
  }
};

const updateIntegrationConfigHandler = async (req, res, next) => {
  try {
    const updated = await updateIntegrationConfig(req.params.configId, req.body);

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Integration configuration not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Integration configuration updated successfully",
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

const listAuditLogsHandler = async (req, res, next) => {
  try {
    const rows = await listAuditLogs(req.query);

    return res.status(200).json({
      success: true,
      message: rows.length ? "Audit logs fetched successfully" : "No audit logs found",
      data: rows,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listTrackerBeneficiariesHandler,
  exportTrackerBeneficiariesHandler,
  getTrackerBeneficiaryHandler,
  getTrackerJourneyHandler,
  getTrackerDashboardHandler,
  exportTrackerDashboardHandler,
  getTrackerProgressHandler,
  exportTrackerProgressHandler,
  listRecommendationsHandler,
  getRecommendationDetailHandler,
  updateRecommendationStatusHandler,
  recalculateRecommendationsHandler,
  listAlertsHandler,
  exportAlertsHandler,
  updateAlertStatusHandler,
  listIntegrationEventsHandler,
  retryIntegrationEventHandler,
  retryFailedIntegrationEventsHandler,
  listIntegrationErrorLogsHandler,
  exportIntegrationLogsHandler,
  testIntegrationConnectionsHandler,
  runReconciliationHandler,
  receiveProgrammeWebhookHandler,
  createReferralHandler,
  listReferralsHandler,
  getReferralHandler,
  updateReferralStatusHandler,
  detectDuplicateHandler,
  listDuplicateReviewsHandler,
  decideDuplicateReviewHandler,
  listIntegrationConfigsHandler,
  createIntegrationConfigHandler,
  updateIntegrationConfigHandler,
  listAuditLogsHandler,
};
