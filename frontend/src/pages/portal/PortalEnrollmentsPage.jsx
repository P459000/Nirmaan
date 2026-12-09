import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Layers,
  Milestone,
  PlayCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
} from "lucide-react";
import { PROGRAM_CODE_LIST, formatProgramLabel } from "../../config/constants";
import { getEnrollments } from "../../services/enrollmentService";
import { formatStatusLabel } from "../tracker/trackerUtils";

const toStatusClassName = (status = "") =>
  `portal-status-chip portal-status-${String(status).toLowerCase().replace(/_/g, "-")}`;

const NEEDS_ACTION_STATUSES = ["ON_HOLD", "DROPPED", "DROPPED_OUT"];

function PortalEnrollmentsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [programFilter, setProgramFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await getEnrollments();
        setRows(Array.isArray(data) ? data : []);
        setError("");
      } catch (apiError) {
        setError("Unable to load enrollments");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const counts = useMemo(
    () => ({
      ALL: rows.length,
      IN_PROGRESS: rows.filter((item) => item.status === "IN_PROGRESS").length,
      COMPLETED: rows.filter((item) => item.status === "COMPLETED").length,
      NEEDS_ACTION: rows.filter((item) => NEEDS_ACTION_STATUSES.includes(item.status)).length,
    }),
    [rows],
  );

  const programOptions = useMemo(() => {
    const present = [...new Set(rows.map((item) => item.programCode).filter(Boolean))];
    return present.length ? present : PROGRAM_CODE_LIST;
  }, [rows]);

  const visibleRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return rows.filter((item) => {
      if (statusFilter === "IN_PROGRESS" && item.status !== "IN_PROGRESS") return false;
      if (statusFilter === "COMPLETED" && item.status !== "COMPLETED") return false;
      if (statusFilter === "NEEDS_ACTION" && !NEEDS_ACTION_STATUSES.includes(item.status)) return false;
      if (programFilter && item.programCode !== programFilter) return false;
      if (!query) return true;
      const haystack = [
        item.enrollmentId,
        item.beneficiaryId,
        item.programCode,
        formatProgramLabel(item.programCode),
        item.currentMilestone,
        item.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [rows, statusFilter, programFilter, searchQuery]);

  const hasFilters =
    statusFilter !== "ALL" || Boolean(programFilter) || Boolean(searchQuery.trim());

  return (
    <section className="portal-page portal-enrollments-page">
      <header className="portal-dash-header">
        <div>
          <h2>Programme Enrollments</h2>
          <p>Create, review, and update beneficiary participation and milestone records</p>
        </div>
        <div className="portal-dash-header-actions">
          <Link data-edit-only className="btn btn-primary portal-cta-btn" to="/portal/enrollments/new">
            <Plus size={15} aria-hidden="true" />
            <span>Create Enrollment</span>
          </Link>
        </div>
      </header>

      <section className="portal-enroll-kpi-grid" aria-label="Enrollment metrics">
        <article className="portal-enroll-kpi-card">
          <div className="portal-enroll-kpi-head">
            <p>Total Enrollments</p>
            <span className="portal-enroll-kpi-icon tone-blue" aria-hidden="true">
              <ClipboardList size={15} />
            </span>
          </div>
          <strong>{counts.ALL}</strong>
        </article>

        <article className="portal-enroll-kpi-card">
          <div className="portal-enroll-kpi-head">
            <p>In Progress</p>
            <span className="portal-enroll-kpi-icon tone-info" aria-hidden="true">
              <PlayCircle size={15} />
            </span>
          </div>
          <strong>{counts.IN_PROGRESS}</strong>
        </article>

        <article className="portal-enroll-kpi-card tone-emerald">
          <div className="portal-enroll-kpi-head">
            <p>Completed</p>
            <span className="portal-enroll-kpi-icon tone-green" aria-hidden="true">
              <CheckCircle2 size={15} />
            </span>
          </div>
          <strong>{counts.COMPLETED}</strong>
        </article>

        <article className="portal-enroll-kpi-card tone-amber">
          <div className="portal-enroll-kpi-head">
            <p>Needs Action</p>
            <span className="portal-enroll-kpi-icon tone-amber" aria-hidden="true">
              <AlertTriangle size={15} />
            </span>
          </div>
          <strong>{counts.NEEDS_ACTION}</strong>
        </article>
      </section>

      <div className="portal-enroll-toolbar-card">
        <div className="portal-enroll-tabs" role="tablist" aria-label="Enrollment status filters">
          {[
            { key: "ALL", label: "All", count: counts.ALL },
            { key: "IN_PROGRESS", label: "In Progress", count: counts.IN_PROGRESS },
            { key: "COMPLETED", label: "Completed", count: counts.COMPLETED },
            { key: "NEEDS_ACTION", label: "Needs Action", count: counts.NEEDS_ACTION },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.key}
              className={statusFilter === tab.key ? "is-active" : ""}
              onClick={() => setStatusFilter(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="portal-enroll-tab-count">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="portal-enroll-controls-right">
          <div className="portal-enroll-control">
            <Layers className="portal-enroll-control-icon" size={14} aria-hidden="true" />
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

          <div className="portal-enroll-search">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search enrollment, beneficiary, milestone..."
              aria-label="Search enrollments"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          {hasFilters ? (
            <button
              type="button"
              className="portal-enroll-reset-btn"
              onClick={() => {
                setStatusFilter("ALL");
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

      {loading ? <p className="info">Loading enrollments...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <div className="table-wrap portal-enroll-table-card">
        <table className="beneficiary-table portal-enroll-table">
          <thead>
            <tr>
              <th>Enrollment ID</th>
              <th>Beneficiary</th>
              <th>Programme</th>
              <th>Status</th>
              <th>Progress</th>
              <th>Current Milestone</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length ? (
              visibleRows.map((enrollment) => {
                const pct = Math.max(0, Math.min(100, enrollment.completionPercentage || 0));
                return (
                  <tr key={enrollment.enrollmentId}>
                    <td>
                      <code className="portal-enroll-id-chip">{enrollment.enrollmentId}</code>
                    </td>
                    <td>
                      <span className="portal-enroll-ben-id">{enrollment.beneficiaryId}</span>
                    </td>
                    <td>
                      <span className="portal-enroll-prog-pill">
                        {formatProgramLabel(enrollment.programCode)}
                      </span>
                    </td>
                    <td>
                      <span className={toStatusClassName(enrollment.status)}>
                        {formatStatusLabel(enrollment.status)}
                      </span>
                    </td>
                    <td>
                      <div className="portal-enroll-progress-cell">
                        <div className="portal-enroll-bar-track" aria-hidden="true">
                          <span className="portal-enroll-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <span>{pct}%</span>
                      </div>
                    </td>
                    <td>{enrollment.currentMilestone || "-"}</td>
                    <td>
                      <div className="portal-enroll-row-actions">
                        <Link
                          className="portal-enroll-action-pill"
                          to={`/portal/enrollments/${enrollment.enrollmentId}`}
                        >
                          <span>View</span>
                          <ArrowUpRight size={12} aria-hidden="true" />
                        </Link>
                        <Link data-edit-only
                          className="portal-enroll-action-pill"
                          to={`/portal/enrollments/${enrollment.enrollmentId}/update-status`}
                        >
                          <RefreshCw size={12} aria-hidden="true" />
                          <span>Status</span>
                        </Link>
                        <Link data-edit-only
                          className="portal-enroll-action-pill is-accent"
                          to={`/portal/enrollments/${enrollment.enrollmentId}/milestones/new`}
                        >
                          <Milestone size={12} aria-hidden="true" />
                          <span>+ Milestone</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7}>No enrollments found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default PortalEnrollmentsPage;
