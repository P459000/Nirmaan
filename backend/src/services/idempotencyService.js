const crypto = require("crypto");
const IdempotencyRecord = require("../models/IdempotencyRecord");

const toHash = (payload) =>
  crypto.createHash("sha256").update(JSON.stringify(payload || {})).digest("hex");

const getStoredResponse = async ({ idempotencyKey, endpoint, payload }) => {
  if (!idempotencyKey) {
    return null;
  }

  const requestHash = toHash(payload);
  const existing = await IdempotencyRecord.findOne({ idempotencyKey, endpoint }).lean();

  if (!existing) {
    return null;
  }

  if (existing.requestHash !== requestHash) {
    const error = new Error("Idempotency key reuse with different payload");
    error.statusCode = 409;
    error.errors = ["Idempotency-Key already used with a different request body"];
    throw error;
  }

  return {
    status: existing.responseStatus,
    body: existing.responseBody,
  };
};

const storeResponse = async ({ idempotencyKey, endpoint, payload, status, body }) => {
  if (!idempotencyKey) {
    return;
  }

  const requestHash = toHash(payload);

  await IdempotencyRecord.findOneAndUpdate(
    { idempotencyKey, endpoint },
    {
      $set: {
        requestHash,
        responseStatus: status,
        responseBody: body,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
};

module.exports = {
  getStoredResponse,
  storeResponse,
};
