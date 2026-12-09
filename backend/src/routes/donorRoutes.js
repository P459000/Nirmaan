const express = require("express");
const {
  listDonorsHandler,
  createDonorHandler,
  getDonorHandler,
} = require("../controllers/donorController");
const { requireAuth, canEdit, canView } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth);

router.get(
  "/",
  canView,
  listDonorsHandler,
);

router.post(
  "/",
  canEdit,
  createDonorHandler,
);

router.get(
  "/:donorId",
  canView,
  getDonorHandler,
);

module.exports = router;
