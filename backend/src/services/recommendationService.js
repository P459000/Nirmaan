const Recommendation = require("../models/Recommendation");
const UnifiedBeneficiary = require("../models/UnifiedBeneficiary");
const UnifiedEnrollment = require("../models/UnifiedEnrollment");
const properties = require("../config/properties");

const RECOMMENDATION_STATUSES = properties.tracker.recommendations.statuses;

const RECOMMENDATION_CONFIDENCE_LEVELS = ["HIGH", "MEDIUM", "LOW", "NEEDS_REVIEW"];

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) {
    return null;
  }

  const dob = new Date(dateOfBirth);
  const now = new Date();

  if (Number.isNaN(dob.getTime())) {
    return null;
  }

  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDelta = now.getUTCMonth() - dob.getUTCMonth();

  if (monthDelta < 0 || (monthDelta === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }

  return age;
};

const hasEnrollmentInProgram = (enrollments, programCode, statuses = []) => {
  if (!statuses.length) {
    return enrollments.some((item) => item.programCode === programCode);
  }

  return enrollments.some(
    (item) => item.programCode === programCode && statuses.includes(item.status),
  );
};

const deriveConfidenceCategory = (item = {}) => {
  const reason = String(item.reason || "").toLowerCase();
  const rule = String(item.ruleMatched || "").toUpperCase();

  if (rule === "SCHOOL_TO_SKILL") {
    return "HIGH";
  }

  if (rule === "SKILL_TO_HIRING") {
    return "MEDIUM";
  }

  if (reason.includes("certificate") || reason.includes("assessment")) {
    return "HIGH";
  }

  if (reason.includes("completed") || reason.includes("eligible")) {
    return "MEDIUM";
  }

  if (!reason) {
    return "NEEDS_REVIEW";
  }

  return "LOW";
};

const toDateFilter = (filters = {}) => {
  const dateFilter = {};

  if (filters.fromDate) {
    const from = new Date(filters.fromDate);
    if (!Number.isNaN(from.getTime())) {
      from.setUTCHours(0, 0, 0, 0);
      dateFilter.$gte = from;
    }
  }

  if (filters.toDate) {
    const to = new Date(filters.toDate);
    if (!Number.isNaN(to.getTime())) {
      to.setUTCHours(23, 59, 59, 999);
      dateFilter.$lte = to;
    }
  }

  return Object.keys(dateFilter).length ? dateFilter : null;
};

const clampPageSize = (value) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    return 10;
  }

  return Math.min(100, Math.max(5, parsed));
};

const clampPage = (value) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    return 1;
  }

  return Math.max(1, parsed);
};

const toMonthWindow = (now = new Date()) => {
  const currentStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
  const currentEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0));
  const previousStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0));

  return {
    currentStart,
    currentEnd,
    previousStart,
    previousEnd: currentStart,
  };
};

const calculateTrendPercent = (current, previous) => {
  if (!previous) {
    return current > 0 ? 100 : 0;
  }

  return Math.round(((current - previous) / previous) * 100);
};

const upsertRecommendation = async ({
  beneficiaryId,
  recommendedProgram,
  reason,
  ruleMatched,
}) => {
  const existing = await Recommendation.findOne({
    beneficiaryId,
    recommendedProgram,
    status: { $in: ["PENDING_REVIEW", "APPROVED", "ENROLLED"] },
  });

  if (existing) {
    return existing;
  }

  return Recommendation.create({
    beneficiaryId,
    recommendedProgram,
    reason,
    ruleMatched,
    status: "PENDING_REVIEW",
  });
};

const markRecommendationAsEnrolled = async ({
  beneficiaryId,
  recommendedProgram,
  hasProgramEnrollment,
}) => {
  if (!hasProgramEnrollment) {
    return;
  }

  await Recommendation.updateMany(
    {
      beneficiaryId,
      recommendedProgram,
      status: { $in: ["PENDING_REVIEW", "APPROVED"] },
    },
    {
      $set: {
        status: "ENROLLED",
        reviewedAt: new Date(),
        reviewNotes: "Marked ENROLLED automatically after programme enrolment",
      },
    },
  );
};

const evaluateRecommendationsForBeneficiary = async (beneficiaryId) => {
  const normalizedBeneficiaryId = beneficiaryId.toUpperCase();

  const [beneficiary, enrollments] = await Promise.all([
    UnifiedBeneficiary.findOne({ beneficiaryId: normalizedBeneficiaryId }).lean(),
    UnifiedEnrollment.find({ beneficiaryId: normalizedBeneficiaryId }).lean(),
  ]);

  if (!beneficiary) {
    return [];
  }

  const schoolAdoptionEnrollment = enrollments.find(
    (item) =>
      item.programCode === properties.programs.codes.schoolAdoption &&
      item.status === "COMPLETED",
  );

  const skillDevelopmentEnrollment = enrollments.find(
    (item) =>
      item.programCode === properties.programs.codes.skillDevelopment &&
      item.status === "COMPLETED",
  );

  const age = calculateAge(beneficiary.dateOfBirth);
  const created = [];

  const hasSkillProgram = hasEnrollmentInProgram(enrollments, properties.programs.codes.skillDevelopment, [
    "REGISTERED",
    "ELIGIBLE",
    "ONBOARDED",
    "ENROLLED",
    "IN_PROGRESS",
    "COMPLETED",
    "ON_HOLD",
  ]);

  const ageEligibleForSkill =
    age !== null &&
    age >= properties.tracker.recommendations.minAgeForSkillDevelopment &&
    age <= properties.tracker.recommendations.maxAgeForSkillDevelopment;

  if (schoolAdoptionEnrollment && ageEligibleForSkill && !hasSkillProgram) {
    const recommendation = await upsertRecommendation({
      beneficiaryId: normalizedBeneficiaryId,
      recommendedProgram: properties.programs.codes.skillDevelopment,
      reason: "School Adoption completed and age eligibility criteria met",
      ruleMatched: "SCHOOL_TO_SKILL",
    });

    created.push(recommendation);
  }

  const hasImpactHiringProgram = hasEnrollmentInProgram(
    enrollments,
    properties.programs.codes.impactHiring,
    ["REGISTERED", "ELIGIBLE", "ONBOARDED", "ENROLLED", "IN_PROGRESS", "COMPLETED", "ON_HOLD"],
  );

  const skillMilestoneText = (skillDevelopmentEnrollment?.currentMilestone || "").toLowerCase();
  const milestoneEligibleForHiring =
    properties.tracker.recommendations.skillDevelopmentMilestonesForHiring.some((item) =>
      skillMilestoneText.includes(item.toLowerCase()),
    ) || skillDevelopmentEnrollment?.status === "COMPLETED";

  if (skillDevelopmentEnrollment && milestoneEligibleForHiring && !hasImpactHiringProgram) {
    const recommendation = await upsertRecommendation({
      beneficiaryId: normalizedBeneficiaryId,
      recommendedProgram: properties.programs.codes.impactHiring,
      reason:
        "Skill Development completed with assessment/certificate readiness criteria met",
      ruleMatched: "SKILL_TO_HIRING",
    });

    created.push(recommendation);
  }

  await markRecommendationAsEnrolled({
    beneficiaryId: normalizedBeneficiaryId,
    recommendedProgram: properties.programs.codes.skillDevelopment,
    hasProgramEnrollment: hasSkillProgram,
  });

  await markRecommendationAsEnrolled({
    beneficiaryId: normalizedBeneficiaryId,
    recommendedProgram: properties.programs.codes.impactHiring,
    hasProgramEnrollment: hasImpactHiringProgram,
  });

  return created;
};

const listRecommendations = async (filters = {}) => {
  const query = {};
  const search = String(filters.search || "").trim();

  if (filters.beneficiaryId) {
    query.beneficiaryId = String(filters.beneficiaryId).toUpperCase();
  }

  if (filters.status) {
    query.status = String(filters.status).toUpperCase();
  }

  if (filters.recommendedProgram) {
    query.recommendedProgram = String(filters.recommendedProgram).toUpperCase();
  }

  const createdAtFilter = toDateFilter(filters);
  if (createdAtFilter) {
    query.createdAt = createdAtFilter;
  }

  if (search) {
    const regex = new RegExp(search, "i");
    const matchedBeneficiaries = await UnifiedBeneficiary.find(
      {
        $or: [{ beneficiaryId: regex }, { fullName: regex }, { phone: regex }, { email: regex }],
      },
      { beneficiaryId: 1 },
    ).lean();
    const beneficiaryIds = matchedBeneficiaries.map((item) => item.beneficiaryId);

    query.beneficiaryId = query.beneficiaryId
      ? query.beneficiaryId
      : { $in: beneficiaryIds.length ? beneficiaryIds : ["__NO_MATCH__"] };
  }

  const sortBy = String(filters.sortBy || "createdAt");
  const sortOrder = String(filters.sortOrder || "desc").toLowerCase() === "asc" ? 1 : -1;
  const allowedSortBy = new Set(["createdAt", "updatedAt", "status", "beneficiaryId"]);
  const sortField = allowedSortBy.has(sortBy) ? sortBy : "createdAt";

  const rawRows = await Recommendation.find(query).sort({ [sortField]: sortOrder }).lean();
  const beneficiaryIds = [...new Set(rawRows.map((item) => item.beneficiaryId))];

  const [beneficiaries, enrollments] = await Promise.all([
    UnifiedBeneficiary.find({ beneficiaryId: { $in: beneficiaryIds } }).lean(),
    UnifiedEnrollment.find({ beneficiaryId: { $in: beneficiaryIds } })
      .sort({ updatedAt: -1 })
      .lean(),
  ]);

  const beneficiaryMap = new Map(beneficiaries.map((item) => [item.beneficiaryId, item]));
  const latestEnrollmentMap = new Map();
  enrollments.forEach((item) => {
    if (!latestEnrollmentMap.has(item.beneficiaryId)) {
      latestEnrollmentMap.set(item.beneficiaryId, item);
    }
  });

  const enrichedRows = rawRows.map((item) => {
    const beneficiary = beneficiaryMap.get(item.beneficiaryId) || null;
    const latestEnrollment = latestEnrollmentMap.get(item.beneficiaryId) || null;
    const confidenceCategory = deriveConfidenceCategory(item);

    return {
      recommendationId: item._id,
      beneficiaryId: item.beneficiaryId,
      beneficiaryName: beneficiary?.fullName || item.beneficiaryId,
      beneficiaryPhone: beneficiary?.phone || "",
      beneficiaryEmail: beneficiary?.email || "",
      currentProgram: latestEnrollment?.programCode || "",
      recommendedProgram: item.recommendedProgram,
      reason: item.reason,
      ruleMatched: item.ruleMatched,
      confidenceCategory,
      status: item.status,
      reviewedAt: item.reviewedAt,
      reviewNotes: item.reviewNotes,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  });

  const filteredByConfidence = filters.confidenceLevel
    ? enrichedRows.filter(
        (item) => item.confidenceCategory === String(filters.confidenceLevel).toUpperCase(),
      )
    : enrichedRows;

  const page = clampPage(filters.page);
  const pageSize = clampPageSize(filters.pageSize);
  const totalRows = filteredByConfidence.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const boundedPage = Math.min(page, totalPages);
  const start = (boundedPage - 1) * pageSize;
  const rows = filteredByConfidence.slice(start, start + pageSize);

  const pendingCount = filteredByConfidence.filter((item) => item.status === "PENDING_REVIEW").length;
  const approvedCount = filteredByConfidence.filter((item) => item.status === "APPROVED").length;
  const rejectedCount = filteredByConfidence.filter((item) => item.status === "REJECTED").length;
  const totalCount = filteredByConfidence.length;

  const { currentStart, currentEnd, previousStart, previousEnd } = toMonthWindow();
  const currentMonthRows = filteredByConfidence.filter(
    (item) => item.createdAt >= currentStart && item.createdAt < currentEnd,
  );
  const previousMonthRows = filteredByConfidence.filter(
    (item) => item.createdAt >= previousStart && item.createdAt < previousEnd,
  );

  const approvedTrend = calculateTrendPercent(
    currentMonthRows.filter((item) => item.status === "APPROVED").length,
    previousMonthRows.filter((item) => item.status === "APPROVED").length,
  );

  const rejectedTrend = calculateTrendPercent(
    currentMonthRows.filter((item) => item.status === "REJECTED").length,
    previousMonthRows.filter((item) => item.status === "REJECTED").length,
  );

  const pendingTrend = calculateTrendPercent(
    currentMonthRows.filter((item) => item.status === "PENDING_REVIEW").length,
    previousMonthRows.filter((item) => item.status === "PENDING_REVIEW").length,
  );

  return {
    summary: {
      pendingCount,
      approvedCount,
      rejectedCount,
      totalCount,
      approvedTrend,
      rejectedTrend,
      pendingTrend,
    },
    filterOptions: {
      programs: Object.values(properties.programs.codes),
      statuses: RECOMMENDATION_STATUSES,
      confidenceLevels: RECOMMENDATION_CONFIDENCE_LEVELS,
    },
    pagination: {
      page: boundedPage,
      pageSize,
      totalRows,
      totalPages,
    },
    rows,
  };
};

const updateRecommendationStatus = async (recommendationId, payload = {}) => {
  const status = String(payload.status || "").toUpperCase();

  if (!RECOMMENDATION_STATUSES.includes(status)) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = [
      `status must be one of: ${RECOMMENDATION_STATUSES.join(", ")}`,
    ];
    throw error;
  }

  const existing = await Recommendation.findById(recommendationId);

  if (!existing) {
    return null;
  }

  existing.status = status;
  existing.reviewNotes = String(payload.reviewNotes || "").trim();
  existing.reviewedAt = new Date();

  await existing.save();

  return {
    recommendationId: existing._id,
    beneficiaryId: existing.beneficiaryId,
    recommendedProgram: existing.recommendedProgram,
    reason: existing.reason,
    ruleMatched: existing.ruleMatched,
    status: existing.status,
    reviewedAt: existing.reviewedAt,
    reviewNotes: existing.reviewNotes,
    createdAt: existing.createdAt,
    updatedAt: existing.updatedAt,
  };
};

const getRecommendationById = async (recommendationId) => {
  const item = await Recommendation.findById(recommendationId).lean();
  if (!item) {
    return null;
  }

  const [beneficiary, latestEnrollment] = await Promise.all([
    UnifiedBeneficiary.findOne({ beneficiaryId: item.beneficiaryId }).lean(),
    UnifiedEnrollment.findOne({ beneficiaryId: item.beneficiaryId }).sort({ updatedAt: -1 }).lean(),
  ]);

  return {
    recommendationId: item._id,
    beneficiaryId: item.beneficiaryId,
    beneficiaryName: beneficiary?.fullName || item.beneficiaryId,
    beneficiaryPhone: beneficiary?.phone || "",
    beneficiaryEmail: beneficiary?.email || "",
    currentProgram: latestEnrollment?.programCode || "",
    recommendedProgram: item.recommendedProgram,
    reason: item.reason,
    ruleMatched: item.ruleMatched,
    confidenceCategory: deriveConfidenceCategory(item),
    status: item.status,
    reviewedAt: item.reviewedAt,
    reviewNotes: item.reviewNotes,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
};

module.exports = {
  evaluateRecommendationsForBeneficiary,
  listRecommendations,
  getRecommendationById,
  updateRecommendationStatus,
};
