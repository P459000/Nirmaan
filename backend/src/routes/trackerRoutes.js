const express = require("express");
const {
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
} = require("../controllers/trackerController");
const { requireAuth, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/webhooks/programme-events", receiveProgrammeWebhookHandler);

router.use(requireAuth);

router.get(
  "/beneficiaries",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  listTrackerBeneficiariesHandler,
);
router.get(
  "/beneficiaries/export",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  exportTrackerBeneficiariesHandler,
);
router.get(
  "/beneficiaries/:beneficiaryId",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  getTrackerBeneficiaryHandler,
);
router.get(
  "/beneficiaries/:beneficiaryId/journey",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  getTrackerJourneyHandler,
);
router.get(
  "/dashboard",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  getTrackerDashboardHandler,
);
router.get(
  "/dashboard/export",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  exportTrackerDashboardHandler,
);
router.get(
  "/progress",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  getTrackerProgressHandler,
);
router.get(
  "/progress/export",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  exportTrackerProgressHandler,
);
router.get(
  "/recommendations",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  listRecommendationsHandler,
);
router.get(
  "/recommendations/:recommendationId",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  getRecommendationDetailHandler,
);
router.patch(
  "/recommendations/:recommendationId",
  authorizeRoles("ADMIN", "DATA_STEWARD"),
  updateRecommendationStatusHandler,
);
router.post(
  "/recommendations/recalculate/:beneficiaryId",
  authorizeRoles("ADMIN", "DATA_STEWARD"),
  recalculateRecommendationsHandler,
);
router.get(
  "/alerts",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  listAlertsHandler,
);
router.get(
  "/alerts/export",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  exportAlertsHandler,
);
router.patch(
  "/alerts/:alertId",
  authorizeRoles("ADMIN", "DATA_STEWARD"),
  updateAlertStatusHandler,
);
router.get(
  "/integration-events",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  listIntegrationEventsHandler,
);
router.post(
  "/integration-events/:eventId/retry",
  authorizeRoles("ADMIN"),
  retryIntegrationEventHandler,
);
router.post(
  "/integration-events/retry-failed",
  authorizeRoles("ADMIN", "DATA_STEWARD"),
  retryFailedIntegrationEventsHandler,
);
router.get(
  "/integration-events/error-logs",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  listIntegrationErrorLogsHandler,
);
router.get(
  "/integration-events/export",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  exportIntegrationLogsHandler,
);
router.get(
  "/integration-events/test-connection",
  authorizeRoles("ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"),
  testIntegrationConnectionsHandler,
);
router.post(
  "/reconciliation/run",
  authorizeRoles("ADMIN"),
  runReconciliationHandler,
);
router.post(
  "/referrals",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  createReferralHandler,
);
router.get(
  "/referrals",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD", "TRACKER_VIEWER"),
  listReferralsHandler,
);
router.get(
  "/referrals/:referralId",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD", "TRACKER_VIEWER"),
  getReferralHandler,
);
router.patch(
  "/referrals/:referralId/status",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  updateReferralStatusHandler,
);
router.post(
  "/duplicates/detect",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  detectDuplicateHandler,
);
router.get(
  "/duplicates",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD", "TRACKER_VIEWER"),
  listDuplicateReviewsHandler,
);
router.patch(
  "/duplicates/:reviewId/decision",
  authorizeRoles("ADMIN", "DATA_STEWARD"),
  decideDuplicateReviewHandler,
);
router.get(
  "/integrations/configs",
  authorizeRoles("ADMIN", "DATA_STEWARD"),
  listIntegrationConfigsHandler,
);
router.post(
  "/integrations/configs",
  authorizeRoles("ADMIN"),
  createIntegrationConfigHandler,
);
router.patch(
  "/integrations/configs/:configId",
  authorizeRoles("ADMIN"),
  updateIntegrationConfigHandler,
);
router.get(
  "/audit-logs",
  authorizeRoles("ADMIN", "DATA_STEWARD"),
  listAuditLogsHandler,
);

module.exports = router;
