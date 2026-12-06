const AuditLog = require("../models/AuditLog");

const logAudit = async ({
  action,
  source,
  entityType,
  entityId,
  previousValue,
  newValue,
  metadata,
}) => {
  if (!action) {
    return null;
  }

  return AuditLog.create({
    action: String(action).toUpperCase(),
    source: String(source || "SYSTEM").toUpperCase(),
    entityType: String(entityType || "").toUpperCase(),
    entityId: String(entityId || "").toUpperCase(),
    previousValue: previousValue ?? null,
    newValue: newValue ?? null,
    metadata: metadata || {},
  });
};

const listAuditLogs = async (filters = {}) => {
  const query = {};

  if (filters.action) {
    query.action = String(filters.action).toUpperCase();
  }

  if (filters.entityType) {
    query.entityType = String(filters.entityType).toUpperCase();
  }

  if (filters.entityId) {
    query.entityId = String(filters.entityId).toUpperCase();
  }

  if (filters.source) {
    query.source = String(filters.source).toUpperCase();
  }

  const rows = await AuditLog.find(query).sort({ createdAt: -1 }).limit(500).lean();

  return rows.map((item) => ({
    id: item._id,
    action: item.action,
    source: item.source,
    entityType: item.entityType,
    entityId: item.entityId,
    previousValue: item.previousValue,
    newValue: item.newValue,
    metadata: item.metadata,
    createdAt: item.createdAt,
  }));
};

module.exports = {
  logAudit,
  listAuditLogs,
};
