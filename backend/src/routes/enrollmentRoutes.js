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
const { requireAuth, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth);

router.post(
  "/",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR"),
  createEnrollmentHandler,
);
router.get(
  "/",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  listEnrollmentsHandler,
);
router.get(
  "/beneficiary/:beneficiaryId",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  getBeneficiaryEnrollmentsHandler,
);
router.get(
  "/:enrollmentId/history",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  getEnrollmentStatusHistoryHandler,
);
router.patch(
  "/:enrollmentId/status",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR"),
  updateEnrollmentStatusHandler,
);
router.get(
  "/:enrollmentId",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  getEnrollmentHandler,
);
router.put(
  "/:enrollmentId",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR"),
  updateEnrollmentHandler,
);

module.exports = router;
