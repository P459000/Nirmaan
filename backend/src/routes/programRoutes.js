const express = require("express");
const {
  listPrograms,
  getProgram,
} = require("../controllers/programController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth);

router.get("/", listPrograms);
router.get("/:programId", getProgram);

module.exports = router;
