const UnifiedBeneficiary = require("../models/UnifiedBeneficiary");
const UnifiedEnrollment = require("../models/UnifiedEnrollment");
const UnifiedLifecycleEvent = require("../models/UnifiedLifecycleEvent");
const Alert = require("../models/Alert");
const Recommendation = require("../models/Recommendation");
const { createOrRefreshAlerts } = require("./alertService");
const properties = require("../config/properties");

const TRACKER_PROGRAM_CODES = [
  properties.programs.codes.schoolAdoption,
  properties.programs.codes.skillDevelopment,
  properties.programs.codes.impactHiring,
];

const toProgramLabel = (code) =>
  code
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const daysBetween = (fromDate, toDate = new Date()) => {
  if (!fromDate) {
    return null;
  }

  const from = new Date(fromDate);
  const to = new Date(toDate);
  const millisecondsInDay = 1000 * 60 * 60 * 24;
  return Math.max(0, Math.floor((to - from) / millisecondsInDay));
};

const expectedNextActionByStatus = {
  REGISTERED: "Move beneficiary to ELIGIBLE after screening",
  ELIGIBLE: "Complete onboarding and shift to ONBOARDED",
  ONBOARDED: "Finalize enrolment to ENROLLED",
  ENROLLED: "Start activity and update to IN_PROGRESS",
  IN_PROGRESS: "Record milestone progress and move toward COMPLETED",
  ON_HOLD: "Review blocker and resume to IN_PROGRESS",
  COMPLETED: "Evaluate recommendation for next programme",
  DROPPED_OUT: "Assess re-engagement feasibility",
  NOT_ELIGIBLE: "Reassess eligibility criteria later",
};

const buildAttentionIndicators = ({ enrollment, beneficiary }) => {
  const indicators = [];
  const thresholds = properties.tracker.progressThresholds;
  const daysInCurrentStatus = daysBetween(enrollment.updatedAt);
  const daysSinceEnrollment = daysBetween(enrollment.createdAt);

  if (daysInCurrentStatus > thresholds.staleUpdateDays) {
    indicators.push({
      type: "NO_PROGRESS_UPDATE",
      severity: "MEDIUM",
      message: `No progress update for ${daysInCurrentStatus} days`,
    });
  }

  if (
    enrollment.status === "IN_PROGRESS" &&
    daysInCurrentStatus !== null &&
    enrollment.completionPercentage <
      Math.min(100, Math.floor(daysInCurrentStatus * thresholds.expectedProgressPerDay))
  ) {
    indicators.push({
      type: "PROGRESS_BELOW_EXPECTED",
      severity: "HIGH",
      message: "Progress is below expected trajectory",
    });
  }

  if (enrollment.status === "ON_HOLD") {
    indicators.push({
      type: "PROGRAMME_ON_HOLD",
      severity: "HIGH",
      message: "Programme is currently on hold",
    });
  }

  if (
    ["ENROLLED", "IN_PROGRESS"].includes(enrollment.status) &&
    daysSinceEnrollment > thresholds.overdueDays &&
    enrollment.completionPercentage < 100
  ) {
    indicators.push({
      type: "PROGRAMME_OVERDUE",
      severity: "MEDIUM",
      message: `Programme may be overdue (${daysSinceEnrollment} days since enrolment)`,
    });
  }

  if (!beneficiary?.phone || !beneficiary?.location?.state) {
    indicators.push({
      type: "MISSING_DATA",
      severity: "LOW",
      message: "Missing required beneficiary contact/location data",
    });
  }

  return indicators;
};

const toUnifiedBeneficiaryDto = (item) => ({
  beneficiaryId: item.beneficiaryId,
  fullName: item.fullName,
  dateOfBirth: item.dateOfBirth,
  phone: item.phone,
  email: item.email,
  aadhaarNumber: item.aadhaarNumber,
  location: item.location,
  educationLevel: item.educationLevel,
  fatherName: item.fatherName || "",
  apaarId: item.apaarId || "",
  donorId: item.donorId || "",
  donorName: item.donorName || "",
  sourceSystem: item.sourceSystem,
  lastSyncedAt: item.lastSyncedAt,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

const withCurrentProgramme = (beneficiary, latestEnrollment) => ({
  ...beneficiary,
  currentProgram: latestEnrollment?.programCode || "",
  currentStatus: latestEnrollment?.status || "",
  lastUpdatedAt: latestEnrollment?.updatedAt || beneficiary.updatedAt,
});

const toUnifiedEnrollmentDto = (item) => ({
  enrollmentId: item.enrollmentId,
  beneficiaryId: item.beneficiaryId,
  programCode: item.programCode,
  status: item.status,
  completionPercentage: item.completionPercentage,
  currentMilestone: item.currentMilestone,
  enrollmentDate: item.createdAt,
  completionDate: item.status === "COMPLETED" ? item.updatedAt : null,
  coordinatorName: "-",
  outcome: item.status === "COMPLETED" ? "Completed" : "In progress",
  sourceSystem: item.sourceSystem,
  lastSyncedAt: item.lastSyncedAt,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

const toUnifiedLifecycleEventDto = (item) => ({
  eventId: item.eventId,
  beneficiaryId: item.beneficiaryId,
  enrollmentId: item.enrollmentId,
  programCode: item.programCode,
  eventType: item.eventType,
  status: item.status,
  milestone: item.milestone,
  occurredAt: item.occurredAt,
  sourceSystem: item.sourceSystem,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

const deriveEventTitle = (eventType = "") =>
  eventType
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const toDocumentType = (milestone = "") => {
  const text = milestone.toLowerCase();

  if (text.includes("resume")) {
    return "Resume";
  }

  if (text.includes("assessment")) {
    return "Assessment Evidence";
  }

  if (text.includes("certificate")) {
    return "Certificate";
  }

  if (text.includes("offer") || text.includes("employment")) {
    return "Offer Letter";
  }

  return "Milestone Evidence";
};

const buildJourneyDocuments = ({ beneficiaryId, enrollments = [], events = [] }) => {
  const fromEvents = events
    .filter((event) => event.milestone)
    .map((event, index) => ({
      documentId: `DOC-${beneficiaryId}-${index + 1}`,
      type: toDocumentType(event.milestone),
      label: event.milestone,
      fileName: `${beneficiaryId.toLowerCase()}-${event.milestone
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}.pdf`,
      programCode: event.programCode,
      sourceSystem: event.sourceSystem,
      uploadedAt: event.occurredAt,
      status: "VERIFIED",
      notes: deriveEventTitle(event.eventType),
    }));

  if (fromEvents.length) {
    return fromEvents;
  }

  const firstProgram = enrollments[0]?.programCode || TRACKER_PROGRAM_CODES[1];

  return [
    {
      documentId: `DOC-${beneficiaryId}-RESUME`,
      type: "Resume",
      label: "Profile resume",
      fileName: `${beneficiaryId.toLowerCase()}-resume.pdf`,
      programCode: firstProgram,
      sourceSystem: properties.webhook.sourceSystem,
      uploadedAt: enrollments[0]?.updatedAt || new Date(),
      status: "VERIFIED",
      notes: "Sample resume for tracker preview",
    },
    {
      documentId: `DOC-${beneficiaryId}-EVIDENCE`,
      type: "Assessment Evidence",
      label: "Assessment sheet evidence",
      fileName: `${beneficiaryId.toLowerCase()}-assessment-evidence.pdf`,
      programCode: firstProgram,
      sourceSystem: properties.webhook.sourceSystem,
      uploadedAt: enrollments[0]?.createdAt || new Date(),
      status: "PENDING_REVIEW",
      notes: "Sample evidence document for QA validation",
    },
  ];
};

const buildProgrammeTimeline = ({ currentEnrollment, events = [] }) => {
  if (!currentEnrollment) {
    return [];
  }

  const milestones = properties.programs.milestones[currentEnrollment.programCode] || [];
  const completedMilestones = new Set(
    events
      .filter((event) => event.milestone)
      .map((event) => event.milestone.toLowerCase()),
  );
  const currentMilestone = (currentEnrollment.currentMilestone || "").toLowerCase();

  return milestones.map((milestone, index) => {
    const lower = milestone.toLowerCase();
    const matchedEvent = events.find(
      (event) => (event.milestone || "").toLowerCase() === lower,
    );
    const currentIndex = milestones.findIndex(
      (step) => step.toLowerCase() === currentMilestone,
    );

    let state = "PENDING";
    if (completedMilestones.has(lower)) {
      state = "COMPLETED";
    } else if (currentIndex !== -1 && index === currentIndex) {
      state = "ACTIVE";
    } else if (currentEnrollment.status === "COMPLETED") {
      state = "COMPLETED";
    }

    return {
      milestone,
      state,
      occurredAt: matchedEvent?.occurredAt || null,
      note:
        state === "COMPLETED"
          ? "Milestone captured in tracker"
          : state === "ACTIVE"
            ? "Current active milestone"
            : "Not started",
    };
  });
};

const buildActivityFeed = (events = []) => {
  const ordered = events
    .slice()
    .sort((left, right) => new Date(left.occurredAt) - new Date(right.occurredAt));
  const previousStatusByEnrollment = new Map();

  const withTransitions = ordered.map((event) => {
    const previous = previousStatusByEnrollment.get(event.enrollmentId) || "-";
    const current = event.status || "-";

    if (event.enrollmentId) {
      previousStatusByEnrollment.set(event.enrollmentId, current);
    }

    return {
      eventId: event.eventId,
      action: deriveEventTitle(event.eventType),
      actor: event.sourceSystem,
      programCode: event.programCode,
      milestone: event.milestone,
      occurredAt: event.occurredAt,
      beforeStatus: previous,
      afterStatus: current,
      notes: event.milestone
        ? `Milestone update: ${event.milestone}`
        : "Status synced from source system",
    };
  });

  return withTransitions.sort(
    (left, right) => new Date(right.occurredAt) - new Date(left.occurredAt),
  );
};

const monthLabel = (dateValue) => {
  const date = new Date(dateValue);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

const buildDashboardDateFilter = (filters = {}) => {
  const dateFilter = {};

  if (filters.fromDate) {
    const fromDate = new Date(filters.fromDate);
    if (!Number.isNaN(fromDate.getTime())) {
      dateFilter.$gte = fromDate;
    }
  }

  if (filters.toDate) {
    const toDate = new Date(filters.toDate);
    if (!Number.isNaN(toDate.getTime())) {
      toDate.setUTCHours(23, 59, 59, 999);
      dateFilter.$lte = toDate;
    }
  }

  return Object.keys(dateFilter).length ? dateFilter : null;
};

const ensureDemoTrackerData = async () => {
  const existingEnrollments = await UnifiedEnrollment.estimatedDocumentCount();
  if (existingEnrollments > 0) {
    return;
  }

  const now = new Date();
  const daysAgo = (days) => {
    const date = new Date(now);
    date.setUTCDate(date.getUTCDate() - days);
    return date;
  };

  const beneficiaries = [
    {
      beneficiaryId: "BEN-20010",
      fullName: "Student1 Demo",
      dateOfBirth: new Date("2006-04-18T00:00:00.000Z"),
      phone: "9000000010",
      email: "student1.demo@nirmaan.org",
      aadhaarNumber: "123456780010",
      location: { state: "Karnataka", district: "Bengaluru Urban", city: "Bengaluru" },
      educationLevel: "12th",
      sourceSystem: properties.webhook.sourceSystem,
      lastSyncedAt: now,
      createdAt: daysAgo(95),
      updatedAt: daysAgo(1),
    },
    {
      beneficiaryId: "BEN-20011",
      fullName: "Student2 Demo",
      dateOfBirth: new Date("2005-11-02T00:00:00.000Z"),
      phone: "9000000011",
      email: "student2.demo@nirmaan.org",
      aadhaarNumber: "123456780011",
      location: { state: "Maharashtra", district: "Pune", city: "Pune" },
      educationLevel: "Diploma",
      sourceSystem: properties.webhook.sourceSystem,
      lastSyncedAt: now,
      createdAt: daysAgo(88),
      updatedAt: daysAgo(2),
    },
    {
      beneficiaryId: "BEN-20012",
      fullName: "Student3 Demo",
      dateOfBirth: new Date("2003-08-24T00:00:00.000Z"),
      phone: "9000000012",
      email: "student3.demo@nirmaan.org",
      aadhaarNumber: "123456780012",
      location: { state: "Telangana", district: "Hyderabad", city: "Hyderabad" },
      educationLevel: "Graduate",
      sourceSystem: properties.webhook.sourceSystem,
      lastSyncedAt: now,
      createdAt: daysAgo(72),
      updatedAt: daysAgo(3),
    },
  ];

  const enrollments = [
    {
      enrollmentId: "ENR-20010",
      beneficiaryId: "BEN-20010",
      programCode: properties.programs.codes.schoolAdoption,
      status: "IN_PROGRESS",
      completionPercentage: 58,
      currentMilestone: "Academic assessment completed",
      sourceSystem: properties.webhook.sourceSystem,
      lastSyncedAt: now,
      createdAt: daysAgo(90),
      updatedAt: daysAgo(1),
    },
    {
      enrollmentId: "ENR-20011",
      beneficiaryId: "BEN-20011",
      programCode: properties.programs.codes.skillDevelopment,
      status: "COMPLETED",
      completionPercentage: 100,
      currentMilestone: "Certificate issued",
      sourceSystem: properties.webhook.sourceSystem,
      lastSyncedAt: now,
      createdAt: daysAgo(80),
      updatedAt: daysAgo(6),
    },
    {
      enrollmentId: "ENR-20012",
      beneficiaryId: "BEN-20012",
      programCode: properties.programs.codes.impactHiring,
      status: "IN_PROGRESS",
      completionPercentage: 72,
      currentMilestone: "Interview completed",
      sourceSystem: properties.webhook.sourceSystem,
      lastSyncedAt: now,
      createdAt: daysAgo(65),
      updatedAt: daysAgo(2),
    },
  ];

  const events = [
    {
      eventId: "EVT-DEMO-20010-1",
      beneficiaryId: "BEN-20010",
      enrollmentId: "ENR-20010",
      programCode: properties.programs.codes.schoolAdoption,
      eventType: "PROGRAMME_STATUS_UPDATED",
      status: "IN_PROGRESS",
      milestone: "Academic assessment completed",
      sourceSystem: properties.webhook.sourceSystem,
      occurredAt: daysAgo(1),
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      eventId: "EVT-DEMO-20011-1",
      beneficiaryId: "BEN-20011",
      enrollmentId: "ENR-20011",
      programCode: properties.programs.codes.skillDevelopment,
      eventType: "PROGRAMME_STATUS_UPDATED",
      status: "COMPLETED",
      milestone: "Certificate issued",
      sourceSystem: properties.webhook.sourceSystem,
      occurredAt: daysAgo(6),
      createdAt: daysAgo(6),
      updatedAt: daysAgo(6),
    },
    {
      eventId: "EVT-DEMO-20012-1",
      beneficiaryId: "BEN-20012",
      enrollmentId: "ENR-20012",
      programCode: properties.programs.codes.impactHiring,
      eventType: "PROGRAMME_STATUS_UPDATED",
      status: "IN_PROGRESS",
      milestone: "Interview completed",
      sourceSystem: properties.webhook.sourceSystem,
      occurredAt: daysAgo(2),
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      eventId: "EVT-DEMO-20012-2",
      beneficiaryId: "BEN-20012",
      enrollmentId: "ENR-20012",
      programCode: properties.programs.codes.impactHiring,
      eventType: "PROGRAMME_STATUS_UPDATED",
      status: "IN_PROGRESS",
      milestone: "Offer received",
      sourceSystem: properties.webhook.sourceSystem,
      occurredAt: daysAgo(4),
      createdAt: daysAgo(4),
      updatedAt: daysAgo(4),
    },
  ];

  await Promise.all([
    ...beneficiaries.map((item) =>
      UnifiedBeneficiary.updateOne(
        { beneficiaryId: item.beneficiaryId },
        { $setOnInsert: item },
        { upsert: true },
      ),
    ),
    ...enrollments.map((item) =>
      UnifiedEnrollment.updateOne(
        { enrollmentId: item.enrollmentId },
        { $setOnInsert: item },
        { upsert: true },
      ),
    ),
    ...events.map((item) =>
      UnifiedLifecycleEvent.updateOne(
        { eventId: item.eventId },
        { $setOnInsert: item },
        { upsert: true },
      ),
    ),
    Recommendation.updateOne(
      {
        beneficiaryId: "BEN-20011",
        recommendedProgram: properties.programs.codes.impactHiring,
        status: "PENDING_REVIEW",
      },
      {
        $setOnInsert: {
          beneficiaryId: "BEN-20011",
          recommendedProgram: properties.programs.codes.impactHiring,
          reason: "Completed skill development and is ready for placement opportunities",
          ruleMatched: "SKILL_DEVELOPMENT_COMPLETED",
          status: "PENDING_REVIEW",
          reviewedAt: null,
          reviewNotes: "",
          createdAt: daysAgo(1),
          updatedAt: daysAgo(1),
        },
      },
      { upsert: true },
    ),
  ]);
};

const resolveDashboardWindow = (filters = {}) => {
  const now = new Date();
  const parsedFilter = buildDashboardDateFilter(filters);

  if (parsedFilter) {
    const from = parsedFilter.$gte || new Date(now);
    const to = parsedFilter.$lte || new Date(now);
    return { from, to };
  }

  const to = new Date(now);
  to.setUTCHours(23, 59, 59, 999);
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - 29);
  from.setUTCHours(0, 0, 0, 0);

  return { from, to };
};

const resolvePreviousDashboardWindow = ({ from, to }) => {
  const spanMs = Math.max(24 * 60 * 60 * 1000, to.getTime() - from.getTime() + 1);
  const previousTo = new Date(from.getTime() - 1);
  const previousFrom = new Date(previousTo.getTime() - spanMs + 1);

  return {
    from: previousFrom,
    to: previousTo,
  };
};

const calculateWindowTrendPercent = (currentValue, previousValue) => {
  if (!previousValue) {
    return currentValue > 0 ? 100 : 0;
  }

  return Math.round(((currentValue - previousValue) / previousValue) * 100);
};

const toIsoDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10);
};

const locationMatches = (location = {}, locationFilter = "") => {
  if (!locationFilter) {
    return true;
  }

  const text = [location.city, location.district, location.state]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return text.includes(locationFilter);
};

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) {
    return null;
  }

  const dob = new Date(dateOfBirth);
  const now = new Date();

  if (Number.isNaN(dob.getTime()) || dob > now) {
    return null;
  }

  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const hasBirthdayPassed =
    now.getUTCMonth() > dob.getUTCMonth() ||
    (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() >= dob.getUTCDate());

  if (!hasBirthdayPassed) {
    age -= 1;
  }

  return Math.max(0, age);
};

const formatLocationLabel = (location = {}) =>
  [location.city, location.state].filter(Boolean).join(", ");

const toNumber = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const normalizePagination = (filters = {}) => {
  const page = Math.max(1, toNumber(filters.page, 1));
  const pageSize = Math.min(100, Math.max(5, toNumber(filters.pageSize, 10)));
  return { page, pageSize };
};

const toSortValue = (row, sortBy) => {
  if (sortBy === "name") {
    return row.fullName || "";
  }

  if (sortBy === "age") {
    return row.age ?? -1;
  }

  if (sortBy === "location") {
    return row.locationLabel || "";
  }

  if (sortBy === "currentProgram") {
    return row.currentProgram || "";
  }

  if (sortBy === "currentStatus") {
    return row.currentStatus || "";
  }

  if (sortBy === "lastUpdatedAt") {
    return row.lastUpdatedAt ? new Date(row.lastUpdatedAt).getTime() : 0;
  }

  return row.beneficiaryId;
};

const sortRows = (rows, filters = {}) => {
  const sortBy = filters.sortBy || "lastUpdatedAt";
  const sortOrder = (filters.sortOrder || "desc").toLowerCase() === "asc" ? "asc" : "desc";

  return rows
    .slice()
    .sort((left, right) => {
      const leftValue = toSortValue(left, sortBy);
      const rightValue = toSortValue(right, sortBy);

      if (leftValue === rightValue) {
        return left.beneficiaryId.localeCompare(right.beneficiaryId);
      }

      if (leftValue > rightValue) {
        return sortOrder === "asc" ? 1 : -1;
      }

      return sortOrder === "asc" ? -1 : 1;
    });
};

const getLatestEnrollmentMap = async (beneficiaryIds = []) => {
  if (!beneficiaryIds.length) {
    return new Map();
  }

  const enrollments = await UnifiedEnrollment.find({
    beneficiaryId: { $in: beneficiaryIds },
  })
    .sort({ updatedAt: -1 })
    .lean();

  const map = new Map();
  enrollments.forEach((item) => {
    if (!map.has(item.beneficiaryId)) {
      map.set(item.beneficiaryId, item);
    }
  });

  return map;
};

const applyBeneficiaryFilters = (rows, filters = {}) => {
  const normalizedSearch = filters.search?.trim().toLowerCase() || "";
  const normalizedLocation = filters.location?.trim().toLowerCase() || "";
  const normalizedProgramCode = filters.programCode?.trim().toUpperCase() || "";
  const normalizedStatus = filters.status?.trim().toUpperCase() || "";
  const lastUpdatedDays =
    filters.lastUpdatedDays !== undefined && filters.lastUpdatedDays !== ""
      ? Number(filters.lastUpdatedDays)
      : null;

  return rows
    .filter((row) => {
      if (!normalizedSearch) {
        return true;
      }

      const searchText = [
        row.beneficiaryId,
        row.fullName,
        row.phone,
        row.email,
        row.locationLabel,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchText.includes(normalizedSearch);
    })
    .filter((row) => !normalizedProgramCode || row.currentProgram === normalizedProgramCode)
    .filter((row) => !normalizedStatus || row.currentStatus === normalizedStatus)
    .filter((row) => !normalizedLocation || locationMatches(row.location, normalizedLocation))
    .filter((row) => {
      if (lastUpdatedDays === null || Number.isNaN(lastUpdatedDays)) {
        return true;
      }

      const daysSinceUpdate = daysBetween(row.lastUpdatedAt);
      return daysSinceUpdate !== null && daysSinceUpdate <= lastUpdatedDays;
    })
    .filter((row) => {
      if (filters.needsAttention === undefined || filters.needsAttention === "") {
        return true;
      }

      const needsAttentionFilter = String(filters.needsAttention).toLowerCase();
      return needsAttentionFilter === "true" ? row.needsAttention : !row.needsAttention;
    });
};

const calculateTrendPercent = (current, previous) => {
  if (!previous) {
    return current ? 100 : 0;
  }

  return Math.round(((current - previous) / previous) * 1000) / 10;
};

const buildSummary = (rows) => {
  const now = new Date();
  const currentWindowStart = new Date(now);
  currentWindowStart.setUTCDate(currentWindowStart.getUTCDate() - 30);
  const previousWindowStart = new Date(now);
  previousWindowStart.setUTCDate(previousWindowStart.getUTCDate() - 60);

  const inWindow = (dateValue, start, end) => {
    if (!dateValue) {
      return false;
    }

    const date = new Date(dateValue);
    return date >= start && date < end;
  };

  const totalCurrent = rows.filter((row) => inWindow(row.lastUpdatedAt, currentWindowStart, now)).length;
  const totalPrevious = rows.filter((row) => inWindow(row.lastUpdatedAt, previousWindowStart, currentWindowStart)).length;

  const programs = TRACKER_PROGRAM_CODES.map((programCode) => {
    const scopedRows = rows.filter((row) => row.currentProgram === programCode);
    const current = scopedRows.filter((row) =>
      inWindow(row.lastUpdatedAt, currentWindowStart, now),
    ).length;
    const previous = scopedRows.filter((row) =>
      inWindow(row.lastUpdatedAt, previousWindowStart, currentWindowStart),
    ).length;

    return {
      programCode,
      count: scopedRows.length,
      trendPercent: calculateTrendPercent(current, previous),
    };
  });

  return {
    totalBeneficiaries: rows.length,
    totalTrendPercent: calculateTrendPercent(totalCurrent, totalPrevious),
    programs,
  };
};

const buildFilterOptions = (rows) => {
  const locations = [
    ...new Set(
      rows
        .map((row) => row.locationLabel)
        .filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b));

  return {
    programs: TRACKER_PROGRAM_CODES,
    statuses: properties.enrollment.statuses,
    locations,
  };
};

const toCsvValue = (value) => {
  if (value === null || value === undefined) {
    return "";
  }

  const text = String(value);
  if (text.includes(",") || text.includes("\"") || text.includes("\n")) {
    return `"${text.replace(/\"/g, '""')}"`;
  }

  return text;
};

const listTrackerBeneficiaries = async (filters = {}) => {
  const query = {};

  if (filters.search) {
    const regex = new RegExp(filters.search, "i");
    query.$or = [
      { beneficiaryId: regex },
      { fullName: regex },
      { phone: regex },
      { email: regex },
      { donorName: regex },
    ];
  }

  const beneficiaries = await UnifiedBeneficiary.find(query).sort({ updatedAt: -1 }).lean();
  const beneficiaryIds = beneficiaries.map((item) => item.beneficiaryId);
  const latestEnrollmentMap = await getLatestEnrollmentMap(beneficiaryIds);

  const allRows = beneficiaries.map((item) => {
    const enrollment = latestEnrollmentMap.get(item.beneficiaryId) || null;
    const currentProgram = enrollment?.programCode || "";
    const currentStatus = enrollment?.status || "";
    const lastUpdatedAt = enrollment?.updatedAt || item.updatedAt;
    const attentionIndicators = enrollment
      ? buildAttentionIndicators({ enrollment, beneficiary: item })
      : [];

    return {
      ...toUnifiedBeneficiaryDto(item),
      currentProgram,
      currentStatus,
      lastUpdatedAt,
      age: calculateAge(item.dateOfBirth),
      locationLabel: formatLocationLabel(item.location),
      needsAttention: attentionIndicators.length > 0,
      attentionIndicators,
    };
  });

  const filteredRows = applyBeneficiaryFilters(allRows, filters);
  const sortedRows = sortRows(filteredRows, filters);

  const { page, pageSize } = normalizePagination(filters);
  const totalRows = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const rows = filters.exportAll
    ? sortedRows
    : sortedRows.slice(startIndex, startIndex + pageSize);

  return {
    summary: buildSummary(filteredRows),
    filterOptions: buildFilterOptions(allRows),
    pagination: {
      page: safePage,
      pageSize,
      totalRows,
      totalPages,
    },
    rows,
  };
};

const exportTrackerBeneficiariesCsv = async (filters = {}) => {
  const result = await listTrackerBeneficiaries({ ...filters, exportAll: true });
  const headers = [
    "Beneficiary ID",
    "Name",
    "Age",
    "Phone",
    "Email",
    "Location",
    "Current Programme",
    "Current Status",
    "Needs Attention",
    "Last Updated",
  ];

  const lines = result.rows.map((row) => [
    row.beneficiaryId,
    row.fullName,
    row.age,
    row.phone,
    row.email,
    row.locationLabel,
    row.currentProgram,
    row.currentStatus,
    row.needsAttention ? "Yes" : "No",
    row.lastUpdatedAt ? new Date(row.lastUpdatedAt).toISOString() : "",
  ]);

  return [headers, ...lines].map((line) => line.map(toCsvValue).join(",")).join("\n");
};

const getTrackerBeneficiaryById = async (beneficiaryId) => {
  const normalizedId = beneficiaryId.toUpperCase();
  const item = await UnifiedBeneficiary.findOne({ beneficiaryId: normalizedId });

  if (!item) {
    return null;
  }

  const [latestEnrollment, openAlertsCount, recommendation] = await Promise.all([
    UnifiedEnrollment.findOne({
      beneficiaryId: normalizedId,
    }).sort({ updatedAt: -1 }),
    Alert.countDocuments({
      beneficiaryId: normalizedId,
      status: { $in: ["OPEN", "ACKNOWLEDGED"] },
    }),
    Recommendation.findOne({
      beneficiaryId: normalizedId,
      status: { $in: ["PENDING_REVIEW", "APPROVED"] },
    }).sort({ updatedAt: -1 }),
  ]);

  const baseProfile = withCurrentProgramme(toUnifiedBeneficiaryDto(item), latestEnrollment);

  return {
    ...baseProfile,
    openAlertsCount,
    currentCompletionPercentage: latestEnrollment?.completionPercentage || 0,
    consentGiven: Boolean(item.phone && item.email),
    currentRecommendation: recommendation
      ? toProgramLabel(recommendation.recommendedProgram)
      : "No active recommendation",
  };
};

const getTrackerJourneyByBeneficiaryId = async (beneficiaryId) => {
  const normalizedId = beneficiaryId.toUpperCase();

  const [beneficiary, enrollments, events, alerts, recommendation] = await Promise.all([
    UnifiedBeneficiary.findOne({ beneficiaryId: normalizedId }),
    UnifiedEnrollment.find({ beneficiaryId: normalizedId }).sort({ updatedAt: -1 }),
    UnifiedLifecycleEvent.find({ beneficiaryId: normalizedId }).sort({ occurredAt: 1 }),
    Alert.find({
      beneficiaryId: normalizedId,
      status: { $in: ["OPEN", "ACKNOWLEDGED"] },
    })
      .sort({ updatedAt: -1 })
      .lean(),
    Recommendation.findOne({
      beneficiaryId: normalizedId,
      status: { $in: ["PENDING_REVIEW", "APPROVED"] },
    })
      .sort({ updatedAt: -1 })
      .lean(),
  ]);

  const enrollmentsDto = enrollments.map(toUnifiedEnrollmentDto);
  const eventsDto = events.map(toUnifiedLifecycleEventDto);
  const currentEnrollment = enrollmentsDto[0] || null;
  const daysInProgram = currentEnrollment ? daysBetween(currentEnrollment.enrollmentDate) : 0;
  const daysInCurrentStatus = currentEnrollment ? daysBetween(currentEnrollment.updatedAt) : 0;
  const recommendationLabel = recommendation
    ? toProgramLabel(recommendation.recommendedProgram)
    : "No active recommendation";

  const programSummaryCards = TRACKER_PROGRAM_CODES.map((programCode) => {
    const existing = enrollmentsDto.find((item) => item.programCode === programCode);

    return {
      programCode,
      label: toProgramLabel(programCode),
      status: existing?.status || "NOT_STARTED",
      completionPercentage: existing?.completionPercentage || 0,
      currentMilestone: existing?.currentMilestone || "",
      sourceSystem: existing?.sourceSystem || properties.webhook.sourceSystem,
      lastUpdatedAt: existing?.updatedAt || null,
    };
  });

  const activityFeed = buildActivityFeed(eventsDto);
  const documents = buildJourneyDocuments({
    beneficiaryId: normalizedId,
    enrollments: enrollmentsDto,
    events: eventsDto,
  });

  const nextAction = {
    title: expectedNextActionByStatus[currentEnrollment?.status] || "Review profile",
    message: currentEnrollment
      ? `Update ${currentEnrollment.programCode} milestone and sync status`
      : "Create first programme enrollment for this beneficiary",
  };

  const quickStats = {
    daysInProgram,
    daysInCurrentStatus,
    completionPercentage: currentEnrollment?.completionPercentage || 0,
    openAlerts: alerts.length,
  };

  const programmeTimeline = buildProgrammeTimeline({
    currentEnrollment,
    events: eventsDto,
  });

  return {
    beneficiary: beneficiary
      ? withCurrentProgramme(
          toUnifiedBeneficiaryDto(beneficiary),
          enrollments[0] || null,
        )
      : null,
    enrollments: enrollmentsDto,
    programSummaryCards,
    events: eventsDto,
    activityFeed,
    documents,
    quickStats,
    nextAction,
    recommendation: recommendationLabel,
    openAlerts: alerts.map((item) => ({
      alertId: item.alertId,
      type: item.type,
      severity: item.severity,
      message: item.message,
      status: item.status,
      updatedAt: item.updatedAt,
      programCode: item.programCode,
    })),
    programmeTimeline,
  };
};

const getTrackerDashboard = async (filters = {}) => {
  await ensureDemoTrackerData();

  try {
    await createOrRefreshAlerts();
  } catch (error) {
    // Keep dashboard operational even if alert refresh fails.
  }

  const requestedDateFilter = buildDashboardDateFilter(filters);
  const hasDateFilter = Boolean(requestedDateFilter);
  const dateWindow = hasDateFilter ? resolveDashboardWindow(filters) : null;
  const previousDateWindow = dateWindow
    ? resolvePreviousDashboardWindow(dateWindow)
    : null;

  const enrollmentQuery = {};

  if (filters.programCode) {
    enrollmentQuery.programCode = filters.programCode.toUpperCase();
  }

  if (filters.status) {
    enrollmentQuery.status = filters.status.toUpperCase();
  }

  if (requestedDateFilter) {
    enrollmentQuery.createdAt = requestedDateFilter;
  }

  const previousEnrollmentQuery = previousDateWindow
    ? {
        ...enrollmentQuery,
        createdAt: {
          $gte: previousDateWindow.from,
          $lte: previousDateWindow.to,
        },
      }
    : null;

  const locationFilter = filters.location?.trim().toLowerCase() || "";

  const [
    enrollments,
    previousEnrollments,
    beneficiaries,
    recentLifecycleEvents,
    recommendations,
  ] =
    await Promise.all([
      UnifiedEnrollment.find(enrollmentQuery).sort({ updatedAt: -1 }).lean(),
      previousEnrollmentQuery
        ? UnifiedEnrollment.find(previousEnrollmentQuery).sort({ updatedAt: -1 }).lean()
        : Promise.resolve([]),
      UnifiedBeneficiary.find({}).lean(),
      UnifiedLifecycleEvent.find(
        requestedDateFilter ? { occurredAt: requestedDateFilter } : {},
      )
        .sort({ occurredAt: -1 })
        .limit(12)
        .lean(),
      Recommendation.find({
        status: { $in: ["PENDING_REVIEW", "APPROVED"] },
      }).lean(),
    ]);

  const beneficiaryMap = new Map(
    beneficiaries.map((item) => [item.beneficiaryId, item]),
  );

  const filteredEnrollments = enrollments.filter((item) => {
    const beneficiary = beneficiaryMap.get(item.beneficiaryId);
    return locationMatches(beneficiary?.location, locationFilter);
  });

  const filteredPreviousEnrollments = previousEnrollments.filter((item) => {
    const beneficiary = beneficiaryMap.get(item.beneficiaryId);
    return locationMatches(beneficiary?.location, locationFilter);
  });

  const filteredBeneficiaryIds = [
    ...new Set(filteredEnrollments.map((item) => item.beneficiaryId)),
  ];

  const filteredPreviousBeneficiaryIds = [
    ...new Set(filteredPreviousEnrollments.map((item) => item.beneficiaryId)),
  ];

  const filteredBeneficiaries = beneficiaries.filter((item) =>
    filteredBeneficiaryIds.includes(item.beneficiaryId),
  );

  const activeBeneficiaryIds = new Set(
    filteredEnrollments
      .filter((item) => properties.enrollment.activeStatuses.includes(item.status))
      .map((item) => item.beneficiaryId),
  );

  const previousActiveBeneficiaryIds = new Set(
    filteredPreviousEnrollments
      .filter((item) => properties.enrollment.activeStatuses.includes(item.status))
      .map((item) => item.beneficiaryId),
  );

  const inProgressBeneficiaryIds = new Set(
    filteredEnrollments
      .filter((item) => item.status === "IN_PROGRESS")
      .map((item) => item.beneficiaryId),
  );

  const previousInProgressBeneficiaryIds = new Set(
    filteredPreviousEnrollments
      .filter((item) => item.status === "IN_PROGRESS")
      .map((item) => item.beneficiaryId),
  );

  const completedPrograms = filteredEnrollments.filter(
    (item) => item.status === "COMPLETED",
  );

  const previousCompletedPrograms = filteredPreviousEnrollments.filter(
    (item) => item.status === "COMPLETED",
  );

  const beneficiariesByProgram = Object.values(
    filteredEnrollments.reduce((accumulator, item) => {
      const key = item.programCode;
      if (!accumulator[key]) {
        accumulator[key] = { programCode: key, count: 0 };
      }
      accumulator[key].count += 1;
      return accumulator;
    }, {}),
  ).sort((a, b) => a.programCode.localeCompare(b.programCode));

  const beneficiariesByStatus = Object.values(
    filteredEnrollments.reduce((accumulator, item) => {
      const key = item.status;
      if (!accumulator[key]) {
        accumulator[key] = { status: key, count: 0 };
      }
      accumulator[key].count += 1;
      return accumulator;
    }, {}),
  ).sort((a, b) => a.status.localeCompare(b.status));

  const totalByStatus = beneficiariesByStatus.reduce(
    (sum, item) => sum + item.count,
    0,
  );

  const statusDistribution = beneficiariesByStatus.map((item) => ({
    ...item,
    percentage: totalByStatus ? Math.round((item.count / totalByStatus) * 100) : 0,
  }));

  const monthlyEnrollmentMap = filteredEnrollments.reduce((accumulator, item) => {
    const key = monthLabel(item.createdAt);
    if (!accumulator[key]) {
      accumulator[key] = { month: key, count: 0 };
    }
    accumulator[key].count += 1;
    return accumulator;
  }, {});

  const monthlyEnrollments = Object.values(monthlyEnrollmentMap).sort((a, b) =>
    a.month.localeCompare(b.month),
  );

  const completionByProgramMap = filteredEnrollments.reduce((accumulator, item) => {
    const key = item.programCode;
    if (!accumulator[key]) {
      accumulator[key] = { programCode: key, total: 0, completed: 0 };
    }
    accumulator[key].total += 1;
    if (item.status === "COMPLETED") {
      accumulator[key].completed += 1;
    }
    return accumulator;
  }, {});

  const programmeCompletionRates = Object.values(completionByProgramMap)
    .map((item) => ({
      programCode: item.programCode,
      completionRate: item.total ? Math.round((item.completed / item.total) * 100) : 0,
    }))
    .sort((a, b) => a.programCode.localeCompare(b.programCode));

  const enrollmentsByBeneficiary = filteredEnrollments.reduce((accumulator, item) => {
    if (!accumulator[item.beneficiaryId]) {
      accumulator[item.beneficiaryId] = [];
    }
    accumulator[item.beneficiaryId].push(item);
    return accumulator;
  }, {});

  const movementMap = {};
  Object.values(enrollmentsByBeneficiary).forEach((items) => {
    const ordered = items
      .slice()
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    for (let index = 1; index < ordered.length; index += 1) {
      const from = ordered[index - 1].programCode;
      const to = ordered[index].programCode;
      const key = `${from}->${to}`;
      movementMap[key] = (movementMap[key] || 0) + 1;
    }
  });

  const movementBetweenPrograms = Object.entries(movementMap)
    .map(([transition, count]) => {
      const [fromProgram, toProgram] = transition.split("->");
      return {
        transition,
        fromProgram,
        toProgram,
        count,
      };
    })
    .sort((a, b) => b.count - a.count);

  const withIndicators = filteredEnrollments.map((item) =>
    buildAttentionIndicators({
      enrollment: item,
      beneficiary: beneficiaryMap.get(item.beneficiaryId),
    }),
  );

  const beneficiariesRequiringAttention = new Set(
    filteredEnrollments
      .filter((_, index) => withIndicators[index].length > 0)
      .map((item) => item.beneficiaryId),
  ).size;

  const previousWithIndicators = filteredPreviousEnrollments.map((item) =>
    buildAttentionIndicators({
      enrollment: item,
      beneficiary: beneficiaryMap.get(item.beneficiaryId),
    }),
  );

  const previousBeneficiariesRequiringAttention = new Set(
    filteredPreviousEnrollments
      .filter((_, index) => previousWithIndicators[index].length > 0)
      .map((item) => item.beneficiaryId),
  ).size;

  const eligibleForNextProgram = recommendations.filter((item) =>
    filteredBeneficiaryIds.includes(item.beneficiaryId),
  ).length;

  const previousEligibleForNextProgram = recommendations.filter((item) =>
    filteredPreviousBeneficiaryIds.includes(item.beneficiaryId),
  ).length;

  const employmentConfirmed = new Set(
    filteredEnrollments
      .filter(
        (item) =>
          item.programCode === properties.programs.codes.impactHiring &&
          (item.currentMilestone || "").toLowerCase().includes("employment confirmed"),
      )
      .map((item) => item.beneficiaryId),
  ).size;

  const previousEmploymentConfirmed = new Set(
    filteredPreviousEnrollments
      .filter(
        (item) =>
          item.programCode === properties.programs.codes.impactHiring &&
          (item.currentMilestone || "").toLowerCase().includes("employment confirmed"),
      )
      .map((item) => item.beneficiaryId),
  ).size;

  const completionRate = filteredEnrollments.length
    ? Math.round((completedPrograms.length / filteredEnrollments.length) * 100)
    : 0;

  const previousCompletionRate = filteredPreviousEnrollments.length
    ? Math.round(
        (previousCompletedPrograms.length / filteredPreviousEnrollments.length) * 100,
      )
    : 0;

  const recentUpdates = recentLifecycleEvents
    .filter((item) =>
      !locationFilter ||
      locationMatches(beneficiaryMap.get(item.beneficiaryId)?.location, locationFilter),
    )
    .map((item) => ({
      eventId: item.eventId,
      beneficiaryId: item.beneficiaryId,
      beneficiaryName: beneficiaryMap.get(item.beneficiaryId)?.fullName || "",
      programCode: item.programCode,
      eventType: item.eventType,
      status: item.status,
      milestone: item.milestone,
      sourceSystem: item.sourceSystem,
      processingStatus: "PROCESSED",
      occurredAt: item.occurredAt,
    }));

  const locations = [
    ...new Set(
      beneficiaries
        .map((item) => {
          const chunks = [item.location?.city, item.location?.district, item.location?.state]
            .filter(Boolean)
            .map((value) => value.trim());
          return chunks.join(", ");
        })
        .filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b));

  const summaryTrends = hasDateFilter
    ? {
        totalBeneficiaries: calculateWindowTrendPercent(
          filteredBeneficiaries.length,
          new Set(filteredPreviousBeneficiaryIds).size,
        ),
        activeBeneficiaries: calculateWindowTrendPercent(
          activeBeneficiaryIds.size,
          previousActiveBeneficiaryIds.size,
        ),
        inProgressBeneficiaries: calculateWindowTrendPercent(
          inProgressBeneficiaryIds.size,
          previousInProgressBeneficiaryIds.size,
        ),
        completedPrograms: calculateWindowTrendPercent(
          completedPrograms.length,
          previousCompletedPrograms.length,
        ),
        completionRate: calculateWindowTrendPercent(completionRate, previousCompletionRate),
        eligibleForNextProgram: calculateWindowTrendPercent(
          eligibleForNextProgram,
          previousEligibleForNextProgram,
        ),
        employmentConfirmed: calculateWindowTrendPercent(
          employmentConfirmed,
          previousEmploymentConfirmed,
        ),
        beneficiariesRequiringAttention: calculateWindowTrendPercent(
          beneficiariesRequiringAttention,
          previousBeneficiariesRequiringAttention,
        ),
      }
    : {
        totalBeneficiaries: 0,
        activeBeneficiaries: 0,
        inProgressBeneficiaries: 0,
        completedPrograms: 0,
        completionRate: 0,
        eligibleForNextProgram: 0,
        employmentConfirmed: 0,
        beneficiariesRequiringAttention: 0,
      };

  return {
    dateRange: {
      fromDate: dateWindow ? toIsoDate(dateWindow.from) : "",
      toDate: dateWindow ? toIsoDate(dateWindow.to) : "",
    },
    summaryTrends,
    filterOptions: {
      programs: TRACKER_PROGRAM_CODES,
      statuses: properties.enrollment.statuses,
      locations,
    },
    totalBeneficiaries: filteredBeneficiaries.length,
    activeBeneficiaries: activeBeneficiaryIds.size,
    inProgressBeneficiaries: inProgressBeneficiaryIds.size,
    completedPrograms: completedPrograms.length,
    completionRate,
    eligibleForNextProgram,
    employmentConfirmed,
    beneficiariesRequiringAttention,
    beneficiariesByProgram,
    beneficiariesByStatus: statusDistribution,
    monthlyEnrollments,
    programmeCompletionRates,
    movementBetweenPrograms,
    recentUpdates,
  };
};

const exportTrackerDashboardCsv = async (filters = {}) => {
  const dashboard = await getTrackerDashboard(filters);

  const summaryRows = [
    ["Metric", "Value", "Trend %"],
    ["Total Beneficiaries", dashboard.totalBeneficiaries, dashboard.summaryTrends.totalBeneficiaries],
    ["Active Beneficiaries", dashboard.activeBeneficiaries, dashboard.summaryTrends.activeBeneficiaries],
    ["In Progress", dashboard.inProgressBeneficiaries, dashboard.summaryTrends.inProgressBeneficiaries],
    ["Completed Programmes", dashboard.completedPrograms, dashboard.summaryTrends.completedPrograms],
    ["Completion Rate", dashboard.completionRate, dashboard.summaryTrends.completionRate],
    [
      "Eligible For Next Programme",
      dashboard.eligibleForNextProgram,
      dashboard.summaryTrends.eligibleForNextProgram,
    ],
    [
      "Needs Attention",
      dashboard.beneficiariesRequiringAttention,
      dashboard.summaryTrends.beneficiariesRequiringAttention,
    ],
  ];

  const activityRows = [
    ["Recent Activity"],
    ["Beneficiary", "Programme", "Update", "Status", "Source", "Time"],
    ...dashboard.recentUpdates.map((item) => [
      item.beneficiaryName || item.beneficiaryId,
      item.programCode,
      item.eventType,
      item.status,
      item.sourceSystem,
      item.occurredAt ? new Date(item.occurredAt).toISOString() : "",
    ]),
  ];

  return [...summaryRows, [""], ...activityRows]
    .map((line) => line.map(toCsvValue).join(","))
    .join("\n");
};

const getTrackerProgress = async (filters = {}) => {
  const enrollmentQuery = {};

  if (filters.programCode) {
    enrollmentQuery.programCode = filters.programCode.toUpperCase();
  }

  if (filters.status) {
    enrollmentQuery.status = filters.status.toUpperCase();
  }

  if (filters.completionMin || filters.completionMax) {
    enrollmentQuery.completionPercentage = {};

    if (filters.completionMin) {
      enrollmentQuery.completionPercentage.$gte = Number(filters.completionMin);
    }

    if (filters.completionMax) {
      enrollmentQuery.completionPercentage.$lte = Number(filters.completionMax);
    }
  }

  const enrollments = await UnifiedEnrollment.find(enrollmentQuery)
    .sort({ updatedAt: -1 })
    .lean();

  const beneficiaryIds = [...new Set(enrollments.map((item) => item.beneficiaryId))];
  const beneficiaries = await UnifiedBeneficiary.find({
    beneficiaryId: { $in: beneficiaryIds },
  }).lean();
  const beneficiaryMap = new Map(
    beneficiaries.map((item) => [item.beneficiaryId, item]),
  );

  const locationFilter = filters.location?.trim().toLowerCase();
  const maxDaysSinceUpdate = filters.lastUpdatedDays
    ? Number(filters.lastUpdatedDays)
    : null;

  const statusPriority = {
    IN_PROGRESS: 1,
    ENROLLED: 2,
    ON_HOLD: 3,
    ELIGIBLE: 4,
    ONBOARDED: 5,
    REGISTERED: 6,
    COMPLETED: 7,
    DROPPED_OUT: 8,
    NOT_ELIGIBLE: 9,
  };

  const buildMilestones = (programCode, currentMilestone, status) => {
    const steps = properties.programs.milestones[programCode] || [];
    const activeIndex = steps.findIndex(
      (step) => step.toLowerCase() === (currentMilestone || "").toLowerCase(),
    );

    return steps.slice(0, 3).map((step, index) => {
      if (status === "COMPLETED") {
        return { label: step, state: "done" };
      }

      if (activeIndex === -1) {
        return { label: step, state: index === 0 ? "active" : "pending" };
      }

      if (index < activeIndex) {
        return { label: step, state: "done" };
      }

      if (index === activeIndex) {
        return { label: step, state: "active" };
      }

      return { label: step, state: "pending" };
    });
  };

  const expectedDueDate = (updatedAt) => {
    if (!updatedAt) {
      return null;
    }

    const due = new Date(updatedAt);
    due.setUTCDate(due.getUTCDate() + 14);
    return due;
  };

  const rows = enrollments
    .map((enrollment) => {
      const beneficiary = beneficiaryMap.get(enrollment.beneficiaryId) || null;
      const daysInCurrentStatus = daysBetween(enrollment.updatedAt);
      const attentionIndicators = buildAttentionIndicators({ enrollment, beneficiary });
      const dueDate = expectedDueDate(enrollment.updatedAt);

      return {
        enrollmentId: enrollment.enrollmentId,
        beneficiaryId: enrollment.beneficiaryId,
        beneficiaryName: beneficiary?.fullName || "",
        beneficiaryAge: calculateAge(beneficiary?.dateOfBirth),
        location: beneficiary?.location || {},
        locationLabel: formatLocationLabel(beneficiary?.location || {}),
        programCode: enrollment.programCode,
        programLabel: toProgramLabel(enrollment.programCode),
        status: enrollment.status,
        currentMilestone: enrollment.currentMilestone,
        completionPercentage: enrollment.completionPercentage,
        lifecycleSteps: properties.enrollment.normalFlow,
        daysInCurrentStatus,
        expectedNextAction:
          expectedNextActionByStatus[enrollment.status] ||
          "Review latest lifecycle event and update status",
        dueDate,
        coordinatorName: "-",
        lastUpdatedAt: enrollment.updatedAt,
        enrollmentDate: enrollment.createdAt,
        milestones: buildMilestones(
          enrollment.programCode,
          enrollment.currentMilestone,
          enrollment.status,
        ),
        attentionIndicators,
      };
    })
    .filter((item) => {
      if (!locationFilter) {
        return true;
      }

      const locationText = [item.location.city, item.location.district, item.location.state]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return locationText.includes(locationFilter);
    })
    .filter((item) => {
      if (maxDaysSinceUpdate === null || Number.isNaN(maxDaysSinceUpdate)) {
        return true;
      }

      return item.daysInCurrentStatus !== null && item.daysInCurrentStatus <= maxDaysSinceUpdate;
    });

  const sortBy = (filters.sortBy || "updatedAt").toLowerCase();
  const sortOrder = (filters.sortOrder || "desc").toLowerCase() === "asc" ? 1 : -1;

  rows.sort((left, right) => {
    let leftValue;
    let rightValue;

    if (sortBy === "completion") {
      leftValue = left.completionPercentage;
      rightValue = right.completionPercentage;
    } else if (sortBy === "name") {
      leftValue = left.beneficiaryName || left.beneficiaryId;
      rightValue = right.beneficiaryName || right.beneficiaryId;
    } else if (sortBy === "status") {
      leftValue = statusPriority[left.status] || 999;
      rightValue = statusPriority[right.status] || 999;
    } else {
      leftValue = new Date(left.lastUpdatedAt || 0).getTime();
      rightValue = new Date(right.lastUpdatedAt || 0).getTime();
    }

    if (leftValue === rightValue) {
      return left.beneficiaryId.localeCompare(right.beneficiaryId);
    }

    return leftValue > rightValue ? sortOrder : -sortOrder;
  });

  const locations = [
    ...new Set(
      rows
        .map((item) => item.locationLabel)
        .filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b));

  const needsAttentionCount = rows.filter(
    (item) => item.attentionIndicators.length > 0,
  ).length;

  const completedCount = rows.filter((item) => item.status === "COMPLETED").length;
  const inProgressCount = rows.filter((item) => item.status === "IN_PROGRESS").length;
  const completionRate = rows.length
    ? Math.round(
        rows.reduce((sum, item) => sum + (item.completionPercentage || 0), 0) / rows.length,
      )
    : 0;

  return {
    totalRows: rows.length,
    completedCount,
    inProgressCount,
    completionRate,
    needsAttentionCount,
    filterOptions: {
      programs: TRACKER_PROGRAM_CODES,
      statuses: properties.enrollment.statuses,
      locations,
    },
    rows,
  };
};

const exportTrackerProgressCsv = async (filters = {}) => {
  const progress = await getTrackerProgress(filters);
  const headers = [
    "Beneficiary ID",
    "Beneficiary Name",
    "Programme",
    "Status",
    "Completion %",
    "Current Milestone",
    "Location",
    "Last Updated",
    "Needs Attention",
  ];

  const lines = progress.rows.map((row) => [
    row.beneficiaryId,
    row.beneficiaryName,
    row.programCode,
    row.status,
    row.completionPercentage,
    row.currentMilestone,
    row.locationLabel,
    row.lastUpdatedAt ? new Date(row.lastUpdatedAt).toISOString() : "",
    row.attentionIndicators.length ? "Yes" : "No",
  ]);

  return [headers, ...lines].map((line) => line.map(toCsvValue).join(",")).join("\n");
};

module.exports = {
  listTrackerBeneficiaries,
  exportTrackerBeneficiariesCsv,
  getTrackerBeneficiaryById,
  getTrackerJourneyByBeneficiaryId,
  getTrackerDashboard,
  exportTrackerDashboardCsv,
  getTrackerProgress,
  exportTrackerProgressCsv,
};
