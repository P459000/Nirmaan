const Beneficiary = require("../models/Beneficiary");
const Counter = require("../models/Counter");
const { sendProgrammeWebhookEvent } = require("./webhookDispatcherService");
const { logAudit } = require("./auditService");
const properties = require("../config/properties");
const { resolveDonorReference } = require("./donorService");
const { findPotentialMatches, normalizeIdProof } = require("./duplicateReviewService");

const PHONE_REGEX = /^\d{10}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AADHAAR_REGEX = /^\d{12}$/;

const toBeneficiaryDto = (beneficiary) => ({
  id: beneficiary._id,
  beneficiaryId: beneficiary.beneficiaryId,
  firstName: beneficiary.firstName,
  lastName: beneficiary.lastName,
  dateOfBirth: beneficiary.dateOfBirth,
  phone: beneficiary.phone,
  email: beneficiary.email,
  aadhaarNumber: beneficiary.aadhaarNumber,
  location: beneficiary.location,
  educationLevel: beneficiary.educationLevel,
  fatherName: beneficiary.fatherName || "",
  apaarId: beneficiary.apaarId || "",
  identityVerification: beneficiary.identityVerification || null,
  donorId: beneficiary.donorId || "",
  donorName: beneficiary.donorName || "",
  consentGiven: beneficiary.consentGiven,
  createdAt: beneficiary.createdAt,
  updatedAt: beneficiary.updatedAt,
});

const cleanOptional = (value) => {
  if (value === undefined || value === null) {
    return undefined;
  }

  const trimmed = String(value).trim();
  return trimmed.length ? trimmed : undefined;
};

const normalizeAadhaar = (value) => {
  const cleaned = cleanOptional(value);
  if (!cleaned) {
    return undefined;
  }

  return cleaned.replace(/\s+/g, "");
};

const omitUndefinedDeep = (value) => {
  if (Array.isArray(value)) {
    return value.map(omitUndefinedDeep);
  }

  if (value && typeof value === "object") {
    return Object.entries(value).reduce((acc, [key, nested]) => {
      const cleaned = omitUndefinedDeep(nested);

      if (cleaned !== undefined) {
        acc[key] = cleaned;
      }

      return acc;
    }, {});
  }

  return value;
};

const normalizePayload = (payload) => ({
  firstName: payload.firstName?.trim(),
  lastName: payload.lastName?.trim() || "",
  dateOfBirth: payload.dateOfBirth,
  phone: cleanOptional(payload.phone),
  email: cleanOptional(payload.email)?.toLowerCase(),
  aadhaarNumber: normalizeAadhaar(payload.aadhaarNumber),
  fatherName: payload.fatherName === undefined ? undefined : String(payload.fatherName || "").trim(),
  apaarId: payload.apaarId === undefined ? undefined : String(payload.apaarId || "").replace(/\D/g, ""),
  location: {
    state: payload.location?.state?.trim() || undefined,
    district: payload.location?.district?.trim() || undefined,
    city: payload.location?.city?.trim() || undefined,
  },
  educationLevel: payload.educationLevel?.trim(),
  // The client sends only donorId. The service copies the donor name from the Donor record.
  donorId:
    payload.donorId === undefined ? undefined : String(payload.donorId || "").trim().toUpperCase(),
  consentGiven: payload.consentGiven,
});

const validatePayload = (payload, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || payload.firstName !== undefined) {
    if (!payload.firstName) {
      errors.push("First name is required");
    }
  }

  if (!isUpdate || payload.dateOfBirth !== undefined) {
    if (!payload.dateOfBirth) {
      errors.push("Date of birth is required");
    } else {
      const dob = new Date(payload.dateOfBirth);
      const now = new Date();

      if (Number.isNaN(dob.getTime())) {
        errors.push("Date of birth is invalid");
      } else if (dob > now) {
        errors.push("Date of birth cannot be in the future");
      }
    }
  }

  if (payload.phone) {
    if (!PHONE_REGEX.test(payload.phone)) {
      errors.push("Phone number must be a 10-digit number");
    }
  }

  if (payload.email) {
    if (!EMAIL_REGEX.test(payload.email)) {
      errors.push("Email format is invalid");
    }
  }

  if (payload.aadhaarNumber) {
    if (!AADHAAR_REGEX.test(payload.aadhaarNumber)) {
      errors.push("Aadhaar number must be a 12-digit number");
    }
  }

  if (payload.apaarId) {
    if (!/^\d{12}$/.test(payload.apaarId)) {
      errors.push("APAAR ID must be a 12-digit number");
    }
  }

  if (!isUpdate || payload.location !== undefined) {
    if (!payload.location?.state || !payload.location?.district || !payload.location?.city) {
      errors.push("State, district, and city are required");
    }
  }

  if (!isUpdate || payload.educationLevel !== undefined) {
    if (!payload.educationLevel) {
      errors.push("Education level is required");
    }
  }

  if (!isUpdate || payload.consentGiven !== undefined) {
    if (payload.consentGiven !== true) {
      errors.push("Consent must be given");
    }
  }

  return errors;
};

// Checks for a likely duplicate by match score (name, date of birth,
// father's name, APAAR ID, mobile, email). Aadhaar is not used.
// HIGH or MEDIUM matches block the save, unless staff checked an ID proof.
const BLOCKING_BANDS = ["HIGH", "MEDIUM"];

const ensureNoDuplicateIdentity = async (person, { excludeBeneficiaryId, idProof } = {}) => {
  // APAAR is unique per student. The same APAAR on two records is always an error.
  if (person.apaarId) {
    const apaarQuery = { apaarId: person.apaarId };
    if (excludeBeneficiaryId) apaarQuery.beneficiaryId = { $ne: excludeBeneficiaryId };
    const sameApaar = await Beneficiary.findOne(apaarQuery).lean();
    if (sameApaar) {
      const error = new Error("Duplicate identity details found");
      error.statusCode = 409;
      error.errors = [`APAAR ID already belongs to ${sameApaar.beneficiaryId}`];
      error.metadata = { duplicateBeneficiaryId: sameApaar.beneficiaryId, matches: [] };
      throw error;
    }
  }

  const matches = await findPotentialMatches(person, { excludeBeneficiaryId });
  const blocking = matches.filter((item) => BLOCKING_BANDS.includes(item.band));

  if (!blocking.length || idProof) {
    return { matches, overridden: Boolean(blocking.length && idProof) };
  }

  const duplicateErrors = blocking.map(
    (item) => `Possible duplicate of ${item.beneficiaryId}: ${item.score}% match (${item.band})`,
  );

  const error = new Error("Duplicate identity details found");
  error.statusCode = 409;
  error.errors = duplicateErrors;
  error.metadata = {
    duplicateBeneficiaryId: blocking[0].beneficiaryId,
    matches,
  };

  await logAudit({
    action: "DUPLICATE_DETECTED",
    source: properties.webhook.sourceSystem,
    entityType: "BENEFICIARY",
    entityId: blocking[0].beneficiaryId,
    metadata: {
      duplicateErrors,
    },
  });

  throw error;
};

const generateBeneficiaryId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { key: "beneficiary" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  const serial = 10000 + counter.seq;
  return `BEN-${serial}`;
};

const createBeneficiary = async (payload, actor = "SYSTEM") => {
  const normalized = normalizePayload(payload);
  const errors = validatePayload(normalized);

  if (errors.length) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = errors;
    throw error;
  }

  // Staff send idProof only after they check a document by hand.
  const idProof = normalizeIdProof(payload.idProof);
  const duplicateCheck = await ensureNoDuplicateIdentity(normalized, { idProof });

  const donor = await resolveDonorReference(normalized.donorId);
  const beneficiaryId = await generateBeneficiaryId();

  const beneficiary = await Beneficiary.create({
    ...normalized,
    ...donor,
    beneficiaryId,
    dateOfBirth: new Date(normalized.dateOfBirth),
    identityVerification: idProof
      ? {
          ...idProof,
          checkedBy: actor,
          checkedAt: new Date(),
          reason: duplicateCheck.overridden ? "POSSIBLE_DUPLICATE_OVERRIDE" : "MANUAL_CHECK",
          matchesAtRegistration: duplicateCheck.matches.map((item) => ({
            beneficiaryId: item.beneficiaryId,
            score: item.score,
            band: item.band,
          })),
        }
      : null,
  });

  await sendProgrammeWebhookEvent({
    eventType: properties.webhook.eventTypes.beneficiaryCreated,
    beneficiaryId: beneficiary.beneficiaryId,
  });

  await logAudit({
    action: "BENEFICIARY_CREATED",
    source: properties.webhook.sourceSystem,
    entityType: "BENEFICIARY",
    entityId: beneficiary.beneficiaryId,
    newValue: toBeneficiaryDto(beneficiary),
  });

  return toBeneficiaryDto(beneficiary);
};

const listBeneficiaries = async (filters) => {
  const query = {};

  if (filters.beneficiaryId) {
    query.beneficiaryId = filters.beneficiaryId.toUpperCase();
  }

  if (filters.phone) {
    query.phone = filters.phone;
  }

  if (filters.email) {
    query.email = filters.email.toLowerCase();
  }

  if (filters.aadhaarNumber) {
    query.aadhaarNumber = normalizeAadhaar(filters.aadhaarNumber);
  }

  if (filters.search) {
    const regex = new RegExp(filters.search, "i");
    query.$or = [
      { beneficiaryId: regex },
      { firstName: regex },
      { lastName: regex },
      { donorName: regex },
      { phone: regex },
      { email: regex },
      { aadhaarNumber: regex },
    ];
  }

  const beneficiaries = await Beneficiary.find(query).sort({ createdAt: -1 });
  return beneficiaries.map(toBeneficiaryDto);
};

const getBeneficiaryByBeneficiaryId = async (beneficiaryId) => {
  const beneficiary = await Beneficiary.findOne({
    beneficiaryId: beneficiaryId.toUpperCase(),
  });

  if (!beneficiary) {
    return null;
  }

  return toBeneficiaryDto(beneficiary);
};

const updateBeneficiaryByBeneficiaryId = async (beneficiaryId, payload) => {
  const normalized = normalizePayload(payload);
  const errors = validatePayload(normalized, true);

  if (errors.length) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = errors;
    throw error;
  }

  const existing = await Beneficiary.findOne({
    beneficiaryId: beneficiaryId.toUpperCase(),
  });

  if (!existing) {
    return null;
  }

  // An edit changes a known person, so only the APAAR ID must stay unique.
  if (normalized.apaarId) {
    const sameApaar = await Beneficiary.findOne({
      apaarId: normalized.apaarId,
      beneficiaryId: { $ne: existing.beneficiaryId },
    }).lean();
    if (sameApaar) {
      const error = new Error("Duplicate identity details found");
      error.statusCode = 409;
      error.errors = [`APAAR ID already belongs to ${sameApaar.beneficiaryId}`];
      error.metadata = { duplicateBeneficiaryId: sameApaar.beneficiaryId };
      throw error;
    }
  }

  const updates = omitUndefinedDeep({ ...normalized });

  if (normalized.donorId !== undefined) {
    Object.assign(updates, await resolveDonorReference(normalized.donorId));
  }

  if (normalized.dateOfBirth) {
    updates.dateOfBirth = new Date(normalized.dateOfBirth);
  }

  const updated = await Beneficiary.findOneAndUpdate(
    { beneficiaryId: beneficiaryId.toUpperCase() },
    { $set: updates },
    { new: true },
  );

  await sendProgrammeWebhookEvent({
    eventType: properties.webhook.eventTypes.beneficiaryUpdated,
    beneficiaryId: updated.beneficiaryId,
  });

  await logAudit({
    action: "BENEFICIARY_UPDATED",
    source: properties.webhook.sourceSystem,
    entityType: "BENEFICIARY",
    entityId: updated.beneficiaryId,
    previousValue: toBeneficiaryDto(existing),
    newValue: toBeneficiaryDto(updated),
  });

  return toBeneficiaryDto(updated);
};

module.exports = {
  createBeneficiary,
  listBeneficiaries,
  getBeneficiaryByBeneficiaryId,
  updateBeneficiaryByBeneficiaryId,
};
