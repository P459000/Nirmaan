import { formatProgramLabel } from "../../config/constants";

export const formatDate = (value) => {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleDateString();
};

export const formatDateTime = (value) => {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleString();
};

export const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) {
    return "-";
  }

  const dob = new Date(dateOfBirth);
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDelta = now.getMonth() - dob.getMonth();

  if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }

  return age;
};

export const formatStatusLabel = (value = "") => {
  if (!value) {
    return "Not Started";
  }

  return String(value)
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

export const maskAadhaar = (aadhaar = "") => {
  const digits = String(aadhaar || "").replace(/\D/g, "");
  if (!digits) {
    return "-";
  }

  const last4 = digits.slice(-4);
  return `XXXX-XXXX-${last4}`;
};

export const maskPhone = (phone = "") => {
  if (!phone || phone.length < 4) {
    return "-";
  }

  return `${"*".repeat(Math.max(phone.length - 4, 0))}${phone.slice(-4)}`;
};

export const maskEmail = (email = "") => {
  if (!email || !email.includes("@")) {
    return "-";
  }

  const [name, domain] = email.split("@");
  const visible = name.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(name.length - 2, 0))}@${domain}`;
};

export const toJourneyStrip = (enrollments = []) => {
  const knownOrder = ["SCHOOL_ADOPTION", "SKILL_DEVELOPMENT", "IMPACT_HIRING"];
  const map = new Map(enrollments.map((item) => [item.programCode, item]));

  return knownOrder.map((programCode) => {
    const entry = map.get(programCode);
    return {
      programCode,
      label: formatProgramLabel(programCode),
      status: entry?.status || "NOT_STARTED",
      progress: entry?.completionPercentage ?? 0,
      milestone: entry?.currentMilestone || "-",
      dateRange: entry?.enrollmentDate
        ? `${formatDate(entry.enrollmentDate)} - ${entry.completionDate ? formatDate(entry.completionDate) : "Present"}`
        : "Not started",
    };
  });
};
