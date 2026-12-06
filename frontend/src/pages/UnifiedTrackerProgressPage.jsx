import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  CircleDot,
  Download,
  Layers,
  LayoutGrid,
  List,
  MapPin,
  Percent,
  PlayCircle,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { ENROLLMENT_STATUSES, PROGRAM_CODE_LIST, formatProgramLabel } from "../config/constants";
import { exportTrackerProgress, getTrackerProgress } from "../services/trackerService";
import { formatStatusLabel } from "./tracker/trackerUtils";

const STATUS_CHIP_CLASS = {
  ENROLLED: "status-chip status-chip-enrolled",
  IN_PROGRESS: "status-chip status-chip-in-progress",
  COMPLETED: "status-chip status-chip-completed",
  ELIGIBLE: "status-chip status-chip-eligible",
  ON_HOLD: "status-chip status-chip-on-hold",
  DROPPED_OUT: "status-chip status-chip-dropped",
  REGISTERED: "status-chip status-chip-registered",
  ONBOARDED: "status-chip status-chip-onboarded",
  NOT_ELIGIBLE: "status-chip status-chip-muted",
};

const INITIAL_PROGRESS = {
  totalRows: 0,
  completedCount: 0,
  inProgressCount: 0,
  completionRate: 0,
  needsAttentionCount: 0,
  filterOptions: { programs: [], statuses: [], locations: [] },
  rows: [],
};

const EMPTY_FILTERS = {
  programCode: "",
  status: "",
  completionMin: "",
  location: "",
  lastUpdatedDays: "",
};

const toDateLabel = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const getInitials = (name) => {
  const parts = String(name || "NA")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
};

const buildApiParams = (filters, sorting) => ({
  ...(filters.programCode ? { programCode: filters.programCode } : {}),
  ...(filters.status ? { status: filters.status } : {}),
  ...(filters.completionMin ? { completionMin: filters.completionMin } : {}),
  ...(filters.location ? { location: filters.location } : {}),
  ...(filters.lastUpdatedDays ? { lastUpdatedDays: filters.lastUpdatedDays } : {}),
  sortBy: sorting.sortBy,
  sortOrder: sorting.sortOrder,
});

const getMilestoneIcon = (state) => {
  if (state === "done") {
    return <CheckCircle2 size={13} aria-hidden="true" />;
  }

  if (state === "active") {
    return <CircleDot size={13} aria-hidden="true" />;
  }

  return <Circle size={13} aria-hidden="true" />;
};

function UnifiedTrackerProgressPage() {
  const location = useLocation();
  const [viewMode, setViewMode] = useState("card");
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [sorting, setSorting] = useState({ sortBy: "updatedAt", sortOrder: "desc" });
  const [progress, setProgress] = useState(INITIAL_PROGRESS);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const debounceTimerRef = useRef(null);

  const loadProgress = async (
    activeFilters = appliedFilters,
    activeSorting = sorting,
  ) => {
    try {
      setLoading(true);
      const data = await getTrackerProgress(buildApiParams(activeFilters, activeSorting));
      setProgress(data);
      setError("");
    } catch (apiError) {
      setError("Unable to load progress tracker data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProgress(appliedFilters, sorting);
  }, [appliedFilters, sorting.sortBy, sorting.sortOrder]);

  useEffect(
    () => () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    },
    [],
  );

  const updateImmediateFilter = (field, value) => {
    setDraftFilters((current) => ({ ...current, [field]: value }));
    setAppliedFilters((current) => ({ ...current, [field]: value }));
  };

  const updateNumericFilter = (field, value) => {
    setDraftFilters((current) => ({ ...current, [field]: value }));
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      setAppliedFilters((current) => ({ ...current, [field]: value }));
    }, 350);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setAppliedFilters(draftFilters);
  };

  const handleClear = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const blob = await exportTrackerProgress(buildApiParams(appliedFilters, sorting));
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `tracker-progress-${Date.now()}.csv`;
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch (apiError) {
      setError("Unable to export progress report right now");
    } finally {
      setExporting(false);
    }
  };

  const activeFilterChips = useMemo(
    () =>
      [
        appliedFilters.programCode
          ? {
              key: "programCode",
              label: `Programme: ${formatProgramLabel(appliedFilters.programCode)}`,
            }
          : null,
        appliedFilters.status
          ? { key: "status", label: `Status: ${formatStatusLabel(appliedFilters.status)}` }
          : null,
        appliedFilters.completionMin
          ? { key: "completionMin", label: `Min: ${appliedFilters.completionMin}%` }
          : null,
        appliedFilters.location
          ? { key: "location", label: `Location: ${appliedFilters.location}` }
          : null,
        appliedFilters.lastUpdatedDays
          ? {
              key: "lastUpdatedDays",
              label: `Updated within ${appliedFilters.lastUpdatedDays}d`,
            }
          : null,
      ].filter(Boolean),
    [appliedFilters],
  );

  const removeChip = (key) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setDraftFilters((current) => ({ ...current, [key]: "" }));
    setAppliedFilters((current) => ({ ...current, [key]: "" }));
  };

  const summaryCards = useMemo(
    () => [
      {
        key: "total",
        title: "Total Enrollments",
        value: progress.totalRows,
        icon: Users,
        tone: "neutral",
      },
      {
        key: "completed",
        title: "Completed",
        value: progress.completedCount,
        badge: `${progress.completionRate || 0}%`,
        icon: Trophy,
        tone: "success",
      },
      {
        key: "in-progress",
        title: "In Progress",
        value: progress.inProgressCount,
        icon: PlayCircle,
        tone: "info",
      },
      {
        key: "attention",
        title: "Needs Attention",
        value: progress.needsAttentionCount,
        icon: AlertTriangle,
        tone: "warning",
      },
    ],
    [
      progress.totalRows,
      progress.completedCount,
      progress.completionRate,
      progress.inProgressCount,
      progress.needsAttentionCount,
    ],
  );

  const sortValue = `${sorting.sortBy}:${sorting.sortOrder}`;
  const hasAnyFilter = activeFilterChips.length > 0 || Boolean(draftFilters.completionMin || draftFilters.lastUpdatedDays);

  return (
    <section className="tracker-progress-page">
      <header className="page-header tracker-progress-header">
        <div>
          <h2>Student Progress Tracker</h2>
          <p>Track lifecycle status, milestone completion, and attention indicators across programmes</p>
        </div>
        <button
          type="button"
          className="btn tracker-progress-export-btn"
          onClick={handleExport}
          disabled={exporting || loading}
        >
          <Download size={16} aria-hidden="true" />
          {exporting ? "Exporting..." : "Export Report"}
        </button>
      </header>

      <section className="tracker-progress-summary-grid" aria-label="Progress summary">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.key} className={`tracker-progress-summary-card ${card.tone}`}>
              <div className="tracker-progress-summary-head">
                <p>{card.title}</p>
                <span className="tracker-progress-summary-icon" aria-hidden="true">
                  <Icon size={16} />
                </span>
              </div>
              <div className="tracker-progress-summary-value">
                <strong>{card.value}</strong>
                {card.badge ? <span className="tracker-progress-rate-pill">{card.badge}</span> : null}
              </div>
            </article>
          );
        })}
      </section>

      <form className="tracker-progress-toolbar-card" onSubmit={handleSubmit}>
        <div className="tracker-progress-toolbar">
          <div className="tracker-progress-controls-left">
            <div className="tracker-progress-view-segmented" role="group" aria-label="View mode">
              <button
                type="button"
                className={viewMode === "card" ? "is-active" : ""}
                onClick={() => setViewMode("card")}
              >
                <LayoutGrid size={14} aria-hidden="true" />
                <span>Card</span>
              </button>
              <button
                type="button"
                className={viewMode === "list" ? "is-active" : ""}
                onClick={() => setViewMode("list")}
              >
                <List size={14} aria-hidden="true" />
                <span>List</span>
              </button>
            </div>

            <div className="tracker-progress-control">
              <Layers className="tracker-progress-control-icon" size={14} aria-hidden="true" />
              <select
                aria-label="Filter by programme"
                value={draftFilters.programCode}
                onChange={(event) => updateImmediateFilter("programCode", event.target.value)}
              >
                <option value="">All programmes</option>
                {(progress.filterOptions.programs.length
                  ? progress.filterOptions.programs
                  : PROGRAM_CODE_LIST
                ).map((programCode) => (
                  <option key={programCode} value={programCode}>
                    {formatProgramLabel(programCode)}
                  </option>
                ))}
              </select>
            </div>

            <div className="tracker-progress-control">
              <CircleDot className="tracker-progress-control-icon" size={14} aria-hidden="true" />
              <select
                aria-label="Filter by status"
                value={draftFilters.status}
                onChange={(event) => updateImmediateFilter("status", event.target.value)}
              >
                <option value="">All statuses</option>
                {(progress.filterOptions.statuses.length
                  ? progress.filterOptions.statuses
                  : ENROLLMENT_STATUSES
                ).map((status) => (
                  <option key={status} value={status}>
                    {formatStatusLabel(status)}
                  </option>
                ))}
              </select>
            </div>

            <div className="tracker-progress-control tracker-progress-control-number">
              <Percent className="tracker-progress-control-icon" size={14} aria-hidden="true" />
              <input
                aria-label="Minimum completion percentage"
                type="number"
                min="0"
                max="100"
                placeholder="Min %"
                value={draftFilters.completionMin}
                onChange={(event) => updateNumericFilter("completionMin", event.target.value)}
              />
            </div>

            <div className="tracker-progress-control">
              <MapPin className="tracker-progress-control-icon" size={14} aria-hidden="true" />
              <select
                aria-label="Filter by location"
                value={draftFilters.location}
                onChange={(event) => updateImmediateFilter("location", event.target.value)}
              >
                <option value="">All locations</option>
                {progress.filterOptions.locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className={`tracker-progress-more-btn ${showMoreFilters || draftFilters.lastUpdatedDays ? "is-active" : ""}`}
              onClick={() => setShowMoreFilters((current) => !current)}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>More</span>
            </button>
          </div>

          <div className="tracker-progress-controls-right">
            <label className="tracker-progress-sort">
              <span>Sort</span>
              <select
                value={sortValue}
                onChange={(event) => {
                  const [sortBy, sortOrder] = event.target.value.split(":");
                  setSorting({ sortBy, sortOrder });
                }}
              >
                <option value="updatedAt:desc">Last updated (newest)</option>
                <option value="updatedAt:asc">Last updated (oldest)</option>
                <option value="completion:desc">Completion (high to low)</option>
                <option value="completion:asc">Completion (low to high)</option>
                <option value="name:asc">Name (A-Z)</option>
                <option value="name:desc">Name (Z-A)</option>
              </select>
            </label>

            {hasAnyFilter ? (
              <button type="button" className="tracker-progress-reset-btn" onClick={handleClear}>
                <RotateCcw size={13} aria-hidden="true" />
                <span>Reset</span>
              </button>
            ) : null}
          </div>
        </div>

        {showMoreFilters ? (
          <div className="tracker-progress-advanced-row">
            <label className="tracker-progress-advanced-field">
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>Updated within (days)</span>
              <input
                type="number"
                min="0"
                placeholder="e.g. 14"
                value={draftFilters.lastUpdatedDays}
                onChange={(event) => updateNumericFilter("lastUpdatedDays", event.target.value)}
              />
            </label>
            <button type="submit" className="btn btn-primary tracker-progress-apply-btn">
              Apply
            </button>
          </div>
        ) : null}

        {activeFilterChips.length ? (
          <div className="tracker-active-filter-row tracker-progress-chip-row">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                className="tracker-active-filter-chip"
                onClick={() => removeChip(chip.key)}
              >
                <span>{chip.label}</span>
                <X size={12} aria-hidden="true" />
              </button>
            ))}
            <button type="button" className="inline-action" onClick={handleClear}>
              Clear all
            </button>
          </div>
        ) : null}
      </form>

      {loading ? <p className="info">Loading progress records...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      {!loading && !progress.rows.length ? (
        <p className="empty-state">No progress records found for selected filters</p>
      ) : null}

      {viewMode === "list" ? (
        <div className="table-wrap tracker-progress-table-wrap">
          <table className="beneficiary-table tracker-progress-table">
            <thead>
              <tr>
                <th>Beneficiary</th>
                <th>Programme</th>
                <th>Status</th>
                <th>Milestone</th>
                <th>Completion</th>
                <th>Days in status</th>
                <th>Next action</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {progress.rows.map((row) => {
                const completionPct = Math.max(0, Math.min(100, row.completionPercentage || 0));
                const displayName = row.beneficiaryName || row.beneficiaryId;
                return (
                  <tr key={row.enrollmentId}>
                    <td>
                      <div className="tracker-progress-table-person">
                        <span className="tracker-progress-mini-avatar" aria-hidden="true">
                          {getInitials(displayName)}
                        </span>
                        <div>
                          <strong>{displayName}</strong>
                          <small>
                            {row.beneficiaryId}
                            {row.locationLabel ? ` · ${row.locationLabel}` : ""}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="tracker-progress-programme-pill">
                        {formatProgramLabel(row.programCode)}
                      </span>
                    </td>
                    <td>
                      <span className={STATUS_CHIP_CLASS[row.status] || "status-chip status-chip-muted"}>
                        {formatStatusLabel(row.status)}
                      </span>
                    </td>
                    <td>{row.currentMilestone || "-"}</td>
                    <td>
                      <div className="tracker-progress-table-completion">
                        <div className="tracker-progress-bar-track tracker-progress-bar-track-sm">
                          <span
                            className="tracker-progress-bar-fill"
                            style={{ width: `${completionPct}%` }}
                          />
                        </div>
                        <span>{completionPct}%</span>
                      </div>
                    </td>
                    <td>{row.daysInCurrentStatus ?? "-"}</td>
                    <td>{row.expectedNextAction}</td>
                    <td>
                      <Link
                        className="tracker-progress-table-link"
                        to={`/tracker/beneficiaries/${row.beneficiaryId}`}
                        state={{ backgroundLocation: location }}
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="tracker-progress-card-list">
          {progress.rows.map((row) => {
            const completionPct = Math.max(0, Math.min(100, row.completionPercentage || 0));
            const displayName = row.beneficiaryName || row.beneficiaryId;
            const hasAttention = (row.attentionIndicators || []).length > 0;
            return (
              <article
                key={row.enrollmentId}
                className={`tracker-progress-row-card ${hasAttention ? "has-attention" : ""}`}
              >
                <div className="tracker-progress-row-main">
                  <div className="tracker-progress-beneficiary-col">
                    <span
                      className={`tracker-progress-avatar ${hasAttention ? "is-attention" : ""}`}
                      aria-hidden="true"
                    >
                      {getInitials(displayName)}
                    </span>
                    <div className="tracker-progress-identity-meta">
                      <h3>{displayName}</h3>
                      <p>
                        {row.beneficiaryId} · {row.beneficiaryAge ?? "-"} yrs
                      </p>
                      <small>
                        <MapPin size={12} aria-hidden="true" />
                        <span>{row.locationLabel || "Location not recorded"}</span>
                      </small>
                    </div>
                  </div>

                  <div className="tracker-progress-program-col">
                    <div className="tracker-progress-program-head">
                      <span className="tracker-progress-programme-pill">
                        {formatProgramLabel(row.programCode)}
                      </span>
                      <span className={STATUS_CHIP_CLASS[row.status] || "status-chip status-chip-muted"}>
                        {formatStatusLabel(row.status)}
                      </span>
                      {row.daysInCurrentStatus != null ? (
                        <span className="tracker-progress-stage-days">
                          {row.daysInCurrentStatus}d in stage
                        </span>
                      ) : null}
                    </div>

                    <div className="tracker-progress-bar-header">
                      <span className="tracker-progress-current-milestone">
                        {row.currentMilestone || "Current milestone not recorded"}
                      </span>
                      <strong className="tracker-progress-pct-label">{completionPct}%</strong>
                    </div>

                    <div className="tracker-progress-bar-track" aria-label="Completion progress">
                      <span
                        className={`tracker-progress-bar-fill ${completionPct >= 100 ? "is-complete" : ""}`}
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>

                    {(row.milestones || []).length ? (
                      <ul className="tracker-progress-milestone-pills" aria-label="Milestones">
                        {row.milestones.map((milestone) => (
                          <li
                            key={`${row.enrollmentId}-${milestone.label}-${milestone.state}`}
                            className={`tracker-progress-milestone-pill state-${milestone.state || "pending"}`}
                          >
                            {getMilestoneIcon(milestone.state)}
                            <span>{milestone.label}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>

                  <div className="tracker-progress-right-col">
                    <div className="tracker-progress-action-col">
                      <span className="tracker-progress-action-eyebrow">Next Action</span>
                      <strong>{row.expectedNextAction || "No pending action"}</strong>
                      <small className={hasAttention ? "is-overdue" : ""}>
                        Due by {toDateLabel(row.dueDate)}
                      </small>
                    </div>

                    <div className="tracker-progress-right-footer">
                      <div className="tracker-progress-alert-row">
                        {hasAttention ? (
                          row.attentionIndicators.map((indicator) => (
                            <span
                              key={`${row.enrollmentId}-${indicator.type}`}
                              className="attention-chip"
                            >
                              <AlertTriangle size={12} aria-hidden="true" />
                              <span>{indicator.message}</span>
                            </span>
                          ))
                        ) : (
                          <span className="attention-ok">
                            <CheckCircle2 size={12} aria-hidden="true" />
                            <span>No active alerts</span>
                          </span>
                        )}
                      </div>

                      <Link
                        className="btn tracker-progress-details-btn"
                        to={`/tracker/beneficiaries/${row.beneficiaryId}`}
                        state={{ backgroundLocation: location }}
                      >
                        <span>View Details</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default UnifiedTrackerProgressPage;
