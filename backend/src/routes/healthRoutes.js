const express = require("express");
const properties = require("../config/properties");

const router = express.Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "UP",
    service: properties.app.serviceName,
  });
});

module.exports = router;
