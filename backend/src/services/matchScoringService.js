// Duplicate match scoring.
// Compares an incoming person with an existing beneficiary on six fields.
// A field that is empty on either side is left out of the calculation.
// Aadhaar is NOT used.

const FIELD_WEIGHTS = {
  dateOfBirth: 25,
  phone: 22,
  email: 18,
  name: 15,
  fatherName: 10,
  apaarId: 10,
};

const FIELD_LABELS = {
  name: "Name",
  dateOfBirth: "Date of birth",
  fatherName: "Father's name",
  apaarId: "APAAR ID",
  phone: "Mobile number",
  email: "Email",
};

// Score bands, in percent.
const BANDS = [
  { band: "HIGH", min: 75 },
  { band: "MEDIUM", min: 50 },
  { band: "LOW", min: 30 },
];

// A match below this percent is not reported.
const MIN_REPORTED_SCORE = 30;

// A score needs at least this much weight in the calculation to count.
// Example: name alone (25) is not enough evidence.
const MIN_COMPARED_WEIGHT = 35;

// Common Indian name variants that mean the same name.
const NAME_ALIASES = {
  mohd: "mohammed",
  md: "mohammed",
  mohammad: "mohammed",
  muhammad: "mohammed",
  laxmi: "lakshmi",
  laksmi: "lakshmi",
  kumari: "",
  smt: "",
  shri: "",
  sri: "",
  mr: "",
  mrs: "",
  ms: "",
};

const normalizeName = (value = "") =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => (token in NAME_ALIASES ? NAME_ALIASES[token] : token))
    .filter(Boolean)
    .sort()
    .join(" ");

const normalizePhone = (value = "") => String(value || "").replace(/\D/g, "").slice(-10);
const normalizeEmail = (value = "") => String(value || "").trim().toLowerCase();
const normalizeApaar = (value = "") => String(value || "").replace(/\D/g, "");

const toDateParts = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() };
};

// Jaro-Winkler similarity, 0 to 1. Tolerates small spelling differences.
const jaroWinkler = (a, b) => {
  if (!a || !b) return 0;
  if (a === b) return 1;

  const matchWindow = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const aMatches = new Array(a.length).fill(false);
  const bMatches = new Array(b.length).fill(false);
  let matches = 0;

  for (let i = 0; i < a.length; i += 1) {
    const start = Math.max(0, i - matchWindow);
    const end = Math.min(i + matchWindow + 1, b.length);
    for (let j = start; j < end; j += 1) {
      if (!bMatches[j] && a[i] === b[j]) {
        aMatches[i] = true;
        bMatches[j] = true;
        matches += 1;
        break;
      }
    }
  }

  if (!matches) return 0;

  let transpositions = 0;
  let k = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (aMatches[i]) {
      while (!bMatches[k]) k += 1;
      if (a[i] !== b[k]) transpositions += 1;
      k += 1;
    }
  }

  const jaro =
    (matches / a.length + matches / b.length + (matches - transpositions / 2) / matches) / 3;

  let prefix = 0;
  while (prefix < 4 && a[prefix] && a[prefix] === b[prefix]) prefix += 1;

  return jaro + prefix * 0.1 * (1 - jaro);
};

// Returns the share of the field weight earned (0 to 1) and a short note.
const compareName = (incoming, existing) => {
  const similarity = jaroWinkler(normalizeName(incoming), normalizeName(existing));
  if (similarity >= 0.95) return { ratio: 1, result: "MATCH", note: `${Math.round(similarity * 100)}% similar` };
  if (similarity >= 0.85) {
    return { ratio: 0.6, result: "PARTIAL", note: `${Math.round(similarity * 100)}% similar` };
  }
  return { ratio: 0, result: "MISMATCH", note: `${Math.round(similarity * 100)}% similar` };
};

const compareDate = (incoming, existing) => {
  const a = toDateParts(incoming);
  const b = toDateParts(existing);
  if (a.y === b.y && a.m === b.m && a.d === b.d) return { ratio: 1, result: "MATCH", note: "Same date" };
  if (a.y === b.y && a.m === b.d && a.d === b.m) {
    return { ratio: 0.6, result: "PARTIAL", note: "Day and month swapped" };
  }
  if (a.m === b.m && a.d === b.d && Math.abs(a.y - b.y) === 1) {
    return { ratio: 0.5, result: "PARTIAL", note: "Year differs by 1" };
  }
  if (a.y === b.y && a.m === b.m) return { ratio: 0.3, result: "PARTIAL", note: "Same month and year" };
  return { ratio: 0, result: "MISMATCH", note: "Different date" };
};

const compareExact = (incoming, existing) =>
  incoming === existing
    ? { ratio: 1, result: "MATCH", note: "Same value" }
    : { ratio: 0, result: "MISMATCH", note: "Different value" };

const compareEmail = (incoming, existing) => {
  if (incoming === existing) return { ratio: 1, result: "MATCH", note: "Same email" };
  if (incoming.split("@")[0] === existing.split("@")[0]) {
    return { ratio: 0.5, result: "PARTIAL", note: "Same name before @" };
  }
  return { ratio: 0, result: "MISMATCH", note: "Different email" };
};

const fullNameOf = (person = {}) =>
  person.fullName || [person.firstName, person.lastName].filter(Boolean).join(" ");

const FIELD_RULES = {
  name: { read: (p) => fullNameOf(p), clean: (v) => String(v || "").trim(), compare: compareName },
  dateOfBirth: { read: (p) => (toDateParts(p.dateOfBirth) ? p.dateOfBirth : ""), clean: (v) => v, compare: compareDate },
  fatherName: { read: (p) => p.fatherName, clean: (v) => String(v || "").trim(), compare: compareName },
  apaarId: { read: (p) => p.apaarId, clean: normalizeApaar, compare: compareExact },
  phone: { read: (p) => p.phone, clean: normalizePhone, compare: compareExact },
  email: { read: (p) => p.email, clean: normalizeEmail, compare: compareEmail },
};

const toBand = (score) => (BANDS.find((item) => score >= item.min) || { band: "NONE" }).band;

const scoreMatch = (incoming = {}, existing = {}) => {
  let earned = 0;
  let compared = 0;
  const breakdown = [];

  Object.entries(FIELD_WEIGHTS).forEach(([field, weight]) => {
    const rule = FIELD_RULES[field];
    const a = rule.clean(rule.read(incoming));
    const b = rule.clean(rule.read(existing));

    if (!a || !b) {
      breakdown.push({
        field,
        label: FIELD_LABELS[field],
        weight,
        result: "NOT_COMPARED",
        note: !a && !b ? "Missing on both records" : !a ? "Not given for new record" : "Missing on existing record",
        points: 0,
      });
      return;
    }

    const outcome = rule.compare(a, b);
    compared += weight;
    earned += weight * outcome.ratio;
    breakdown.push({
      field,
      label: FIELD_LABELS[field],
      weight,
      result: outcome.result,
      note: outcome.note,
      points: Math.round(weight * outcome.ratio * 10) / 10,
    });
  });

  let score = compared ? Math.round((earned / compared) * 100) : 0;
  const notes = [];

  if (compared < MIN_COMPARED_WEIGHT) {
    score = Math.min(score, MIN_REPORTED_SCORE - 1);
    notes.push("Too few fields to compare");
  }

  // APAAR is a government ID unique to one student.
  const apaar = breakdown.find((item) => item.field === "apaarId");
  if (apaar.result === "MATCH") {
    score = Math.max(score, 90);
    notes.push("Same APAAR ID");
  } else if (apaar.result === "MISMATCH") {
    score = Math.min(score, 40);
    notes.push("Different APAAR IDs: probably different people");
  }

  return {
    score,
    band: toBand(score),
    comparedWeight: compared,
    breakdown,
    notes,
  };
};

module.exports = {
  FIELD_WEIGHTS,
  FIELD_LABELS,
  BANDS,
  MIN_REPORTED_SCORE,
  normalizeName,
  normalizePhone,
  normalizeApaar,
  jaroWinkler,
  scoreMatch,
  toBand,
};
