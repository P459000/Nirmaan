export const PROGRAM_CODES = {
  SCHOOL_ADOPTION: "SCHOOL_ADOPTION",
  SKILL_DEVELOPMENT: "SKILL_DEVELOPMENT",
  IMPACT_HIRING: "IMPACT_HIRING",
};

export const PROGRAM_CODE_LIST = Object.values(PROGRAM_CODES);

export const formatProgramLabel = (code = "") =>
  code
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

export const ENROLLMENT_STATUSES = [
  "REGISTERED",
  "ELIGIBLE",
  "ONBOARDED",
  "ENROLLED",
  "IN_PROGRESS",
  "COMPLETED",
  "ON_HOLD",
  "DROPPED_OUT",
  "NOT_ELIGIBLE",
];

export const PROGRAM_MILESTONES = {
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
};
