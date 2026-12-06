const Beneficiary = require("../models/Beneficiary");
const Counter = require("../models/Counter");
const { sendProgrammeWebhookEvent } = require("./webhookDispatcherService");
const { logAudit } = require("./auditService");
const properties = require("../config/properties");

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
  location: {
    state: payload.location?.state?.trim() || undefined,
    district: payload.location?.district?.trim() || undefined,
    city: payload.location?.city?.trim() || undefined,
  },
  educationLevel: payload.educationLevel?.trim(),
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

const ensureNoDuplicateIdentity = async ({
  phone,
  email,
  aadhaarNumber,
  excludeBeneficiaryId,
}) => {
  const checks = [];

  if (phone) {
    checks.push({ phone });
  }

  if (email) {
    checks.push({ email });
  }

  if (aadhaarNumber) {
    checks.push({ aadhaarNumber });
  }

  if (!checks.length) {
    return;
  }

  const query = { $or: checks };

  if (excludeBeneficiaryId) {
    query.beneficiaryId = { $ne: excludeBeneficiaryId };
  }

  const existing = await Beneficiary.findOne(query).lean();

  if (!existing) {
    return;
  }

  const duplicateErrors = [];

  if (phone && existing.phone === phone) {
    duplicateErrors.push("Phone number already exists");
  }

  if (email && existing.email === email) {
    duplicateErrors.push("Email already exists");
  }

  if (aadhaarNumber && existing.aadhaarNumber === aadhaarNumber) {
    duplicateErrors.push("Aadhaar number already exists");
  }

  const error = new Error("Duplicate identity details found");
  error.statusCode = 409;
  error.errors = duplicateErrors;
  error.metadata = {
    duplicateBeneficiaryId: existing.beneficiaryId,
  };

  await logAudit({
    action: "DUPLICATE_DETECTED",
    source: properties.webhook.sourceSystem,
    entityType: "BENEFICIARY",
    entityId: existing.beneficiaryId,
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

const createBeneficiary = async (payload) => {
  const normalized = normalizePayload(payload);
  const errors = validatePayload(normalized);

  if (errors.length) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = errors;
    throw error;
  }

  await ensureNoDuplicateIdentity({
    phone: normalized.phone,
    email: normalized.email,
    aadhaarNumber: normalized.aadhaarNumber,
  });

  const beneficiaryId = await generateBeneficiaryId();

  const beneficiary = await Beneficiary.create({
    ...normalized,
    beneficiaryId,
    dateOfBirth: new Date(normalized.dateOfBirth),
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

  await ensureNoDuplicateIdentity({
    phone: normalized.phone,
    email: normalized.email,
    aadhaarNumber: normalized.aadhaarNumber,
    excludeBeneficiaryId: existing.beneficiaryId,
  });

  const updates = omitUndefinedDeep({ ...normalized });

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
