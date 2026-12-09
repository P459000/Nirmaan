const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const healthRoutes = require("./routes/healthRoutes");
const authRoutes = require("./routes/authRoutes");
const programRoutes = require("./routes/programRoutes");
const beneficiaryRoutes = require("./routes/beneficiaryRoutes");
const enrollmentRoutes = require("./routes/enrollmentRoutes");
const trackerRoutes = require("./routes/trackerRoutes");
const donorRoutes = require("./routes/donorRoutes");
const userRoutes = require("./routes/userRoutes");
const errorHandler = require("./middleware/errorHandler");
const properties = require("./config/properties");
const openApi = require("../openapi.json");

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: properties.app.corsOrigin,
    credentials: true,
  }),
);
app.use(morgan("dev"));
app.use(express.json());

app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/programs", programRoutes);
app.use("/api/beneficiaries", beneficiaryRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/tracker", trackerRoutes);
app.use("/api/donors", donorRoutes);
app.use("/api/users", userRoutes);
app.use("/api/v1/beneficiaries", beneficiaryRoutes);
app.use("/api/v1/enrollments", enrollmentRoutes);
app.use("/api/v1/tracker", trackerRoutes);
app.get("/api/docs/openapi.json", (req, res) => {
  res.status(200).json(openApi);
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: properties.app.routeNotFoundMessage,
    errors: [],
  });
});

app.use(errorHandler);

module.exports = app;
