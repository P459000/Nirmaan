import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Database,
  FileDown,
  FileSearch,
  Layers,
  RefreshCcw,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  exportTrackerIntegrationLogs,
  getTrackerIntegrationErrorLogs,
  getTrackerIntegrationEvents,
  retryTrackerFailedIntegrationEvents,
  retryTrackerIntegrationEvent,
  testTrackerIntegrationConnections,
} from "../../services/trackerService";

const QUEUE_TABS = [
  { key: "RECENT", label: "Recent" },
  { key: "FAILED", label: "Failed" },
  { key: "RETRY", label: "Retry Queue" },
  { key: "DUPLICATE", label: "Duplicates" },
];

const toIsoDate = (date) => new Date(date).toISOString().slice(0, 10);

const getDefaultDateRange = () => {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return {
    fromDate: toIsoDate(monthStart),
    toDate: toIsoDate(now),
  };
};

const formatLabel = (value = "") =>
  String(value || "")
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1))
    .join(" ");

const formatDateTime = (value) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
};

const getStatusClassName = (status = "") => {
  const normalized = String(status).toUpperCase();
  if (normalized === "PROCESSED") {
    return "processed";
  }
  if (normalized === "FAILED") {
    return "failed";
  }
  if (normalized === "RETRY_PENDING") {
    return "retry";
  }
  if (normalized === "DUPLICATE") {
    return "duplicate";
  }
  return "neutral";
};

function TrackerIntegrationMonitorPage() {
  const location = useLocation();
  const defaultRange = useMemo(() => getDefaultDateRange(), []);
  const [showDateFilters, setShowDateFilters] = useState(false);
  const [filters, setFilters] = useState(() => ({
    ...defaultRange,
    sourceSystem: "",
    eventType: "",
    status: "",
  }));
  const [appliedFilters, setAppliedFilters] = useState(() => ({
    ...defaultRange,
    sourceSystem: "",
    eventType: "",
    status: "",
  }));
  const [queueTab, setQueueTab] = useState("RECENT");
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10 });
  const [data, setData] = useState({
    summary: {
      totalEvents: 0,
      processedSuccessfully: 0,
      failed: 0,
      retrying: 0,
      duplicatesIgnored: 0,
      successRate: 0,
      totalEventsTrend: 0,
      processedTrend: 0,
      failedTrend: 0,
    },
    queues: { recent: 0, failed: 0, retry: 0, duplicate: 0 },
    filterOptions: {
      sourceSystems: [],
      eventTypes: [],
      statuses: [],
      queueOptions: [],
    },
    healthCards: [],
    pagination: { page: 1, pageSize: 10, totalRows: 0, totalPages: 1 },
    rows: [],
  });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadEvents = async ({ activeFilters, activeQueue, activePagination } = {}) => {
    try {
      setLoading(true);
      const payload = await getTrackerIntegrationEvents({
        ...(activeFilters || appliedFilters),
        queue: activeQueue || queueTab,
        page: activePagination?.page || pagination.page,
        pageSize: activePagination?.pageSize || pagination.pageSize,
      });
      setData(payload);
      setRows(payload.rows || []);
      setPagination({
        page: payload.pagination?.page || 1,
        pageSize: payload.pagination?.pageSize || 10,
      });
      setError("");
    } catch (apiError) {
      setError("Unable to load integration events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents({
      activeFilters: appliedFilters,
      activeQueue: queueTab,
      activePagination: pagination,
    });
  }, [appliedFilters, queueTab, pagination.page, pagination.pageSize]);

  const queueCounts = useMemo(
    () => ({
      RECENT: data.queues?.recent || 0,
      FAILED: data.queues?.failed || 0,
      RETRY: data.queues?.retry || 0,
      DUPLICATE: data.queues?.duplicate || 0,
    }),
    [data.queues],
  );

  const tableRangeText = useMemo(() => {
    const totalRows = data.pagination?.totalRows || 0;
    if (!totalRows) {
      return "Showing 0-0 of 0 events";
    }

    const start = (pagination.page - 1) * pagination.pageSize + 1;
    const end = Math.min(start + pagination.pageSize - 1, totalRows);
    return `Showing ${start}-${end} of ${totalRows} events`;
  }, [data.pagination?.totalRows, pagination.page, pagination.pageSize]);

  const updateImmediateFilter = (field, value) => {
    setFilters((current) => ({ ...current, [field]: value }));
    setAppliedFilters((current) => ({ ...current, [field]: value }));
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const onApplyFilters = (event) => {
    event.preventDefault();
    setPagination((current) => ({ ...current, page: 1 }));
    setAppliedFilters(filters);
  };

  const onClearFilters = () => {
    const defaults = {
      ...defaultRange,
      sourceSystem: "",
      eventType: "",
      status: "",
    };
    setFilters(defaults);
    setAppliedFilters(defaults);
    setPagination((current) => ({ ...current, page: 1 }));
    setNotice("Filters reset");
  };

  const onQueueChange = (nextQueue) => {
    setQueueTab(nextQueue);
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const onRetry = async (eventId) => {
    try {
      setRetryingId(eventId);
      await retryTrackerIntegrationEvent(eventId);
      await loadEvents({
        activeFilters: appliedFilters,
        activeQueue: queueTab,
        activePagination: pagination,
      });
      setNotice(`Event ${eventId} queued for retry`);
    } catch (apiError) {
      setError("Unable to retry integration event");
    } finally {
      setRetryingId("");
    }
  };

  const onPageSizeChange = (event) => {
    const value = Number.parseInt(event.target.value, 10);
    setPagination({ page: 1, pageSize: Number.isNaN(value) ? 10 : value });
  };

  const onRetryFailedEvents = async () => {
    try {
      const result = await retryTrackerFailedIntegrationEvents({ limit: 25 });
      await loadEvents({
        activeFilters: appliedFilters,
        activeQueue: queueTab,
        activePagination: pagination,
      });
      setNotice(`Retried ${result.retried} of ${result.attempted} failed events`);
    } catch (apiError) {
      setError("Unable to retry failed events");
    }
  };

  const onViewErrorLogs = async () => {
    try {
      const logs = await getTrackerIntegrationErrorLogs({ limit: 50 });
      setNotice(
        logs.length
          ? `Loaded ${logs.length} error log entries. Latest failed event: ${logs[0].eventId}`
          : "No integration error logs found",
      );
    } catch (apiError) {
      setError("Unable to fetch error logs");
    }
  };

  const onDownloadLogs = async () => {
    try {
      const blob = await exportTrackerIntegrationLogs({
        fromDate: appliedFilters.fromDate,
        toDate: appliedFilters.toDate,
        sourceSystem: appliedFilters.sourceSystem,
        status: appliedFilters.status,
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `tracker-integration-logs-${Date.now()}.csv`;
      anchor.click();
      window.URL.revokeObjectURL(url);
      setNotice("Integration logs downloaded");
    } catch (apiError) {
      setError("Unable to download integration logs");
    }
  };

  const onTestConnection = async () => {
    try {
      const result = await testTrackerIntegrationConnections();
      setNotice(`Connection test: ${result.healthyCount}/${result.totalCount} systems healthy`);
    } catch (apiError) {
      setError("Unable to run connection test");
    }
  };

  const healthCards = data.healthCards?.length
    ? data.healthCards
    : [
        { system: "PROGRAMME_PORTAL", status: "HEALTHY", lastEventAt: null },
        { system: "SCHOOL_SYSTEM", status: "HEALTHY", lastEventAt: null },
        { system: "SKILL_SYSTEM", status: "HEALTHY", lastEventAt: null },
      ];

  const hasNonDefaultFilters =
    Boolean(appliedFilters.sourceSystem) ||
    Boolean(appliedFilters.eventType) ||
    Boolean(appliedFilters.status) ||
    appliedFilters.fromDate !== defaultRange.fromDate ||
    appliedFilters.toDate !== defaultRange.toDate;

  return (
    <section className="tracker-integrations-page">
      <header className="tracker-integrations-header">
        <div>
          <h2>Integration Monitor</h2>
          <p>Operational visibility for webhook sync, event retries, and connected system health</p>
        </div>

        <div className="tracker-integrations-header-actions">
          <button type="button" className="btn tracker-integrations-action-btn" onClick={onTestConnection}>
            <Activity size={15} aria-hidden="true" />
            <span>Test Connections</span>
          </button>
          <button type="button" className="btn tracker-integrations-action-btn" onClick={onViewErrorLogs}>
            <FileSearch size={15} aria-hidden="true" />
            <span>Error Logs</span>
          </button>
          <button type="button" className="btn tracker-integrations-action-btn" onClick={onDownloadLogs}>
            <FileDown size={15} aria-hidden="true" />
            <span>Download CSV</span>
          </button>
          <Link className="btn tracker-integrations-action-btn" to="/tracker/reconciliation">
            <span>Reconciliation</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <button data-edit-only type="button" className="btn btn-primary tracker-integrations-retry-all-btn" onClick={onRetryFailedEvents}>
            <RotateCw size={14} aria-hidden="true" />
            <span>Retry Failed</span>
          </button>
        </div>
      </header>

      <section className="tracker-integrations-health-strip" aria-label="Connected system health">
        <span className="tracker-integrations-health-label">Connected Systems</span>
        <div className="tracker-integrations-health-pills">
          {healthCards.map((item) => {
            const isHealthy = item.status === "HEALTHY";
            return (
              <div
                key={item.system}
                className={`tracker-integrations-health-pill ${isHealthy ? "is-healthy" : "is-unhealthy"}`}
              >
                <span className="tracker-integrations-health-pulse" aria-hidden="true" />
                <strong>{formatLabel(item.system)}</strong>
                <span className="tracker-integrations-health-state">
                  {isHealthy ? "Healthy" : "Unhealthy"}
                </span>
                <small>
                  {item.lastEventAt ? `Last event ${formatDateTime(item.lastEventAt)}` : "No events yet"}
                </small>
              </div>
            );
          })}
        </div>
      </section>

      <section className="tracker-integrations-summary-grid" aria-label="Integration metrics">
        <article className="tracker-integrations-summary-card total">
          <div className="tracker-integrations-summary-head">
            <p>Total Events</p>
            <span className="tracker-integrations-summary-icon total" aria-hidden="true">
              <Database size={15} />
            </span>
          </div>
          <strong>{data.summary?.totalEvents || 0}</strong>
        </article>

        <article className="tracker-integrations-summary-card success">
          <div className="tracker-integrations-summary-head">
            <p>Processed</p>
            <span className="tracker-integrations-summary-icon success" aria-hidden="true">
              <CheckCircle2 size={15} />
            </span>
          </div>
          <div className="tracker-integrations-summary-val">
            <strong>{data.summary?.processedSuccessfully || 0}</strong>
            <span className="tracker-integrations-rate-pill">{data.summary?.successRate || 0}%</span>
          </div>
        </article>

        <article className="tracker-integrations-summary-card failed">
          <div className="tracker-integrations-summary-head">
            <p>Failed</p>
            <span className="tracker-integrations-summary-icon failed" aria-hidden="true">
              <AlertCircle size={15} />
            </span>
          </div>
          <strong>{data.summary?.failed || 0}</strong>
        </article>

        <article className="tracker-integrations-summary-card retry">
          <div className="tracker-integrations-summary-head">
            <p>Retrying</p>
            <span className="tracker-integrations-summary-icon retry" aria-hidden="true">
              <RotateCw size={15} />
            </span>
          </div>
          <strong>{data.summary?.retrying || 0}</strong>
        </article>

        <article className="tracker-integrations-summary-card duplicate">
          <div className="tracker-integrations-summary-head">
            <p>Duplicates Ignored</p>
            <span className="tracker-integrations-summary-icon duplicate" aria-hidden="true">
              <RefreshCcw size={15} />
            </span>
          </div>
          <strong>{data.summary?.duplicatesIgnored || 0}</strong>
        </article>
      </section>

      <form className="tracker-integrations-toolbar-card" onSubmit={onApplyFilters}>
        <div className="tracker-integrations-toolbar-row">
          <div className="tracker-integrations-tabs" role="tablist" aria-label="Integration queues">
            {QUEUE_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={queueTab === tab.key}
                className={`tracker-integrations-tab ${queueTab === tab.key ? "is-active" : ""}`}
                onClick={() => onQueueChange(tab.key)}
              >
                <span>{tab.label}</span>
                <span className="tracker-integrations-tab-count">{queueCounts[tab.key] || 0}</span>
              </button>
            ))}
          </div>

          <div className="tracker-integrations-controls-right">
            <div className="tracker-integrations-control">
              <Layers className="tracker-integrations-control-icon" size={14} aria-hidden="true" />
              <select
                aria-label="Filter by source system"
                value={filters.sourceSystem}
                onChange={(event) => updateImmediateFilter("sourceSystem", event.target.value)}
              >
                <option value="">All systems</option>
                {(data.filterOptions?.sourceSystems || []).map((item) => (
                  <option key={item} value={item}>
                    {formatLabel(item)}
                  </option>
                ))}
              </select>
            </div>

            <div className="tracker-integrations-control">
              <SlidersHorizontal className="tracker-integrations-control-icon" size={14} aria-hidden="true" />
              <select
                aria-label="Filter by event type"
                value={filters.eventType}
                onChange={(event) => updateImmediateFilter("eventType", event.target.value)}
              >
                <option value="">All event types</option>
                {(data.filterOptions?.eventTypes || []).map((item) => (
                  <option key={item} value={item}>
                    {formatLabel(item)}
                  </option>
                ))}
              </select>
            </div>

            <div className="tracker-integrations-control">
              <CheckCircle2 className="tracker-integrations-control-icon" size={14} aria-hidden="true" />
              <select
                aria-label="Filter by processing status"
                value={filters.status}
                onChange={(event) => updateImmediateFilter("status", event.target.value)}
              >
                <option value="">All statuses</option>
                {(data.filterOptions?.statuses || []).map((item) => (
                  <option key={item} value={item}>
                    {formatLabel(item)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className={`tracker-integrations-date-btn ${showDateFilters ? "is-active" : ""}`}
              onClick={() => setShowDateFilters((current) => !current)}
            >
              <Calendar size={14} aria-hidden="true" />
              <span>Date Range</span>
            </button>

            {hasNonDefaultFilters ? (
              <button type="button" className="tracker-integrations-reset-btn" onClick={onClearFilters}>
                <RotateCcw size={13} aria-hidden="true" />
                <span>Reset</span>
              </button>
            ) : null}
          </div>
        </div>

        {showDateFilters ? (
          <div className="tracker-integrations-date-row">
            <label>
              <span>From</span>
              <input
                type="date"
                value={filters.fromDate}
                onChange={(event) => setFilters((current) => ({ ...current, fromDate: event.target.value }))}
              />
            </label>
            <label>
              <span>To</span>
              <input
                type="date"
                value={filters.toDate}
                onChange={(event) => setFilters((current) => ({ ...current, toDate: event.target.value }))}
              />
            </label>
            <button type="submit" className="btn btn-primary tracker-integrations-apply-btn">
              Apply Dates
            </button>
          </div>
        ) : null}
      </form>

      {error ? <p className="error">{error}</p> : null}
      {notice ? (
        <div className="tracker-integrations-notice" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss notice">
            <X size={14} />
          </button>
        </div>
      ) : null}

      <section className="tracker-integrations-table-shell">
        {loading ? <p className="info tracker-integrations-loading">Loading integration events...</p> : null}

        <div className="tracker-integrations-table-wrap">
          <table className="beneficiary-table tracker-integrations-table">
            <thead>
              <tr>
                <th>Event ID</th>
                <th>Event Type</th>
                <th>Source System</th>
                <th>Beneficiary ID</th>
                <th>Status</th>
                <th>Attempts</th>
                <th>Received On</th>
                <th>Processed On</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((item) => (
                  <tr key={`${item.sourceSystem}-${item.eventId}`}>
                    <td>
                      <code className="tracker-integrations-event-id">{item.eventId}</code>
                    </td>
                    <td>{formatLabel(item.eventType) || "-"}</td>
                    <td>
                      <span className="tracker-integrations-system-pill">
                        {formatLabel(item.sourceSystem)}
                      </span>
                    </td>
                    <td>{item.beneficiaryId || "-"}</td>
                    <td>
                      <span className={`tracker-integrations-status-chip ${getStatusClassName(item.processingStatus)}`}>
                        {formatLabel(item.processingStatus)}
                      </span>
                    </td>
                    <td>{item.retryCount}</td>
                    <td>{formatDateTime(item.receivedAt)}</td>
                    <td>{formatDateTime(item.processedAt || item.updatedAt)}</td>
                    <td>
                      <div className="tracker-integrations-table-actions">
                        <Link
                          className="tracker-integrations-inspect-btn"
                          to={`/tracker/integrations/${item.eventId}`}
                          state={{ backgroundLocation: location }}
                        >
                          <span>Inspect</span>
                          <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                        {item.processingStatus === "FAILED" ? (
                          <button data-edit-only
                            type="button"
                            className="tracker-integrations-row-retry-btn"
                            disabled={retryingId === item.eventId}
                            onClick={() => onRetry(item.eventId)}
                          >
                            <RotateCw size={12} aria-hidden="true" />
                            <span>Retry</span>
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9}>No integration events found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="tracker-integrations-pagination">
          <p>{tableRangeText}</p>
          <div className="tracker-integrations-pagination-controls">
            <label>
              <span>Rows</span>
              <select value={pagination.pageSize} onChange={onPageSizeChange}>
                {[10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="tracker-pagination-btn"
              onClick={() => setPagination((current) => ({ ...current, page: Math.max(1, current.page - 1) }))}
              disabled={pagination.page <= 1}
            >
              Prev
            </button>
            <span className="tracker-pagination-current">
              {pagination.page} / {data.pagination?.totalPages || 1}
            </span>
            <button
              type="button"
              className="tracker-pagination-btn"
              onClick={() =>
                setPagination((current) => ({
                  ...current,
                  page: Math.min(data.pagination?.totalPages || 1, current.page + 1),
                }))
              }
              disabled={pagination.page >= (data.pagination?.totalPages || 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </section>
  );
}

export default TrackerIntegrationMonitorPage;
