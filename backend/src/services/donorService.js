const { Donor, DONOR_TYPES } = require("../models/Donor");
const Beneficiary = require("../models/Beneficiary");
const Counter = require("../models/Counter");
const { logAudit } = require("./auditService");
const properties = require("../config/properties");

const PHONE_REGEX = /^\d{10}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same name in different case or spacing counts as the same donor.
const toNameKey = (name = "") => String(name).trim().replace(/\s+/g, " ").toLowerCase();

const toDonorDto = (donor, beneficiaryCount = 0) => ({
  id: donor._id,
  donorId: donor.donorId,
  name: donor.name,
  type: donor.type,
  phone: donor.phone,
  email: donor.email,
  notes: donor.notes,
  active: donor.active,
  beneficiaryCount,
  createdAt: donor.createdAt,
  updatedAt: donor.updatedAt,
});

const validationError = (errors, statusCode = 400, message = "Validation failed") => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.errors = errors;
  return error;
};

const generateDonorId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { key: "donor" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  return `DNR-${10000 + counter.seq}`;
};

const countBeneficiariesByDonor = async (donorIds = []) => {
  const rows = await Beneficiary.aggregate([
    { $match: { donorId: { $in: donorIds } } },
    { $group: { _id: "$donorId", count: { $sum: 1 } } },
  ]);

  return new Map(rows.map((row) => [row._id, row.count]));
};

const listDonors = async () => {
  const donors = await Donor.find({}).sort({ name: 1 });
  const counts = await countBeneficiariesByDonor(donors.map((item) => item.donorId));
  return donors.map((item) => toDonorDto(item, counts.get(item.donorId) || 0));
};

const createDonor = async (payload = {}) => {
  const name = String(payload.name || "").trim().replace(/\s+/g, " ");
  const type = String(payload.type || "").trim().toUpperCase();
  const phone = String(payload.phone || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  const notes = String(payload.notes || "").trim();
  const errors = [];

  if (!name) errors.push("Donor name is required");
  if (!DONOR_TYPES.includes(type)) errors.push(`Donor type must be one of: ${DONOR_TYPES.join(", ")}`);
  if (phone && !PHONE_REGEX.test(phone)) errors.push("Phone number must be a 10-digit number");
  if (email && !EMAIL_REGEX.test(email)) errors.push("Email format is invalid");
  if (errors.length) throw validationError(errors);

  const nameKey = toNameKey(name);
  const existing = await Donor.findOne({ nameKey }).lean();
  if (existing) {
    const error = validationError([`A donor named "${existing.name}" already exists`], 409, "Duplicate donor");
    error.metadata = { donorId: existing.donorId };
    throw error;
  }

  const donor = await Donor.create({
    donorId: await generateDonorId(),
    name,
    nameKey,
    type,
    phone,
    email,
    notes,
  });

  await logAudit({
    action: "DONOR_CREATED",
    source: properties.webhook.sourceSystem,
    entityType: "DONOR",
    entityId: donor.donorId,
    newValue: toDonorDto(donor),
  });

  return toDonorDto(donor);
};

const getDonorWithBeneficiaries = async (donorId) => {
  const donor = await Donor.findOne({ donorId: String(donorId || "").toUpperCase() });
  if (!donor) return null;

  const beneficiaries = await Beneficiary.find({ donorId: donor.donorId })
    .sort({ createdAt: -1 })
    .lean();

  return {
    ...toDonorDto(donor, beneficiaries.length),
    beneficiaries: beneficiaries.map((item) => ({
      beneficiaryId: item.beneficiaryId,
      fullName: `${item.firstName || ""} ${item.lastName || ""}`.trim(),
      educationLevel: item.educationLevel,
      location: item.location,
      createdAt: item.createdAt,
    })),
  };
};

// Used by the beneficiary service. Returns { donorId, donorName } or throws when the ID is unknown.
const resolveDonorReference = async (donorId) => {
  const normalized = String(donorId || "").trim().toUpperCase();
  if (!normalized) return { donorId: "", donorName: "" };

  const donor = await Donor.findOne({ donorId: normalized }).lean();
  if (!donor) throw validationError(["Selected donor does not exist"]);

  return { donorId: donor.donorId, donorName: donor.name };
};

module.exports = {
  DONOR_TYPES,
  toNameKey,
  listDonors,
  createDonor,
  getDonorWithBeneficiaries,
  resolveDonorReference,
};
