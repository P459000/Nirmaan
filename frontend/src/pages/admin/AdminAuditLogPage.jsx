import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Database,
  RefreshCcw,
  RotateCcw,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { getTrackerAuditLogs } from "../../services/trackerService";
import { formatStatusLabel } from "../tracker/trackerUtils";

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const stringifyValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const getDiffEntries = (prevObj = {}, nextObj = {}) => {
  const prev = prevObj && typeof prevObj === "object" ? prevObj : {};
  const next = nextObj && typeof nextObj === "object" ? nextObj : {};
  const keys = [...new Set([...Object.keys(prev), ...Object.keys(next)])];
  return keys
    .map((key) => ({
      key,
      before: stringifyValue(prev[key]),
      after: stringifyValue(next[key]),
    }))
    .slice(0, 3);
};

const getActionTone = (action = "") => {
  const upper = String(action).toUpperCase();
  if (upper.includes("CREATE") || upper.includes("REGISTER") || upper.includes("APPROVE")) return "tone-green";
  if (upper.includes("MERGE") || upper.includes("UPDATE") || upper.includes("RESOLVE")) return "tone-blue";
  if (upper.includes("REJECT") || upper.includes("DELETE") || upper.includes("FAIL")) return "tone-coral";
  return "tone-neutral";
};

function AdminAuditLogPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("");

  const loadLogs = async () => {
    try {
      setLoading(true);
      const data = await getTrackerAuditLogs();
      setRows(Array.isArray(data) ? data : []);
      setError("");
    } catch (apiError) {
      setError("Unable to load audit logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const actionOptions = useMemo(
    () => [...new Set(rows.map((item) => item.action).filter(Boolean))],
    [rows],
  );

  const entityOptions = useMemo(
    () => [...new Set(rows.map((item) => item.entityType).filter(Boolean))],
    [rows],
  );

  const uniqueSourcesCount = useMemo(
    () => new Set(rows.map((item) => item.source).filter(Boolean)).size,
    [rows],
  );

  const uniqueEntitiesCount = useMemo(
    () => new Set(rows.map((item) => `${item.entityType}:${item.entityId}`).filter(Boolean)).size,
    [rows],
  );

  const visibleRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return rows.filter((item) => {
      if (actionFilter && item.action !== actionFilter) return false;
      if (entityFilter && item.entityType !== entityFilter) return false;
      if (!query) return true;
      const haystack = [
        item.source,
        item.action,
        item.entityType,
        item.entityId,
        item.metadata?.correlationId,
        JSON.stringify(item.previousValue || {}),
        JSON.stringify(item.newValue || {}),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [rows, actionFilter, entityFilter, searchQuery]);

  const hasFilters = Boolean(actionFilter || entityFilter || searchQuery.trim());

  return (
    <section className="admin-page admin-audit-page">
      <header className="page-header admin-page-header">
        <div>
          <h2>Audit Log</h2>
          <p>Tamper-evident compliance trail of state changes, approvals, and system actions</p>
        </div>

        <div className="admin-header-actions">
          <span className="admin-security-badge">
            <ShieldCheck size={13} aria-hidden="true" />
            <span>Immutable Trail</span>
          </span>
          <button type="button" className="btn admin-btn-outline admin-header-cta" onClick={loadLogs} disabled={loading}>
            <RefreshCcw size={14} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      <section className="admin-summary-grid" aria-label="Audit summary">
        <article className="admin-summary-card">
          <div className="admin-summary-head">
            <p>Total Audit Entries</p>
            <span className="admin-summary-icon tone-blue" aria-hidden="true">
              <Activity size={15} />
            </span>
          </div>
          <strong>{rows.length}</strong>
        </article>

        <article className="admin-summary-card tone-emerald">
          <div className="admin-summary-head">
            <p>Actors & Sources</p>
            <span className="admin-summary-icon tone-green" aria-hidden="true">
              <UserRound size={15} />
            </span>
          </div>
          <strong>{uniqueSourcesCount}</strong>
        </article>

        <article className="admin-summary-card">
          <div className="admin-summary-head">
            <p>Entities Modified</p>
            <span className="admin-summary-icon tone-purple" aria-hidden="true">
              <Database size={15} />
            </span>
          </div>
          <strong>{uniqueEntitiesCount}</strong>
        </article>
      </section>

      <div className="admin-toolbar-card">
        <div className="admin-toolbar-right admin-toolbar-full">
          <div className="admin-search-input admin-search-wide">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search actor, entity ID, correlation ID, value..."
              aria-label="Search audit logs"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          <select
            className="admin-filter-select"
            aria-label="Filter by action"
            value={actionFilter}
            onChange={(event) => setActionFilter(event.target.value)}
          >
            <option value="">All actions</option>
            {actionOptions.map((action) => (
              <option key={action} value={action}>
                {formatStatusLabel(action)}
              </option>
            ))}
          </select>

          <select
            className="admin-filter-select"
            aria-label="Filter by entity type"
            value={entityFilter}
            onChange={(event) => setEntityFilter(event.target.value)}
          >
            <option value="">All entity types</option>
            {entityOptions.map((entityType) => (
              <option key={entityType} value={entityType}>
                {formatStatusLabel(entityType)}
              </option>
            ))}
          </select>

          {hasFilters ? (
            <button
              type="button"
              className="admin-reset-btn"
              onClick={() => {
                setActionFilter("");
                setEntityFilter("");
                setSearchQuery("");
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {loading ? <p className="info">Loading audit logs...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <div className="table-wrap admin-table-card">
        <table className="beneficiary-table admin-table admin-audit-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>User / Source</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Before / After Summary</th>
              <th>Correlation ID</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length ? (
              visibleRows.map((item) => {
                const hasDiff = Boolean(item.previousValue || item.newValue);
                const diffEntries = hasDiff
                  ? getDiffEntries(item.previousValue, item.newValue)
                  : [];

                return (
                  <tr key={item.id}>
                    <td>{formatDateTime(item.createdAt)}</td>
                    <td>
                      <span className="admin-source-pill">{item.source || "-"}</span>
                    </td>
                    <td>
                      <span className={`admin-action-pill ${getActionTone(item.action)}`}>
                        {formatStatusLabel(item.action)}
                      </span>
                    </td>
                    <td>
                      <div className="admin-entity-cell">
                        <span className="admin-entity-type">{formatStatusLabel(item.entityType)}</span>
                        <code>{item.entityId || "-"}</code>
                      </div>
                    </td>
                    <td>
                      {diffEntries.length ? (
                        <div
                          className="admin-diff-list"
                          title={`${JSON.stringify(item.previousValue || {})} -> ${JSON.stringify(item.newValue || {})}`}
                        >
                          {diffEntries.map((diff) => (
                            <span key={diff.key} className="admin-diff-pill">
                              <strong>{diff.key}:</strong>
                              <span className="admin-diff-before">{diff.before}</span>
                              <ArrowRight size={11} aria-hidden="true" />
                              <span className="admin-diff-after">{diff.after}</span>
                            </span>
                          ))}
                        </div>
                      ) : hasDiff ? (
                        <span className="admin-diff-fallback">
                          {`${JSON.stringify(item.previousValue || {})} -> ${JSON.stringify(item.newValue || {})}`}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td>
                      {item.metadata?.correlationId ? (
                        <code className="admin-corr-id">{item.metadata.correlationId}</code>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6}>No audit logs found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default AdminAuditLogPage;
