import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Eye,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { PROGRAM_CODE_LIST, formatProgramLabel } from "../../config/constants";
import {
  getTrackerRecommendationQueue,
  getTrackerBeneficiaryById,
  getTrackerJourneyById,
  recalculateTrackerRecommendations,
  updateTrackerRecommendationStatus,
} from "../../services/trackerService";
import { formatStatusLabel } from "./trackerUtils";

const CONFIDENCE_LEVELS = ["HIGH", "MEDIUM", "LOW", "NEEDS_REVIEW"];

const QUICK_STATUS_TABS = [
  { key: "ALL", label: "All", value: "" },
  { key: "PENDING_REVIEW", label: "Pending Review", value: "PENDING_REVIEW" },
  { key: "APPROVED", label: "Approved", value: "APPROVED" },
  { key: "REJECTED", label: "Rejected", value: "REJECTED" },
];

const INITIAL_QUEUE_DATA = {
  summary: {
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    totalCount: 0,
    approvedTrend: 0,
    rejectedTrend: 0,
    pendingTrend: 0,
  },
  filterOptions: {
    programs: [],
    statuses: [],
    confidenceLevels: CONFIDENCE_LEVELS,
  },
  pagination: {
    page: 1,
    pageSize: 10,
    totalRows: 0,
    totalPages: 1,
  },
  rows: [],
};

const STATUS_CHIP_CLASS = {
  PENDING_REVIEW: "status-chip status-chip-enrolled",
  APPROVED: "status-chip status-chip-completed",
  REJECTED: "status-chip status-chip-dropped",
  ENROLLED: "status-chip status-chip-in-progress",
};

const CONFIDENCE_CHIP_CLASS = {
  HIGH: "status-chip status-chip-completed",
  MEDIUM: "status-chip status-chip-on-hold",
  LOW: "status-chip status-chip-muted",
  NEEDS_REVIEW: "status-chip status-chip-on-hold",
};

const SORT_OPTIONS = {
  newest: { sortBy: "createdAt", sortOrder: "desc" },
  oldest: { sortBy: "createdAt", sortOrder: "asc" },
};

const PROGRAM_FLOW = {
  SCHOOL_ADOPTION: "SKILL_DEVELOPMENT",
  SKILL_DEVELOPMENT: "IMPACT_HIRING",
};

const initialTag = (text = "") =>
  text
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "-";

const buildParams = ({ filters, pagination, sortKey }) => ({
  ...(filters.search ? { search: filters.search.trim() } : {}),
  ...(filters.recommendedProgram ? { recommendedProgram: filters.recommendedProgram } : {}),
  ...(filters.status ? { status: filters.status } : {}),
  ...(filters.confidenceLevel ? { confidenceLevel: filters.confidenceLevel } : {}),
  ...(filters.fromDate ? { fromDate: filters.fromDate } : {}),
  ...(filters.toDate ? { toDate: filters.toDate } : {}),
  page: pagination.page,
  pageSize: pagination.pageSize,
  sortBy: SORT_OPTIONS[sortKey].sortBy,
  sortOrder: SORT_OPTIONS[sortKey].sortOrder,
});

const activeFilterLabels = (filters) =>
  [
    filters.search ? `Search: ${filters.search}` : null,
    filters.recommendedProgram
      ? `Programme: ${formatProgramLabel(filters.recommendedProgram)}`
      : null,
    filters.status ? `Status: ${formatStatusLabel(filters.status)}` : null,
    filters.confidenceLevel
      ? `Confidence: ${formatStatusLabel(filters.confidenceLevel)}`
      : null,
    filters.fromDate ? `From: ${filters.fromDate}` : null,
    filters.toDate ? `To: ${filters.toDate}` : null,
  ].filter(Boolean);

const hasEnrollmentInProgram = (enrollments = [], programCode) =>
  enrollments.some((item) => item.programCode === programCode && item.status !== "DROPPED_OUT");

const computeEligiblePrograms = (beneficiary, enrollments = []) => {
  const completed = enrollments.filter((item) => item.status === "COMPLETED");

  const eligible = completed
    .map((item) => PROGRAM_FLOW[item.programCode])
    .filter(Boolean)
    .filter((programCode) => !hasEnrollmentInProgram(enrollments, programCode));

  return [...new Set(eligible)];
};

function TrackerRecommendationsPage() {
  const location = useLocation();
  const prefilledBeneficiaryId = String(location.state?.beneficiaryId || "")
    .trim()
    .toUpperCase();
  const [draftFilters, setDraftFilters] = useState({
    search: prefilledBeneficiaryId,
    status: "",
    recommendedProgram: "",
    confidenceLevel: "",
    fromDate: "",
    toDate: "",
  });
  const [appliedFilters, setAppliedFilters] = useState({
    search: prefilledBeneficiaryId,
    status: "",
    recommendedProgram: "",
    confidenceLevel: "",
    fromDate: "",
    toDate: "",
  });
  const [queueData, setQueueData] = useState(INITIAL_QUEUE_DATA);
  const [sortKey, setSortKey] = useState("newest");
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10 });
  const [rows, setRows] = useState([]);
  const [showCreatePanel, setShowCreatePanel] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(Boolean(prefilledBeneficiaryId));
  const [recalculateBeneficiaryId, setRecalculateBeneficiaryId] = useState("");
  const [selectedEligibleProgram, setSelectedEligibleProgram] = useState("");
  const [createContext, setCreateContext] = useState({
    loading: false,
    error: "",
    beneficiary: null,
    eligiblePrograms: [],
    existing: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [decisionDialog, setDecisionDialog] = useState({
    open: false,
    recommendationId: "",
    status: "",
    actionLabel: "",
    notePrefix: "",
    reason: "",
  });
  const hasBeneficiaryPrefilter =
    prefilledBeneficiaryId &&
    String(appliedFilters.search || "").trim().toUpperCase() === prefilledBeneficiaryId;

  const loadCreateContext = async (beneficiaryId) => {
    const normalizedId = String(beneficiaryId || "").trim().toUpperCase();

    if (!normalizedId) {
      setCreateContext({ loading: false, error: "", beneficiary: null, eligiblePrograms: [], existing: [] });
      setSelectedEligibleProgram("");
      return;
    }

    try {
      setCreateContext((current) => ({ ...current, loading: true, error: "" }));
      // Also load any recommendation this beneficiary already has, so staff
      // see it before they generate a new one.
      const [beneficiary, journey, existingQueue] = await Promise.all([
        getTrackerBeneficiaryById(normalizedId),
        getTrackerJourneyById(normalizedId),
        getTrackerRecommendationQueue({
          search: normalizedId,
          page: 1,
          pageSize: 50,
          sortBy: SORT_OPTIONS.newest.sortBy,
          sortOrder: SORT_OPTIONS.newest.sortOrder,
        }).catch(() => null),
      ]);
      const existing = (existingQueue?.rows || []).filter(
        (item) => String(item.beneficiaryId || "").toUpperCase() === normalizedId,
      );

      if (!beneficiary) {
        setCreateContext({
          loading: false,
          error: "Beneficiary not found",
          beneficiary: null,
          eligiblePrograms: [],
          existing: [],
        });
        setSelectedEligibleProgram("");
        return;
      }

      const eligiblePrograms = computeEligiblePrograms(beneficiary, journey?.enrollments || []);
      setCreateContext({
        loading: false,
        error: "",
        beneficiary,
        eligiblePrograms,
        existing,
      });

      setSelectedEligibleProgram((current) => {
        if (current && eligiblePrograms.includes(current)) {
          return current;
        }
        return eligiblePrograms[0] || "";
      });
    } catch (apiError) {
      setCreateContext({
        loading: false,
        error: "Unable to fetch beneficiary details",
        beneficiary: null,
        eligiblePrograms: [],
        existing: [],
      });
      setSelectedEligibleProgram("");
    }
  };

  const loadRows = async ({
    activeFilters = appliedFilters,
    activePagination = pagination,
    activeSort = sortKey,
  } = {}) => {
    try {
      setLoading(true);
      const data = await getTrackerRecommendationQueue(
        buildParams({ filters: activeFilters, pagination: activePagination, sortKey: activeSort }),
      );
      setQueueData(data);
      setRows(data.rows || []);
      setPagination({
        page: data.pagination?.page || activePagination.page,
        pageSize: data.pagination?.pageSize || activePagination.pageSize,
      });
      setError("");
    } catch (apiError) {
      setError("Unable to load recommendations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows({
      activeFilters: appliedFilters,
      activePagination: pagination,
      activeSort: sortKey,
    });
  }, [appliedFilters, pagination.page, pagination.pageSize, sortKey]);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      setNotice("");
    }, 4000);

    return () => window.clearTimeout(timerId);
  }, [notice]);

  const onImmediateFilter = (key, value) => {
    setDraftFilters((current) => ({ ...current, [key]: value }));
    setAppliedFilters((current) => ({ ...current, [key]: value }));
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const onApplyFilters = (event) => {
    event.preventDefault();
    setAppliedFilters(draftFilters);
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const onClearFilters = () => {
    const cleared = {
      search: "",
      status: "",
      recommendedProgram: "",
      confidenceLevel: "",
      fromDate: "",
      toDate: "",
    };

    setDraftFilters(cleared);
    setAppliedFilters(cleared);
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const onExportQueue = () => {
    const headers = [
      "Recommendation ID",
      "Beneficiary ID",
      "Beneficiary Name",
      "Current Programme",
      "Recommended Programme",
      "Confidence",
      "Status",
      "Reason",
      "Created At",
    ];

    const escape = (val) => `"${String(val ?? "").replaceAll('"', '""')}"`;
    const csvRows = [
      headers.map(escape).join(","),
      ...rows.map((item) =>
        [
          item.recommendationId,
          item.beneficiaryId,
          item.beneficiaryName || item.beneficiaryId,
          item.currentProgram ? formatProgramLabel(item.currentProgram) : "-",
          item.recommendedProgram ? formatProgramLabel(item.recommendedProgram) : "-",
          item.confidenceCategory || "-",
          item.status || "-",
          item.reason || item.ruleMatched || "-",
          item.createdAt || "",
        ]
          .map(escape)
          .join(","),
      ),
    ];

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `tracker-recommendations-${Date.now()}.csv`;
    anchor.click();
    window.URL.revokeObjectURL(url);
  };

  const onUpdateStatus = async (recommendationId, status, reason, actionLabel = "Updated") => {
    try {
      await updateTrackerRecommendationStatus(recommendationId, {
        status,
        reviewNotes: reason,
      });
      setNotice(`${actionLabel} completed. Concerned system has been notified.`);
      await loadRows({
        activeFilters: appliedFilters,
        activePagination: pagination,
        activeSort: sortKey,
      });
    } catch (apiError) {
      setError("Unable to update recommendation status");
    }
  };

  const openDecisionDialog = ({ recommendationId, status, actionLabel, notePrefix = "" }) => {
    setError("");
    setDecisionDialog({
      open: true,
      recommendationId,
      status,
      actionLabel,
      notePrefix,
      reason: "",
    });
  };

  const closeDecisionDialog = () => {
    setDecisionDialog({
      open: false,
      recommendationId: "",
      status: "",
      actionLabel: "",
      notePrefix: "",
      reason: "",
    });
  };

  const confirmDecisionDialog = async () => {
    const reason = decisionDialog.reason.trim();
    if (!reason) {
      setError(`Reason is required for ${decisionDialog.actionLabel.toLowerCase()}`);
      return;
    }

    const finalReason = decisionDialog.notePrefix
      ? `${decisionDialog.notePrefix}${reason}`
      : reason;

    await onUpdateStatus(
      decisionDialog.recommendationId,
      decisionDialog.status,
      finalReason,
      decisionDialog.actionLabel,
    );
    closeDecisionDialog();
  };

  const onRecalculate = async (event) => {
    event.preventDefault();

    const normalizedId = recalculateBeneficiaryId.trim().toUpperCase();

    if (!normalizedId) {
      setError("Enter beneficiary ID to recalculate recommendations");
      return;
    }

    if (
      createContext.beneficiary &&
      createContext.beneficiary.beneficiaryId === normalizedId &&
      createContext.eligiblePrograms.length === 0
    ) {
      setError("No eligible next programme available for this beneficiary yet");
      return;
    }

    if (
      selectedEligibleProgram &&
      createContext.eligiblePrograms.length &&
      !createContext.eligiblePrograms.includes(selectedEligibleProgram)
    ) {
      setError("Selected programme is not currently eligible");
      return;
    }

    try {
      const result = await recalculateTrackerRecommendations(normalizedId);
      setNotice(
        `Recalculation completed for ${result.beneficiaryId}. Created ${result.createdCount} recommendation(s).${selectedEligibleProgram ? ` Target chosen: ${formatProgramLabel(selectedEligibleProgram)}.` : ""}`,
      );
      setRecalculateBeneficiaryId("");
      setCreateContext({ loading: false, error: "", beneficiary: null, eligiblePrograms: [], existing: [] });
      setSelectedEligibleProgram("");
      setShowCreatePanel(false);
      await loadRows({
        activeFilters: appliedFilters,
        activePagination: pagination,
        activeSort: sortKey,
      });
    } catch (apiError) {
      setError("Unable to recalculate recommendations");
    }
  };

  const summaryCards = [
    {
      key: "total",
      title: "Total Suggestions",
      value: queueData.summary.totalCount,
      dotColor: "#64748b",
    },
    {
      key: "pending",
      title: "Pending Review",
      value: queueData.summary.pendingCount,
      dotColor: "#2563eb",
    },
    {
      key: "approved",
      title: "Approved",
      value: queueData.summary.approvedCount,
      dotColor: "#007a55",
    },
    {
      key: "rejected",
      title: "Rejected",
      value: queueData.summary.rejectedCount,
      dotColor: "#94a3b8",
    },
  ];

  const quickStatusCounts = {
    ALL: queueData.summary.totalCount || 0,
    PENDING_REVIEW: queueData.summary.pendingCount || 0,
    APPROVED: queueData.summary.approvedCount || 0,
    REJECTED: queueData.summary.rejectedCount || 0,
  };

  const pageInfoText = useMemo(() => {
    const total = queueData.pagination.totalRows || 0;
    if (!total) {
      return "Showing 0 recommendations";
    }

    const start = (queueData.pagination.page - 1) * queueData.pagination.pageSize + 1;
    const end = Math.min(total, start + rows.length - 1);
    return `Showing ${start}–${end} of ${total} recommendations`;
  }, [queueData.pagination.page, queueData.pagination.pageSize, queueData.pagination.totalRows, rows.length]);

  const filtersApplied = useMemo(() => activeFilterLabels(appliedFilters), [appliedFilters]);

  return (
    <section className="tracker-recommendations-page">
      <header className="tracker-recommendations-header">
        <div>
          <h2>Programme Recommendations</h2>
          <p>Rule-based next-step eligibility suggestions across programmes</p>
        </div>

        <div className="tracker-recommendations-header-actions">
          <button data-edit-only
            type="button"
            className="btn tracker-rec-secondary-btn"
            onClick={() => {
              setShowCreatePanel((current) => !current);
              window.setTimeout(() => {
                document.getElementById("recommendation-recalculate-input")?.focus();
              }, 0);
            }}
          >
            <RefreshCw size={14} aria-hidden="true" />
            Recalculate Eligibility
          </button>
          <button
            type="button"
            className="btn btn-primary tracker-recommendations-create-btn"
            onClick={onExportQueue}
            disabled={!rows.length}
          >
            <Download size={14} aria-hidden="true" />
            Export Queue
          </button>
        </div>
      </header>

      {hasBeneficiaryPrefilter ? (
        <div className="tracker-prefilter-badge" role="status" aria-live="polite">
          <strong>Filtered to beneficiary</strong>
          <span>{prefilledBeneficiaryId}</span>
        </div>
      ) : null}

      <section className="tracker-recommendations-summary-grid" aria-label="Recommendations summary">
        {summaryCards.map((card) => (
          <article key={card.key} className={`tracker-recommendations-summary-card summary-${card.key}`}>
            <div className="tracker-rec-kpi-label">
              <span className="tracker-rec-kpi-dot" style={{ backgroundColor: card.dotColor }} />
              <p>{card.title}</p>
            </div>
            <strong>{Number(card.value || 0).toLocaleString()}</strong>
          </article>
        ))}
      </section>

      {showCreatePanel ? (
        <form className="tracker-recommendations-recalculate-card" onSubmit={onRecalculate}>
          <div className="tracker-rec-create-head">
            <h3>Generate / Recalculate Recommendation</h3>
            <button type="button" onClick={() => setShowCreatePanel(false)} aria-label="Close">
              <X size={15} />
            </button>
          </div>
          <div className="tracker-recommendations-recalculate">
            <div className="filter-field">
              <Search className="filter-icon" aria-hidden="true" />
              <input
                id="recommendation-recalculate-input"
                className="filter-input has-leading-icon"
                type="text"
                placeholder="Enter beneficiary ID (example: BEN-20001)"
                value={recalculateBeneficiaryId}
                onChange={(event) => {
                  setRecalculateBeneficiaryId(event.target.value.toUpperCase());
                  setCreateContext((current) => ({ ...current, error: "" }));
                }}
                onBlur={(event) => loadCreateContext(event.target.value)}
              />
            </div>

            <button
              type="button"
              className="btn tracker-rec-secondary-btn"
              onClick={() => loadCreateContext(recalculateBeneficiaryId)}
              disabled={!recalculateBeneficiaryId.trim() || createContext.loading}
            >
              {createContext.loading ? "Checking..." : "Check eligibility"}
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={
                createContext.beneficiary && createContext.eligiblePrograms.length === 0
              }
            >
              <Plus size={15} aria-hidden="true" /> Generate
            </button>
          </div>

          {createContext.error ? <p className="error">{createContext.error}</p> : null}

          {createContext.beneficiary ? (
            <div className="tracker-recommendations-create-card">
              <p>
                <strong>Beneficiary:</strong>{" "}
                {createContext.beneficiary.fullName || createContext.beneficiary.beneficiaryId}
                {" · "}
                <strong>Current:</strong>{" "}
                {createContext.beneficiary.currentProgram
                  ? formatProgramLabel(createContext.beneficiary.currentProgram)
                  : "Not enrolled"}{" "}
                ({formatStatusLabel(createContext.beneficiary.currentStatus || "-")})
              </p>

              {createContext.existing?.length ? (
                <div className="tracker-rec-existing" role="status">
                  <strong>This beneficiary is already recommended.</strong>
                  <ul>
                    {createContext.existing.map((item) => (
                      <li key={item.recommendationId}>
                        <span>
                          {item.currentProgram ? formatProgramLabel(item.currentProgram) : "New"}
                          {" → "}
                          {item.recommendedProgram ? formatProgramLabel(item.recommendedProgram) : "-"}
                        </span>
                        <span className={STATUS_CHIP_CLASS[item.status] || "status-chip status-chip-muted"}>
                          {formatStatusLabel(item.status)}
                        </span>
                        <Link to={`/tracker/recommendations/${item.recommendationId}`}>View</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <select
                id="recommendation-eligible-program"
                className="filter-input"
                value={selectedEligibleProgram}
                onChange={(event) => setSelectedEligibleProgram(event.target.value)}
                disabled={!createContext.eligiblePrograms.length}
              >
                {createContext.eligiblePrograms.length ? (
                  createContext.eligiblePrograms.map((programCode) => (
                    <option key={programCode} value={programCode}>
                      Eligible: {formatProgramLabel(programCode)}
                    </option>
                  ))
                ) : (
                  <option value="">No eligible programme currently</option>
                )}
              </select>
            </div>
          ) : null}
        </form>
      ) : null}

      <div className="tracker-rec-toolbar">
        <div className="tracker-rec-segmented" role="tablist" aria-label="Quick recommendation status filters">
          {QUICK_STATUS_TABS.map((tab) => {
            const isActive = (appliedFilters.status || "") === tab.value;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={isActive ? "active" : ""}
                onClick={() => onImmediateFilter("status", tab.value)}
              >
                {tab.label} ({quickStatusCounts[tab.key] || 0})
              </button>
            );
          })}
        </div>

        <div className="tracker-rec-inline-filters">
          <select
            id="recommendation-programme"
            aria-label="Filter by recommended programme"
            value={draftFilters.recommendedProgram}
            onChange={(event) => onImmediateFilter("recommendedProgram", event.target.value)}
          >
            <option value="">Programme: All</option>
            {(queueData.filterOptions.programs.length
              ? queueData.filterOptions.programs
              : PROGRAM_CODE_LIST
            ).map((programCode) => (
              <option key={programCode} value={programCode}>
                {formatProgramLabel(programCode)}
              </option>
            ))}
          </select>

          <select
            id="recommendation-confidence"
            aria-label="Filter by confidence level"
            value={draftFilters.confidenceLevel}
            onChange={(event) => onImmediateFilter("confidenceLevel", event.target.value)}
          >
            <option value="">Confidence: All</option>
            {(queueData.filterOptions.confidenceLevels.length
              ? queueData.filterOptions.confidenceLevels
              : CONFIDENCE_LEVELS
            ).map((level) => (
              <option key={level} value={level}>
                {formatStatusLabel(level)}
              </option>
            ))}
          </select>

          <select
            id="recommendation-sort"
            aria-label="Sort recommendations"
            value={sortKey}
            onChange={(event) => setSortKey(event.target.value)}
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
          </select>

          <button
            type="button"
            className={`tracker-rec-more-btn${showAdvancedFilters ? " active" : ""}`}
            onClick={() => setShowAdvancedFilters((current) => !current)}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            Search / Dates
          </button>
        </div>
      </div>

      {showAdvancedFilters ? (
        <form className="tracker-recommendations-filter-card" onSubmit={onApplyFilters}>
          <div className="tracker-recommendations-filters">
            <div className="filter-field tracker-recommendations-search">
              <Search className="filter-icon" aria-hidden="true" />
              <input
                id="recommendation-search"
                className="filter-input has-leading-icon"
                type="text"
                placeholder="Search by beneficiary ID, name, or phone"
                value={draftFilters.search}
                onChange={(event) =>
                  setDraftFilters((current) => ({ ...current, search: event.target.value }))
                }
              />
            </div>

            <div className="filter-field">
              <input
                id="recommendation-from-date"
                aria-label="From date"
                className="filter-input"
                type="date"
                value={draftFilters.fromDate}
                onChange={(event) =>
                  setDraftFilters((current) => ({ ...current, fromDate: event.target.value }))
                }
              />
            </div>

            <div className="filter-field">
              <input
                id="recommendation-to-date"
                aria-label="To date"
                className="filter-input"
                type="date"
                value={draftFilters.toDate}
                onChange={(event) =>
                  setDraftFilters((current) => ({ ...current, toDate: event.target.value }))
                }
              />
            </div>

            <button type="submit" className="btn btn-primary">
              Apply
            </button>
            <button type="button" className="btn tracker-rec-secondary-btn" onClick={onClearFilters}>
              Clear
            </button>
          </div>
        </form>
      ) : null}

      {filtersApplied.length ? (
        <div className="tracker-recommendations-active-filters">
          <strong>Active:</strong>
          {filtersApplied.map((label) => (
            <span key={label}>{label}</span>
          ))}
          <button type="button" className="inline-action" onClick={onClearFilters}>
            Reset
          </button>
        </div>
      ) : null}

      {loading ? <p className="info">Loading recommendations...</p> : null}
      {error ? <p className="error">{error}</p> : null}
      {notice ? (
        <div className="tracker-action-notice" role="status" aria-live="polite">
          <span className="tracker-action-notice-icon" aria-hidden="true">
            <CheckCircle2 size={16} />
          </span>
          <div className="tracker-action-notice-content">
            <strong>Update saved</strong>
            <p>{notice}</p>
          </div>
          <button
            type="button"
            className="tracker-action-notice-dismiss"
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <section className="tracker-recommendations-table-card">
        <div className="table-wrap tracker-recommendations-table-wrap">
          <table className="beneficiary-table tracker-recommendations-table">
            <thead>
              <tr>
                <th>Beneficiary</th>
                <th>Current → Recommended Programme</th>
                <th>Confidence</th>
                <th>Eligibility Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((item) => {
                  const isPending = item.status === "PENDING_REVIEW";
                  return (
                    <tr key={item.recommendationId}>
                      <td>
                        <div className="tracker-recommendations-beneficiary-cell">
                          <span className="tracker-recommendations-avatar" aria-hidden="true">
                            {initialTag(item.beneficiaryName || item.beneficiaryId)}
                          </span>
                          <div>
                            <strong>{item.beneficiaryName || item.beneficiaryId}</strong>
                            <p>{item.beneficiaryId}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="tracker-rec-transition">
                          <span className="tracker-rec-prog-from">
                            {item.currentProgram ? formatProgramLabel(item.currentProgram) : "New"}
                          </span>
                          <ArrowRight size={13} aria-hidden="true" />
                          <span className="tracker-rec-prog-to">
                            {item.recommendedProgram
                              ? formatProgramLabel(item.recommendedProgram)
                              : "-"}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={
                            CONFIDENCE_CHIP_CLASS[item.confidenceCategory] ||
                            "status-chip status-chip-muted"
                          }
                        >
                          {formatStatusLabel(item.confidenceCategory || "NEEDS_REVIEW")}
                        </span>
                      </td>
                      <td>
                        <span className="tracker-rec-reason">
                          {item.reason || item.ruleMatched || "-"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            STATUS_CHIP_CLASS[item.status] || "status-chip status-chip-muted"
                          }
                        >
                          {formatStatusLabel(item.status)}
                        </span>
                      </td>
                      <td className="tracker-recommendations-row-actions">
                        <div className="tracker-rec-inline-actions">
                          {isPending ? (
                            <>
                              <button data-edit-only
                                type="button"
                                className="tracker-rec-approve-btn"
                                onClick={() =>
                                  openDecisionDialog({
                                    recommendationId: item.recommendationId,
                                    status: "APPROVED",
                                    actionLabel: "Approve recommendation",
                                  })
                                }
                              >
                                Approve <Check size={13} aria-hidden="true" />
                              </button>
                              <button data-edit-only
                                type="button"
                                className="tracker-rec-reject-btn"
                                onClick={() =>
                                  openDecisionDialog({
                                    recommendationId: item.recommendationId,
                                    status: "REJECTED",
                                    actionLabel: "Reject recommendation",
                                  })
                                }
                              >
                                Reject <X size={13} aria-hidden="true" />
                              </button>
                            </>
                          ) : null}

                          <Link
                            className="tracker-rec-inspect-btn"
                            to={`/tracker/recommendations/${item.recommendationId}`}
                            state={{ backgroundLocation: location }}
                            title="Inspect recommendation details"
                            aria-label={`Inspect ${item.recommendationId}`}
                          >
                            <Eye size={14} aria-hidden="true" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6}>No recommendations found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <footer className="tracker-beneficiary-pagination">
          <div className="tracker-beneficiary-pagination-left">
            <span>{pageInfoText}</span>
          </div>

          <div className="tracker-beneficiary-pagination-right">
            <label htmlFor="recommendation-page-size">Rows</label>
            <select
              id="recommendation-page-size"
              value={pagination.pageSize}
              onChange={(event) =>
                setPagination({ page: 1, pageSize: Number(event.target.value) || 10 })
              }
            >
              {[10, 20, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="tracker-pagination-btn"
              onClick={() =>
                setPagination((current) => ({ ...current, page: Math.max(1, current.page - 1) }))
              }
              disabled={queueData.pagination.page <= 1}
            >
              Prev
            </button>
            <span className="tracker-pagination-current">
              {queueData.pagination.page} / {queueData.pagination.totalPages}
            </span>
            <button
              type="button"
              className="tracker-pagination-btn"
              onClick={() =>
                setPagination((current) => ({
                  ...current,
                  page: Math.min(queueData.pagination.totalPages, current.page + 1),
                }))
              }
              disabled={queueData.pagination.page >= queueData.pagination.totalPages}
            >
              Next
            </button>
          </div>
        </footer>
      </section>

      {decisionDialog.open ? (
        <div
          className="tracker-decision-modal-backdrop"
          role="presentation"
          onClick={closeDecisionDialog}
        >
          <div
            className="tracker-decision-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tracker-decision-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="tracker-decision-modal-title">{decisionDialog.actionLabel}</h3>
            <p>Add reason for this decision:</p>
            <textarea
              className="tracker-decision-modal-textarea"
              value={decisionDialog.reason}
              onChange={(event) =>
                setDecisionDialog((current) => ({ ...current, reason: event.target.value }))
              }
              rows={4}
              placeholder="Type your reason"
            />
            <div className="tracker-decision-modal-actions">
              <button type="button" className="secondary-button" onClick={closeDecisionDialog}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={confirmDecisionDialog}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default TrackerRecommendationsPage;
