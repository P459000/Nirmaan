const express = require("express");
const {
  createBeneficiaryHandler,
  listBeneficiariesHandler,
  getBeneficiaryHandler,
  updateBeneficiaryHandler,
  searchBeneficiariesHandler,
  getBeneficiaryJourneyHandler,
} = require("../controllers/beneficiaryController");
const {
  getBeneficiaryEnrollmentsHandler,
} = require("../controllers/enrollmentController");
const { requireAuth, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth);

router.post(
  "/",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR"),
  createBeneficiaryHandler,
);
router.post(
  "/search",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  searchBeneficiariesHandler,
);
router.get(
  "/",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  listBeneficiariesHandler,
);
router.get(
  "/:beneficiaryId/journey",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  getBeneficiaryJourneyHandler,
);
router.get(
  "/:beneficiaryId/enrollments",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  getBeneficiaryEnrollmentsHandler,
);
router.get(
  "/:beneficiaryId",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"),
  getBeneficiaryHandler,
);
router.put(
  "/:beneficiaryId",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR"),
  updateBeneficiaryHandler,
);
router.patch(
  "/:beneficiaryId",
  authorizeRoles("ADMIN", "PROGRAMME_OPERATOR"),
  updateBeneficiaryHandler,
);

module.exports = router;
