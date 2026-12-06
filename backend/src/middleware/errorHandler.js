const properties = require("../config/properties");

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal server error";

  if (process.env.NODE_ENV !== properties.runtime.testEnvironmentName) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors: err.errors || [],
    metadata: err.metadata || {},
  });
};

module.exports = errorHandler;
