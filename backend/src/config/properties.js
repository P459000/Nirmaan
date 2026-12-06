const port = Number(process.env.PORT) || 5001;

const properties = {
  app: {
    serviceName: "nirmaan-backend",
    corsOrigin: process.env.FRONTEND_URL || "http://localhost:5173",
    routeNotFoundMessage: "Route not found",
  },
  server: {
    port,
  },
  runtime: {
    testEnvironmentName: "test",
  },
  messages: {
    mongoConnected: "MongoDB connected successfully",
  },
  auth: {
    jwtSecret: "nirmaan-jwt-secret",
    internalServiceSecret: "nirmaan-internal-service-secret",
    tokenExpiresIn: "8h",
    roles: ["ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD", "TRACKER_VIEWER"],
    demoUsers: [
      {
        username: "admin",
        fullName: "Admin User",
        role: "ADMIN",
        passwordHash: "$2b$10$NAc15a4JrQTAvRuAAKatp.SDONRw3FJ/mt8kVtvE94bupvec7q7cG",
      },
      {
        username: "operator",
        fullName: "Programme Operator",
        role: "PROGRAMME_OPERATOR",
        passwordHash: "$2b$10$NAc15a4JrQTAvRuAAKatp.SDONRw3FJ/mt8kVtvE94bupvec7q7cG",
      },
      {
        username: "steward",
        fullName: "Data Steward",
        role: "DATA_STEWARD",
        passwordHash: "$2b$10$NAc15a4JrQTAvRuAAKatp.SDONRw3FJ/mt8kVtvE94bupvec7q7cG",
      },
      {
        username: "viewer",
        fullName: "Tracker Viewer",
        role: "TRACKER_VIEWER",
        passwordHash: "$2b$10$NAc15a4JrQTAvRuAAKatp.SDONRw3FJ/mt8kVtvE94bupvec7q7cG",
      },
    ],
  },
  webhook: {
    sourceSystem: "PROGRAMME_PORTAL",
    secret: "nirmaan-webhook-secret",
    programmePortalBaseUrl: `http://localhost:${port}`,
    trackerWebhookUrl: `http://localhost:${port}/api/tracker/webhooks/programme-events`,
    eventTypes: {
      beneficiaryCreated: "BENEFICIARY_CREATED",
      beneficiaryUpdated: "BENEFICIARY_UPDATED",
      programmeEnrollmentCreated: "PROGRAMME_ENROLLMENT_CREATED",
      programmeEnrollmentUpdated: "PROGRAMME_ENROLLMENT_UPDATED",
      programmeStatusUpdated: "PROGRAMME_STATUS_UPDATED",
    },
  },
  programs: {
    codes: {
      schoolAdoption: "SCHOOL_ADOPTION",
      skillDevelopment: "SKILL_DEVELOPMENT",
      impactHiring: "IMPACT_HIRING",
    },
    slugs: {
      SCHOOL_ADOPTION: "school-adoption",
      SKILL_DEVELOPMENT: "skill-development",
      IMPACT_HIRING: "impact-hiring",
    },
    milestones: {
      SCHOOL_ADOPTION: [
        "Onboarded",
        "Attendance updated",
        "Academic assessment completed",
        "Grade completed",
        "School programme completed",
      ],
      SKILL_DEVELOPMENT: [
        "Training started",
        "Module completed",
        "Assessment passed",
        "Training completed",
        "Certificate issued",
      ],
      IMPACT_HIRING: [
        "Profile created",
        "Resume completed",
        "Interview scheduled",
        "Interview completed",
        "Offer received",
        "Employment confirmed",
      ],
    },
  },
  enrollment: {
    statuses: [
      "REGISTERED",
      "ELIGIBLE",
      "ONBOARDED",
      "ENROLLED",
      "IN_PROGRESS",
      "COMPLETED",
      "ON_HOLD",
      "DROPPED_OUT",
      "NOT_ELIGIBLE",
    ],
    activeStatuses: [
      "REGISTERED",
      "ELIGIBLE",
      "ONBOARDED",
      "ENROLLED",
      "IN_PROGRESS",
      "ON_HOLD",
    ],
    transitions: {
      REGISTERED: ["ELIGIBLE"],
      ELIGIBLE: ["ONBOARDED", "NOT_ELIGIBLE"],
      ONBOARDED: ["ENROLLED"],
      ENROLLED: ["IN_PROGRESS", "ON_HOLD", "DROPPED_OUT"],
      IN_PROGRESS: ["COMPLETED", "ON_HOLD"],
      ON_HOLD: ["IN_PROGRESS"],
      COMPLETED: [],
      DROPPED_OUT: [],
      NOT_ELIGIBLE: [],
    },
    defaultStatus: "ENROLLED",
    normalFlow: [
      "REGISTERED",
      "ELIGIBLE",
      "ONBOARDED",
      "ENROLLED",
      "IN_PROGRESS",
      "COMPLETED",
    ],
  },
  tracker: {
    integration: {
      statuses: [
        "RECEIVED",
        "PROCESSING",
        "PROCESSED",
        "FAILED",
        "DUPLICATE",
        "RETRY_PENDING",
      ],
      maxRetryAttempts: 3,
    },
    progressThresholds: {
      staleUpdateDays: 30,
      overdueDays: 120,
      expectedProgressPerDay: 1.5,
    },
    alerts: {
      statuses: ["OPEN", "ACKNOWLEDGED", "RESOLVED"],
      severities: ["LOW", "MEDIUM", "HIGH"],
      types: [
        "NO_PROGRESS_UPDATE",
        "PROGRAMME_OVERDUE",
        "POSSIBLE_DUPLICATE",
        "NEXT_PROGRAMME_ELIGIBLE",
        "MISSING_DATA",
        "WEBHOOK_FAILED",
        "INTEGRATION_OUT_OF_SYNC",
      ],
      duplicateWindowDays: 14,
    },
    recommendations: {
      statuses: ["PENDING_REVIEW", "APPROVED", "REJECTED", "ENROLLED"],
      minAgeForSkillDevelopment: 15,
      maxAgeForSkillDevelopment: 35,
      skillDevelopmentMilestonesForHiring: ["Assessment passed", "Certificate issued"],
    },
  },
  lifecycle: {
    eventTypes: {
      programmeEnrolled: "PROGRAMME_ENROLLED",
      programmeStatusUpdated: "PROGRAMME_STATUS_UPDATED",
    },
  },
};

module.exports = properties;
