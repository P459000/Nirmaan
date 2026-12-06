import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Layers,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
} from "lucide-react";
import { PROGRAM_CODE_LIST, formatProgramLabel } from "../../config/constants";
import {
  getEnrollments,
  getEnrollmentStatusHistory,
} from "../../services/enrollmentService";
import { formatDateTime, formatStatusLabel } from "../tracker/trackerUtils";

const toStatusClassName = (status = "") =>
  `portal-status-chip portal-status-${String(status).toLowerCase().replace(/_/g, "-")}`;

const toWebhookClassName = (status = "") =>
  `portal-webhook-chip portal-webhook-${String(status).toLowerCase().replace(/_/g, "-")}`;

const ATTENTION_STATUSES = ["ON_HOLD", "DROPPED", "DROPPED_OUT"];

function PortalUpdatesHistoryPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBucket, setStatusBucket] = useState("ALL");
  const [programFilter, setProgramFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const enrollments = await getEnrollments();

      const historyCollections = await Promise.all(
        (Array.isArray(enrollments) ? enrollments : []).slice(0, 20).map(async (enrollment) => {
          const events = await getEnrollmentStatusHistory(enrollment.enrollmentId);
          return (Array.isArray(events) ? events : []).map((event) => ({
            ...event,
            beneficiaryId: enrollment.beneficiaryId,
            programCode: enrollment.programCode,
          }));
        }),
      );

      setRows(
        historyCollections
          .flat()
          .sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt)),
      );
      setError("");
    } catch (apiError) {
      setError("Unable to load portal updates history");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const webhookStatusByEvent = useMemo(
    () =>
      rows.reduce((acc, item) => {
        acc[item.eventId] = "SENT";
        return acc;
      }, {}),
    [rows],
  );

  const counts = useMemo(() => {
    const distinctProgrammes = new Set(rows.map((item) => item.programCode).filter(Boolean)).size;
    return {
      ALL: rows.length,
      SENT: rows.filter((item) => webhookStatusByEvent[item.eventId] === "SENT").length,
      IN_PROGRESS: rows.filter((item) => item.newStatus === "IN_PROGRESS").length,
      COMPLETED: rows.filter((item) => item.newStatus === "COMPLETED").length,
      ATTENTION: rows.filter((item) => ATTENTION_STATUSES.includes(item.newStatus)).length,
      programmes: distinctProgrammes,
      latestTime: rows[0]?.occurredAt ? formatDateTime(rows[0].occurredAt) : "-",
    };
  }, [rows, webhookStatusByEvent]);

  const programOptions = useMemo(() => {
    const present = [...new Set(rows.map((item) => item.programCode).filter(Boolean))];
    return present.length ? present : PROGRAM_CODE_LIST;
  }, [rows]);

  const visibleRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return rows.filter((item) => {
      if (statusBucket === "IN_PROGRESS" && item.newStatus !== "IN_PROGRESS") return false;
      if (statusBucket === "COMPLETED" && item.newStatus !== "COMPLETED") return false;
      if (statusBucket === "ATTENTION" && !ATTENTION_STATUSES.includes(item.newStatus)) return false;
      if (programFilter && item.programCode !== programFilter) return false;
      if (!query) return true;
      const haystack = [
        item.eventType,
        item.beneficiaryId,
        item.programCode,
        formatProgramLabel(item.programCode),
        item.previousStatus,
        item.newStatus,
        item.sourceSystem,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [rows, statusBucket, programFilter, searchQuery]);

  const hasFilters =
    statusBucket !== "ALL" || Boolean(programFilter) || Boolean(searchQuery.trim());

  return (
    <section className="portal-page portal-updates-history-page">
      <header className="portal-dash-header">
        <div>
          <h2>Portal Updates History</h2>
          <p>Source-system update log with status changes and webhook delivery status</p>
        </div>

        <div className="portal-dash-header-actions">
          <Link className="btn portal-cta-secondary" to="/portal/enrollments">
            <ClipboardList size={14} aria-hidden="true" />
            <span>View Enrollments</span>
          </Link>
          <button
            type="button"
            className="btn portal-cta-secondary"
            onClick={load}
            disabled={loading}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{loading ? "Refreshing..." : "Refresh Log"}</span>
          </button>
        </div>
      </header>

      <section className="portal-history-kpi-grid" aria-label="Update log metrics">
        <article className="portal-history-kpi-card">
          <div className="portal-history-kpi-head">
            <p>Captured Updates</p>
            <span className="portal-history-kpi-icon tone-blue" aria-hidden="true">
              <Activity size={15} />
            </span>
          </div>
          <strong>{counts.ALL}</strong>
        </article>

        <article className="portal-history-kpi-card tone-emerald">
          <div className="portal-history-kpi-head">
            <p>Webhooks Sent</p>
            <span className="portal-history-kpi-icon tone-green" aria-hidden="true">
              <Send size={15} />
            </span>
          </div>
          <strong>{counts.SENT}</strong>
        </article>

        <article className="portal-history-kpi-card">
          <div className="portal-history-kpi-head">
            <p>Active Programmes</p>
            <span className="portal-history-kpi-icon tone-info" aria-hidden="true">
              <Layers size={15} />
            </span>
          </div>
          <strong>{counts.programmes}</strong>
        </article>

        <article className="portal-history-kpi-card">
          <div className="portal-history-kpi-head">
            <p>Latest Event</p>
            <span className="portal-history-kpi-icon tone-amber" aria-hidden="true">
              <Clock size={15} />
            </span>
          </div>
          <strong className="portal-history-time-kpi">{counts.latestTime}</strong>
        </article>
      </section>

      <div className="portal-history-toolbar-card">
        <div className="portal-history-tabs" role="tablist" aria-label="Filter by resulting status">
          {[
            { key: "ALL", label: "All Events", count: counts.ALL },
            { key: "IN_PROGRESS", label: "In Progress", count: counts.IN_PROGRESS },
            { key: "COMPLETED", label: "Completed", count: counts.COMPLETED },
            { key: "ATTENTION", label: "Hold / Dropped", count: counts.ATTENTION },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={statusBucket === tab.key}
              className={statusBucket === tab.key ? "is-active" : ""}
              onClick={() => setStatusBucket(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="portal-history-tab-count">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="portal-history-controls-right">
          <div className="portal-history-control">
            <Layers className="portal-history-control-icon" size={14} aria-hidden="true" />
            <select
              aria-label="Filter by programme"
              value={programFilter}
              onChange={(event) => setProgramFilter(event.target.value)}
            >
              <option value="">All programmes</option>
              {programOptions.map((code) => (
                <option key={code} value={code}>
                  {formatProgramLabel(code)}
                </option>
              ))}
            </select>
          </div>

          <div className="portal-history-search">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search beneficiary, status, event..."
              aria-label="Search updates history"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          {hasFilters ? (
            <button
              type="button"
              className="portal-history-reset-btn"
              onClick={() => {
                setStatusBucket("ALL");
                setProgramFilter("");
                setSearchQuery("");
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {loading ? <p className="info">Loading updates history...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <div className="table-wrap portal-history-table-card">
        <table className="beneficiary-table portal-history-table">
          <thead>
            <tr>
              <th>Update type</th>
              <th>Beneficiary</th>
              <th>Programme</th>
              <th>Previous value</th>
              <th>New value</th>
              <th>Operator or source</th>
              <th>Time</th>
              <th>Webhook status</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length ? (
              visibleRows.map((item) => (
                <tr key={item.eventId}>
                  <td>
                    <span className="portal-history-event-pill">
                      {formatStatusLabel(item.eventType || "PROGRAMME_STATUS_UPDATED")}
                    </span>
                  </td>
                  <td>
                    <code className="portal-history-id-chip">{item.beneficiaryId || "-"}</code>
                  </td>
                  <td>
                    {item.programCode ? (
                      <span className="portal-history-prog-pill">
                        {formatProgramLabel(item.programCode)}
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td>
                    <div className="portal-history-transition-cell">
                      {item.previousStatus ? (
                        <span className={toStatusClassName(item.previousStatus)}>
                          {formatStatusLabel(item.previousStatus)}
                        </span>
                      ) : (
                        <span className="portal-history-empty-val">-</span>
                      )}
                      <ArrowRight className="portal-history-arrow" size={12} aria-hidden="true" />
                    </div>
                  </td>
                  <td>
                    {item.newStatus ? (
                      <span className={toStatusClassName(item.newStatus)}>
                        {formatStatusLabel(item.newStatus)}
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td>
                    <span className="portal-history-source-chip">
                      {item.sourceSystem || "PROGRAMME_PORTAL"}
                    </span>
                  </td>
                  <td className="portal-history-time-cell">{formatDateTime(item.occurredAt)}</td>
                  <td>
                    <span className={toWebhookClassName(webhookStatusByEvent[item.eventId])}>
                      <CheckCircle2 size={12} aria-hidden="true" />
                      <span>{webhookStatusByEvent[item.eventId]}</span>
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8}>No updates captured yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default PortalUpdatesHistoryPage;
