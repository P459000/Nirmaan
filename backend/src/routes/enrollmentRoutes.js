const express = require("express");
const {
  createEnrollmentHandler,
  listEnrollmentsHandler,
  getEnrollmentHandler,
  getBeneficiaryEnrollmentsHandler,
  updateEnrollmentHandler,
  updateEnrollmentStatusHandler,
  getEnrollmentStatusHistoryHandler,
} = require("../controllers/enrollmentController");
const { requireAuth, canEdit, canView } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth);

router.post(
  "/",
  canEdit,
  createEnrollmentHandler,
);
router.get(
  "/",
  canView,
  listEnrollmentsHandler,
);
router.get(
  "/beneficiary/:beneficiaryId",
  canView,
  getBeneficiaryEnrollmentsHandler,
);
router.get(
  "/:enrollmentId/history",
  canView,
  getEnrollmentStatusHistoryHandler,
);
router.patch(
  "/:enrollmentId/status",
  canEdit,
  updateEnrollmentStatusHandler,
);
router.get(
  "/:enrollmentId",
  canView,
  getEnrollmentHandler,
);
router.put(
  "/:enrollmentId",
  canEdit,
  updateEnrollmentHandler,
);

module.exports = router;
