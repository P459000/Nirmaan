const IntegrationConfig = require("../models/IntegrationConfig");

const toDto = (item) => ({
  id: item._id,
  integrationName: item.integrationName,
  programmeCode: item.programmeCode,
  apiCredentialKey: item.apiCredentialKey,
  webhookUrl: item.webhookUrl,
  subscribedEvents: item.subscribedEvents || [],
  status: item.status,
  lastSuccessfulCommunicationAt: item.lastSuccessfulCommunicationAt,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

const listIntegrationConfigs = async (filters = {}) => {
  const query = {};

  if (filters.programmeCode) {
    query.programmeCode = String(filters.programmeCode).toUpperCase();
  }

  if (filters.status) {
    query.status = String(filters.status).toUpperCase();
  }

  const rows = await IntegrationConfig.find(query).sort({ createdAt: -1 });
  return rows.map(toDto);
};

const createIntegrationConfig = async (payload = {}) => {
  const integrationName = String(payload.integrationName || "").trim();
  const programmeCode = String(payload.programmeCode || "").trim().toUpperCase();

  const errors = [];
  if (!integrationName) {
    errors.push("integrationName is required");
  }
  if (!programmeCode) {
    errors.push("programmeCode is required");
  }

  if (errors.length) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.errors = errors;
    throw error;
  }

  const created = await IntegrationConfig.create({
    integrationName,
    programmeCode,
    apiCredentialKey: String(payload.apiCredentialKey || "").trim(),
    webhookUrl: String(payload.webhookUrl || "").trim(),
    webhookSecret: String(payload.webhookSecret || "").trim(),
    subscribedEvents: Array.isArray(payload.subscribedEvents)
      ? payload.subscribedEvents.map((item) => String(item).trim()).filter(Boolean)
      : [],
    status: String(payload.status || "ACTIVE").toUpperCase(),
  });

  return toDto(created);
};

const updateIntegrationConfig = async (configId, payload = {}) => {
  const updates = {};

  if (payload.integrationName !== undefined) {
    updates.integrationName = String(payload.integrationName).trim();
  }
  if (payload.programmeCode !== undefined) {
    updates.programmeCode = String(payload.programmeCode).trim().toUpperCase();
  }
  if (payload.apiCredentialKey !== undefined) {
    updates.apiCredentialKey = String(payload.apiCredentialKey).trim();
  }
  if (payload.webhookUrl !== undefined) {
    updates.webhookUrl = String(payload.webhookUrl).trim();
  }
  if (payload.webhookSecret !== undefined) {
    updates.webhookSecret = String(payload.webhookSecret).trim();
  }
  if (payload.subscribedEvents !== undefined) {
    updates.subscribedEvents = Array.isArray(payload.subscribedEvents)
      ? payload.subscribedEvents.map((item) => String(item).trim()).filter(Boolean)
      : [];
  }
  if (payload.status !== undefined) {
    updates.status = String(payload.status).toUpperCase();
  }

  const updated = await IntegrationConfig.findByIdAndUpdate(configId, { $set: updates }, { new: true });
  return updated ? toDto(updated) : null;
};

const getIntegrationConfigByProgram = async (programmeCode) => {
  if (!programmeCode) {
    return null;
  }

  return IntegrationConfig.findOne({
    programmeCode: String(programmeCode).toUpperCase(),
    status: "ACTIVE",
  });
};

const markIntegrationCommunicationSuccess = async (programmeCode) => {
  if (!programmeCode) {
    return;
  }

  await IntegrationConfig.updateMany(
    { programmeCode: String(programmeCode).toUpperCase() },
    { $set: { lastSuccessfulCommunicationAt: new Date() } },
  );
};

module.exports = {
  listIntegrationConfigs,
  createIntegrationConfig,
  updateIntegrationConfig,
  getIntegrationConfigByProgram,
  markIntegrationCommunicationSuccess,
};
