const express = require("express");
const {
  createBeneficiaryHandler,
  listBeneficiariesHandler,
  getBeneficiaryHandler,
  updateBeneficiaryHandler,
  searchBeneficiariesHandler,
  matchCheckHandler,
  getBeneficiaryJourneyHandler,
} = require("../controllers/beneficiaryController");
const {
  getBeneficiaryEnrollmentsHandler,
} = require("../controllers/enrollmentController");
const { requireAuth, canEdit, canView } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth);

router.post(
  "/",
  canEdit,
  createBeneficiaryHandler,
);
router.post(
  "/match-check",
  canView,
  matchCheckHandler,
);
router.post(
  "/search",
  canView,
  searchBeneficiariesHandler,
);
router.get(
  "/",
  canView,
  listBeneficiariesHandler,
);
router.get(
  "/:beneficiaryId/journey",
  canView,
  getBeneficiaryJourneyHandler,
);
router.get(
  "/:beneficiaryId/enrollments",
  canView,
  getBeneficiaryEnrollmentsHandler,
);
router.get(
  "/:beneficiaryId",
  canView,
  getBeneficiaryHandler,
);
router.put(
  "/:beneficiaryId",
  canEdit,
  updateBeneficiaryHandler,
);
router.patch(
  "/:beneficiaryId",
  canEdit,
  updateBeneficiaryHandler,
);

module.exports = router;
