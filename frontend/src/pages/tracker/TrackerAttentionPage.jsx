import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleAlert,
  CircleDot,
  Clock3,
  Download,
  FileText,
  Layers,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  UserRound,
  Workflow,
  X,
} from "lucide-react";
import { PROGRAM_CODE_LIST, formatProgramLabel } from "../../config/constants";
import {
  exportTrackerAlerts,
  getTrackerAttentionCentre,
  updateTrackerAlertStatus,
} from "../../services/trackerService";
import { formatStatusLabel } from "./trackerUtils";

const ATTENTION_REFERENCE_MODE = false;

const REFERENCE_ALERT_ROWS = [
  {
    alertId: "ALT-REF-1001",
    beneficiaryId: "SYSTEM",
    beneficiaryName: "System",
    beneficiaryPhone: "",
    type: "INTEGRATION_OUT_OF_SYNC",
    typeLabel: "Integration issue",
    detail: "Sync requires intervention",
    severity: "HIGH",
    status: "OPEN",
    message: "Tracker processing failed for event EVT-DEMO-1",
    programCode: "",
    createdAt: "2026-11-27T10:01:00.000Z",
    updatedAt: "2026-11-27T10:01:00.000Z",
  },
  {
    alertId: "ALT-REF-1002",
    beneficiaryId: "BEN-20003",
    beneficiaryName: "Student3 Demo",
    beneficiaryPhone: "",
    type: "NEXT_PROGRAMME_ELIGIBLE",
    typeLabel: "Next programme eligible",
    detail: "Eligible for next programme",
    severity: "LOW",
    status: "OPEN",
    message: "Eligible for SKILL_DEVELOPMENT",
    programCode: "SKILL_DEVELOPMENT",
    createdAt: "2026-11-27T03:12:00.000Z",
    updatedAt: "2026-11-27T03:12:00.000Z",
  },
  {
    alertId: "ALT-REF-1003",
    beneficiaryId: "SYSTEM",
    beneficiaryName: "System",
    beneficiaryPhone: "",
    type: "WEBHOOK_FAILED",
    typeLabel: "Integration issue",
    detail: "Webhook processing issue",
    severity: "HIGH",
    status: "OPEN",
    message: "Webhook delivery failed for event EVT-DEMO-2",
    programCode: "",
    createdAt: "2026-11-27T00:31:00.000Z",
    updatedAt: "2026-11-27T00:31:00.000Z",
  },
];

const INITIAL_DATA = {
  summary: {
    totalOpen: 0,
    highSeverity: 0,
    overdue: 0,
    noUpdate30: 0,
    missingInfo: 0,
    openTrend: 0,
    highTrend: 0,
    overdueTrend: 0,
  },
  queues: { all: 0, high: 0, medium: 0, low: 0, resolved: 0 },
  typeBreakdown: [],
  filterOptions: {
    programs: [],
    types: [],
    severities: [],
    statuses: [],
    queueOptions: [],
  },
  pagination: { page: 1, pageSize: 10, totalRows: 0, totalPages: 1 },
  rows: [],
};

const ALERT_TYPE_LABELS = {
  NO_PROGRESS_UPDATE: "No update for 30+ days",
  PROGRAMME_OVERDUE: "Programme overdue",
  POSSIBLE_DUPLICATE: "Possible duplicate",
  NEXT_PROGRAMME_ELIGIBLE: "Next programme eligible",
  MISSING_DATA: "Missing information",
  WEBHOOK_FAILED: "Integration issue",
  INTEGRATION_OUT_OF_SYNC: "Integration issue",
};

const ALERT_DETAIL_BY_TYPE = {
  NO_PROGRESS_UPDATE: "No activity recorded",
  PROGRAMME_OVERDUE: "Expected completion date passed",
  POSSIBLE_DUPLICATE: "Potential duplicate profile",
  NEXT_PROGRAMME_ELIGIBLE: "Eligible for next programme",
  MISSING_DATA: "Key details incomplete",
  WEBHOOK_FAILED: "Webhook processing issue",
  INTEGRATION_OUT_OF_SYNC: "Sync requires intervention",
};

const QUEUE_TABS = [
  { key: "ALL", label: "All" },
  { key: "HIGH", label: "High" },
  { key: "MEDIUM", label: "Medium" },
  { key: "LOW", label: "Low" },
  { key: "RESOLVED", label: "Resolved" },
];

const TYPE_LEGEND_COLORS = {
  NO_PROGRESS_UPDATE: "#fb7185",
  PROGRAMME_OVERDUE: "#f59e0b",
  MISSING_DATA: "#8b5cf6",
  INTEGRATION_ISSUE: "#0ea5e9",
  OTHER: "#94a3b8",
  INTEGRATION_OUT_OF_SYNC: "#0ea5e9",
  WEBHOOK_FAILED: "#0ea5e9",
  POSSIBLE_DUPLICATE: "#6366f1",
  NEXT_PROGRAMME_ELIGIBLE: "#10b981",
};

const STATUS_CHIP_CLASS = {
  OPEN: "tracker-attention-status-chip open",
  ACKNOWLEDGED: "tracker-attention-status-chip acknowledged",
  RESOLVED: "tracker-attention-status-chip resolved",
};

const SEVERITY_CHIP_CLASS = {
  HIGH: "tracker-attention-severity-chip high",
  MEDIUM: "tracker-attention-severity-chip medium",
  LOW: "tracker-attention-severity-chip low",
};

const formatAlertType = (type = "") => ALERT_TYPE_LABELS[String(type).toUpperCase()] || "Other";
const formatAlertDetail = (item = {}) =>
  item.message || ALERT_DETAIL_BY_TYPE[String(item.type || "").toUpperCase()] || item.detail || "Needs review";

const formatDateCell = (value) => {
  if (!value) {
    return ["-", "-"];
  }

  const date = new Date(value);
  return [
    date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
  ];
};

const buildParams = ({ filters, queueTab, pagination, sortKey }) => ({
  ...(filters.search ? { search: filters.search.trim() } : {}),
  ...(filters.type ? { type: filters.type } : {}),
  ...(filters.severity ? { severity: filters.severity } : {}),
  ...(filters.status ? { status: filters.status } : {}),
  ...(filters.programCode ? { programCode: filters.programCode } : {}),
  ...(filters.fromDate ? { fromDate: filters.fromDate } : {}),
  ...(filters.toDate ? { toDate: filters.toDate } : {}),
  queue: queueTab,
  sortBy: "createdAt",
  sortOrder: sortKey,
  page: pagination.page,
  pageSize: pagination.pageSize,
});

const applyReferenceQueueFilter = (rows = [], queue = "ALL") => {
  const normalized = String(queue || "ALL").toUpperCase();
  if (normalized === "HIGH") {
    return rows.filter((item) => item.severity === "HIGH" && item.status !== "RESOLVED");
  }
  if (normalized === "MEDIUM") {
    return rows.filter((item) => item.severity === "MEDIUM" && item.status !== "RESOLVED");
  }
  if (normalized === "LOW") {
    return rows.filter((item) => item.severity === "LOW" && item.status !== "RESOLVED");
  }
  if (normalized === "RESOLVED") {
    return rows.filter((item) => item.status === "RESOLVED");
  }
  return rows.filter((item) => item.status !== "RESOLVED");
};

const buildReferenceAttentionData = ({ sourceRows = [], filters = {}, queue = "ALL", page = 1, pageSize = 10, sortOrder = "desc" }) => {
  const fromDate = filters.fromDate ? new Date(`${filters.fromDate}T00:00:00.000Z`) : null;
  const toDate = filters.toDate ? new Date(`${filters.toDate}T23:59:59.999Z`) : null;

  const searchedRows = sourceRows.filter((item) => {
    const search = String(filters.search || "").trim().toLowerCase();
    const haystack = [
      item.alertId,
      item.beneficiaryId,
      item.beneficiaryName,
      item.type,
      item.typeLabel,
      item.detail,
      item.programCode,
      item.message,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    if (search && !haystack.includes(search)) {
      return false;
    }

    if (filters.type && item.type !== filters.type) {
      return false;
    }

    if (filters.severity && item.severity !== filters.severity) {
      return false;
    }

    if (filters.status && item.status !== filters.status) {
      return false;
    }

    if (filters.programCode && item.programCode !== filters.programCode) {
      return false;
    }

    const createdAt = new Date(item.createdAt);
    if (fromDate && createdAt < fromDate) {
      return false;
    }

    if (toDate && createdAt > toDate) {
      return false;
    }

    return true;
  });

  const sortedRows = [...searchedRows].sort((a, b) => {
    const left = new Date(a.createdAt).getTime();
    const right = new Date(b.createdAt).getTime();
    return sortOrder === "asc" ? left - right : right - left;
  });

  const baseOpenRows = sortedRows.filter((item) => item.status !== "RESOLVED");
  const baseResolvedRows = sortedRows.filter((item) => item.status === "RESOLVED");
  const queueRows = applyReferenceQueueFilter(sortedRows, queue);

  const totalRows = queueRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const boundedPage = Math.min(Math.max(1, page), totalPages);
  const start = (boundedPage - 1) * pageSize;
  const rows = queueRows.slice(start, start + pageSize);

  const currentOpenRows = queueRows.filter((item) => item.status !== "RESOLVED");

  return {
    summary: {
      totalOpen: currentOpenRows.length,
      highSeverity: currentOpenRows.filter((item) => item.severity === "HIGH").length,
      overdue: currentOpenRows.filter((item) => item.type === "PROGRAMME_OVERDUE").length,
      noUpdate30: currentOpenRows.filter((item) => item.type === "NO_PROGRESS_UPDATE").length,
      missingInfo: currentOpenRows.filter((item) => item.type === "MISSING_DATA").length,
      openTrend: 100,
      highTrend: 100,
      overdueTrend: 0,
    },
    queues: {
      all: baseOpenRows.length,
      high: baseOpenRows.filter((item) => item.severity === "HIGH").length,
      medium: baseOpenRows.filter((item) => item.severity === "MEDIUM").length,
      low: baseOpenRows.filter((item) => item.severity === "LOW").length,
      resolved: baseResolvedRows.length,
    },
    typeBreakdown: [
      {
        type: "NO_PROGRESS_UPDATE",
        label: "No update for 30+ days",
        count: baseOpenRows.filter((item) => item.type === "NO_PROGRESS_UPDATE").length,
      },
      {
        type: "PROGRAMME_OVERDUE",
        label: "Programme overdue",
        count: baseOpenRows.filter((item) => item.type === "PROGRAMME_OVERDUE").length,
      },
      {
        type: "MISSING_DATA",
        label: "Missing information",
        count: baseOpenRows.filter((item) => item.type === "MISSING_DATA").length,
      },
      {
        type: "INTEGRATION_ISSUE",
        label: "Integration issue",
        count: baseOpenRows.filter((item) => ["INTEGRATION_OUT_OF_SYNC", "WEBHOOK_FAILED"].includes(item.type)).length,
      },
      {
        type: "OTHER",
        label: "Other",
        count: baseOpenRows.filter((item) => !["NO_PROGRESS_UPDATE", "PROGRAMME_OVERDUE", "MISSING_DATA", "INTEGRATION_OUT_OF_SYNC", "WEBHOOK_FAILED"].includes(item.type)).length,
      },
    ],
    filterOptions: {
      programs: PROGRAM_CODE_LIST,
      types: [
        "NO_PROGRESS_UPDATE",
        "PROGRAMME_OVERDUE",
        "POSSIBLE_DUPLICATE",
        "NEXT_PROGRAMME_ELIGIBLE",
        "MISSING_DATA",
        "WEBHOOK_FAILED",
        "INTEGRATION_OUT_OF_SYNC",
      ],
      severities: ["LOW", "MEDIUM", "HIGH"],
      statuses: ["OPEN", "ACKNOWLEDGED", "RESOLVED"],
      queueOptions: ["ALL", "HIGH", "MEDIUM", "LOW", "RESOLVED"],
    },
    pagination: {
      page: boundedPage,
      pageSize,
      totalRows,
      totalPages,
    },
    rows,
  };
};

const getInitials = (text = "") => {
  const parts = String(text || "S")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
};

const toDateInputValue = (value) => {
  const date = new Date(value);
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${date.getUTCFullYear()}-${month}-${day}`;
};

const getDefaultDateRange = () => {
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 0, 0, 0, 0));

  return {
    fromDate: toDateInputValue(from),
    toDate: toDateInputValue(to),
  };
};

const DEFAULT_DATE_RANGE = getDefaultDateRange();

function TrackerAttentionPage() {
  const location = useLocation();
  const prefilledBeneficiaryId = String(location.state?.beneficiaryId || "")
    .trim()
    .toUpperCase();
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [draftFilters, setDraftFilters] = useState({
    search: prefilledBeneficiaryId,
    type: "",
    severity: "",
    status: "",
    programCode: "",
    fromDate: DEFAULT_DATE_RANGE.fromDate,
    toDate: DEFAULT_DATE_RANGE.toDate,
  });
  const [appliedFilters, setAppliedFilters] = useState({
    search: prefilledBeneficiaryId,
    type: "",
    severity: "",
    status: "",
    programCode: "",
    fromDate: DEFAULT_DATE_RANGE.fromDate,
    toDate: DEFAULT_DATE_RANGE.toDate,
  });
  const [queueTab, setQueueTab] = useState("ALL");
  const [sortKey, setSortKey] = useState("desc");
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10 });
  const [attentionData, setAttentionData] = useState(INITIAL_DATA);
  const [rows, setRows] = useState([]);
  const [referenceRows, setReferenceRows] = useState(REFERENCE_ALERT_ROWS);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const hasBeneficiaryPrefilter =
    prefilledBeneficiaryId &&
    String(appliedFilters.search || "").trim().toUpperCase() === prefilledBeneficiaryId;

  const loadAttention = async ({
    activeFilters = appliedFilters,
    activeQueue = queueTab,
    activePagination = pagination,
    activeSort = sortKey,
  } = {}) => {
    try {
      setLoading(true);
      if (ATTENTION_REFERENCE_MODE) {
        const referenceData = buildReferenceAttentionData({
          sourceRows: referenceRows,
          filters: activeFilters,
          queue: activeQueue,
          page: activePagination.page,
          pageSize: activePagination.pageSize,
          sortOrder: activeSort,
        });

        setAttentionData(referenceData);
        setRows(referenceData.rows || []);
        setPagination({
          page: referenceData.pagination?.page || activePagination.page,
          pageSize: referenceData.pagination?.pageSize || activePagination.pageSize,
        });
        setError("");
        return;
      }

      const data = await getTrackerAttentionCentre(
        buildParams({
          filters: activeFilters,
          queueTab: activeQueue,
          pagination: activePagination,
          sortKey: activeSort,
        }),
      );
      setAttentionData(data);
      setRows(data.rows || []);
      setPagination({
        page: data.pagination?.page || activePagination.page,
        pageSize: data.pagination?.pageSize || activePagination.pageSize,
      });
      setError("");
    } catch (apiError) {
      setError("Unable to load alerts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttention({
      activeFilters: appliedFilters,
      activeQueue: queueTab,
      activePagination: pagination,
      activeSort: sortKey,
    });
  }, [appliedFilters, queueTab, pagination.page, pagination.pageSize, sortKey, referenceRows]);

  const updateImmediateFilter = (field, value) => {
    setDraftFilters((current) => ({ ...current, [field]: value }));
    setAppliedFilters((current) => ({ ...current, [field]: value }));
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
      type: "",
      severity: "",
      status: "",
      programCode: "",
      fromDate: DEFAULT_DATE_RANGE.fromDate,
      toDate: DEFAULT_DATE_RANGE.toDate,
    };

    setDraftFilters(cleared);
    setAppliedFilters(cleared);
    setQueueTab("ALL");
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const onStatusUpdate = async (alertId, status) => {
    try {
      setUpdatingId(alertId);
      if (ATTENTION_REFERENCE_MODE) {
        setReferenceRows((current) =>
          current.map((item) => (item.alertId === alertId ? { ...item, status } : item)),
        );
        setNotice(`Alert ${alertId} updated to ${formatStatusLabel(status)}`);
        return;
      }

      await updateTrackerAlertStatus(alertId, { status });
      setNotice(`Alert ${alertId} updated to ${formatStatusLabel(status)}`);
      await loadAttention({
        activeFilters: appliedFilters,
        activeQueue: queueTab,
        activePagination: pagination,
        activeSort: sortKey,
      });
    } catch (apiError) {
      setError("Unable to update alert status");
    } finally {
      setUpdatingId("");
    }
  };

  const onExport = async () => {
    try {
      setExporting(true);
      if (ATTENTION_REFERENCE_MODE) {
        const exportData = buildReferenceAttentionData({
          sourceRows: referenceRows,
          filters: appliedFilters,
          queue: queueTab,
          page: 1,
          pageSize: 10000,
          sortOrder: sortKey,
        });
        const header = [
          "Alert ID",
          "Beneficiary ID",
          "Beneficiary Name",
          "Alert Type",
          "Programme",
          "Severity",
          "Status",
          "Message",
          "Created At",
        ];
        const lines = exportData.rows.map((item) => [
          item.alertId,
          item.beneficiaryId,
          item.beneficiaryName,
          item.typeLabel || formatAlertType(item.type),
          item.programCode,
          item.severity,
          item.status,
          item.message,
          item.createdAt,
        ]);
        const csv = [header, ...lines]
          .map((row) => row.map((cell) => String(cell ?? "")).join(","))
          .join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = window.URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `tracker-attention-${Date.now()}.csv`;
        anchor.click();
        window.URL.revokeObjectURL(url);
        return;
      }

      const blob = await exportTrackerAlerts(
        buildParams({
          filters: appliedFilters,
          queueTab,
          pagination: { page: 1, pageSize: 10000 },
          sortKey,
        }),
      );
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `tracker-attention-${Date.now()}.csv`;
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch (apiError) {
      setError("Unable to export alerts right now");
    } finally {
      setExporting(false);
    }
  };

  const tabCounts = useMemo(
    () => ({
      ALL: attentionData.queues.all || 0,
      HIGH: attentionData.queues.high || 0,
      MEDIUM: attentionData.queues.medium || 0,
      LOW: attentionData.queues.low || 0,
      RESOLVED: attentionData.queues.resolved || 0,
    }),
    [attentionData.queues],
  );

  const donutStyle = useMemo(() => {
    const slices = (attentionData.typeBreakdown || []).filter((item) => item.count > 0);
    const total = slices.reduce((sum, item) => sum + item.count, 0);

    if (!total) {
      return { background: "conic-gradient(#e7eef4 0deg 360deg)" };
    }

    let degreeStart = 0;
    const segments = slices.map((item) => {
      const portion = (item.count / total) * 360;
      const degreeEnd = degreeStart + portion;
      const color = TYPE_LEGEND_COLORS[item.type] || "#94a3b8";
      const segment = `${color} ${degreeStart}deg ${degreeEnd}deg`;
      degreeStart = degreeEnd;
      return segment;
    });

    return { background: `conic-gradient(${segments.join(", ")})` };
  }, [attentionData.typeBreakdown]);

  const pageInfoText = useMemo(() => {
    const total = attentionData.pagination.totalRows || 0;
    if (!total) {
      return "Showing 0 of 0 alerts";
    }

    const start = (attentionData.pagination.page - 1) * attentionData.pagination.pageSize + 1;
    const end = Math.min(total, start + rows.length - 1);
    return `Showing ${start}-${end} of ${total} alerts`;
  }, [attentionData.pagination.page, attentionData.pagination.pageSize, attentionData.pagination.totalRows, rows.length]);

  const summaryCards = [
    {
      key: "open",
      title: "Total Open",
      value: attentionData.summary.totalOpen,
      icon: AlertTriangle,
      tone: "open",
    },
    {
      key: "high",
      title: "High Severity",
      value: attentionData.summary.highSeverity,
      icon: ShieldAlert,
      tone: "high",
    },
    {
      key: "overdue",
      title: "Overdue",
      value: attentionData.summary.overdue,
      icon: Clock3,
      tone: "overdue",
    },
    {
      key: "noUpdate",
      title: "Stale 30+ Days",
      value: attentionData.summary.noUpdate30,
      icon: CalendarDays,
      tone: "noupdate",
    },
    {
      key: "missing",
      title: "Missing Info",
      value: attentionData.summary.missingInfo,
      icon: CircleAlert,
      tone: "missing",
    },
  ];

  const hasNonDefaultFilters =
    Boolean(appliedFilters.search) ||
    Boolean(appliedFilters.type) ||
    Boolean(appliedFilters.severity) ||
    Boolean(appliedFilters.status) ||
    Boolean(appliedFilters.programCode) ||
    queueTab !== "ALL" ||
    appliedFilters.fromDate !== DEFAULT_DATE_RANGE.fromDate ||
    appliedFilters.toDate !== DEFAULT_DATE_RANGE.toDate;

  const filterByLegendType = (legendType) => {
    const resolvedType = legendType === "INTEGRATION_ISSUE" ? "INTEGRATION_OUT_OF_SYNC" : legendType === "OTHER" ? "" : legendType;
    updateImmediateFilter("type", appliedFilters.type === resolvedType ? "" : resolvedType);
  };

  return (
    <section className="tracker-attention-page">
      <header className="page-header tracker-attention-header">
        <div>
          <h2>Attention Centre</h2>
          <p>Prioritise beneficiary risks, overdue milestones, and integration sync issues</p>
        </div>

        <button
          type="button"
          className="btn tracker-attention-export-btn"
          onClick={onExport}
          disabled={loading || exporting}
        >
          <Download size={16} aria-hidden="true" />
          <span>{exporting ? "Exporting..." : "Export Alerts"}</span>
        </button>
      </header>

      {hasBeneficiaryPrefilter ? (
        <div className="tracker-prefilter-badge" role="status" aria-live="polite">
          <strong>Filtered to beneficiary</strong>
          <span>{prefilledBeneficiaryId}</span>
        </div>
      ) : null}

      <section className="tracker-attention-summary-grid" aria-label="Attention summary">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.key} className={`tracker-attention-summary-card ${card.tone}`}>
              <div className="tracker-attention-summary-head">
                <p>{card.title}</p>
                <span className="tracker-attention-summary-icon" aria-hidden="true">
                  <Icon size={15} />
                </span>
              </div>
              <strong>{card.value}</strong>
            </article>
          );
        })}
      </section>

      <form className="tracker-attention-toolbar-card" onSubmit={onApplyFilters}>
        <div className="tracker-attention-toolbar-row">
          <div className="tracker-attention-tabs" role="tablist" aria-label="Alert queues">
            {QUEUE_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={queueTab === tab.key}
                className={queueTab === tab.key ? "tracker-attention-tab is-active" : "tracker-attention-tab"}
                onClick={() => {
                  setQueueTab(tab.key);
                  setPagination((current) => ({ ...current, page: 1 }));
                }}
              >
                <span>{tab.label}</span>
                <span className="tracker-attention-tab-count">{tabCounts[tab.key] || 0}</span>
              </button>
            ))}
          </div>

          <div className="tracker-attention-controls-right">
            <div className="tracker-attention-control tracker-attention-control-search">
              <Search className="tracker-attention-control-icon" size={14} aria-hidden="true" />
              <input
                type="text"
                aria-label="Search alerts"
                placeholder="Search ID, name, keyword..."
                value={draftFilters.search}
                onChange={(event) =>
                  setDraftFilters((current) => ({ ...current, search: event.target.value }))
                }
              />
            </div>

            <div className="tracker-attention-control">
              <CircleAlert className="tracker-attention-control-icon" size={14} aria-hidden="true" />
              <select
                aria-label="Filter by alert type"
                value={draftFilters.type}
                onChange={(event) => updateImmediateFilter("type", event.target.value)}
              >
                <option value="">All alert types</option>
                {(attentionData.filterOptions.types.length
                  ? attentionData.filterOptions.types
                  : Object.keys(ALERT_TYPE_LABELS)
                ).map((type) => (
                  <option key={type} value={type}>
                    {formatAlertType(type)}
                  </option>
                ))}
              </select>
            </div>

            <div className="tracker-attention-control">
              <Layers className="tracker-attention-control-icon" size={14} aria-hidden="true" />
              <select
                aria-label="Filter by programme"
                value={draftFilters.programCode}
                onChange={(event) => updateImmediateFilter("programCode", event.target.value)}
              >
                <option value="">All programmes</option>
                {(attentionData.filterOptions.programs.length
                  ? attentionData.filterOptions.programs
                  : PROGRAM_CODE_LIST
                ).map((programCode) => (
                  <option key={programCode} value={programCode}>
                    {formatProgramLabel(programCode)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className={`tracker-attention-more-btn ${showAdvancedFilters ? "is-active" : ""}`}
              onClick={() => setShowAdvancedFilters((current) => !current)}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>Filters</span>
            </button>

            {hasNonDefaultFilters ? (
              <button
                type="button"
                className="tracker-attention-reset-btn"
                onClick={onClearFilters}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Reset</span>
              </button>
            ) : null}
          </div>
        </div>

        {showAdvancedFilters ? (
          <div className="tracker-attention-advanced-row">
            <div className="tracker-attention-control">
              <AlertTriangle className="tracker-attention-control-icon" size={14} aria-hidden="true" />
              <select
                aria-label="Filter by severity"
                value={draftFilters.severity}
                onChange={(event) => updateImmediateFilter("severity", event.target.value)}
              >
                <option value="">All severities</option>
                {(attentionData.filterOptions.severities.length
                  ? attentionData.filterOptions.severities
                  : ["LOW", "MEDIUM", "HIGH"]
                ).map((severity) => (
                  <option key={severity} value={severity}>
                    {formatStatusLabel(severity)}
                  </option>
                ))}
              </select>
            </div>

            <div className="tracker-attention-control">
              <CircleDot className="tracker-attention-control-icon" size={14} aria-hidden="true" />
              <select
                aria-label="Filter by status"
                value={draftFilters.status}
                onChange={(event) => updateImmediateFilter("status", event.target.value)}
              >
                <option value="">All statuses</option>
                {(attentionData.filterOptions.statuses.length
                  ? attentionData.filterOptions.statuses
                  : ["OPEN", "ACKNOWLEDGED", "RESOLVED"]
                ).map((status) => (
                  <option key={status} value={status}>
                    {formatStatusLabel(status)}
                  </option>
                ))}
              </select>
            </div>

            <div className="tracker-attention-date-pair">
              <input
                aria-label="From date"
                type="date"
                value={draftFilters.fromDate}
                onChange={(event) =>
                  setDraftFilters((current) => ({ ...current, fromDate: event.target.value }))
                }
              />
              <input
                aria-label="To date"
                type="date"
                value={draftFilters.toDate}
                onChange={(event) =>
                  setDraftFilters((current) => ({ ...current, toDate: event.target.value }))
                }
              />
            </div>

            <select
              className="tracker-attention-sort-select"
              aria-label="Sort alerts"
              value={sortKey}
              onChange={(event) => {
                setSortKey(event.target.value);
                setPagination((current) => ({ ...current, page: 1 }));
              }}
            >
              <option value="desc">Newest first</option>
              <option value="asc">Oldest first</option>
            </select>

            <button type="submit" className="btn btn-primary tracker-attention-apply-btn">
              Apply
            </button>
          </div>
        ) : null}
      </form>

      {error ? <p className="error">{error}</p> : null}
      {notice ? (
        <div className="tracker-attention-notice" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss notice">
            <X size={14} />
          </button>
        </div>
      ) : null}

      <section className="tracker-attention-main-grid">
        <div className="tracker-attention-queue-col">
          {loading ? (
            <div className="tracker-attention-empty-card">
              <p className="info">Loading alerts...</p>
            </div>
          ) : rows.length ? (
            <div className="tracker-attention-alert-list">
              {rows.map((item) => {
                const [dateText, timeText] = formatDateCell(item.createdAt);
                const isSystem = !item.beneficiaryId || item.beneficiaryId === "SYSTEM";
                const severityClass = String(item.severity || "LOW").toLowerCase();
                const isResolved = item.status === "RESOLVED";
                const isAcknowledged = item.status === "ACKNOWLEDGED";
                const isBusy = updatingId === item.alertId;

                return (
                  <article
                    key={item.alertId}
                    className={`tracker-attention-alert-card severity-${severityClass} ${isResolved ? "is-resolved" : ""}`}
                  >
                    <div className="tracker-attention-alert-left">
                      <span
                        className={`tracker-attention-avatar severity-${severityClass} ${isSystem ? "is-system" : ""}`}
                        aria-hidden="true"
                      >
                        {isSystem ? (
                          <Workflow size={17} />
                        ) : (
                          getInitials(item.beneficiaryName || item.beneficiaryId || "S")
                        )}
                      </span>

                      <div className="tracker-attention-alert-body">
                        <div className="tracker-attention-alert-identity">
                          <strong>{item.beneficiaryName || item.beneficiaryId || "System"}</strong>
                          <span>({item.beneficiaryId || "SYSTEM"})</span>
                          {item.programCode ? (
                            <span className="tracker-attention-programme-pill">
                              {formatProgramLabel(item.programCode)}
                            </span>
                          ) : null}
                        </div>

                        <h3 className="tracker-attention-alert-title">
                          {item.typeLabel || formatAlertType(item.type)}
                        </h3>
                        <p className="tracker-attention-alert-detail">{formatAlertDetail(item)}</p>

                        <div className="tracker-attention-alert-chips">
                          <span className={SEVERITY_CHIP_CLASS[item.severity] || "tracker-attention-severity-chip low"}>
                            {formatStatusLabel(item.severity)}
                          </span>
                          <span className={STATUS_CHIP_CLASS[item.status] || "tracker-attention-status-chip open"}>
                            {formatStatusLabel(item.status)}
                          </span>
                          <span className="tracker-attention-id-meta">{item.alertId}</span>
                        </div>
                      </div>
                    </div>

                    <div className="tracker-attention-alert-right">
                      <div className="tracker-attention-date-meta">
                        <span>{dateText}</span>
                        <small>{timeText}</small>
                      </div>

                      <div className="tracker-attention-inline-actions">
                        <button data-edit-only
                          type="button"
                          className="btn tracker-attention-btn-ack"
                          onClick={() => onStatusUpdate(item.alertId, "ACKNOWLEDGED")}
                          disabled={isResolved || isAcknowledged || isBusy}
                        >
                          <FileText size={13} aria-hidden="true" />
                          <span>{isAcknowledged ? "Acknowledged" : "Acknowledge"}</span>
                        </button>

                        <button data-edit-only
                          type="button"
                          className="btn tracker-attention-btn-resolve"
                          onClick={() => onStatusUpdate(item.alertId, "RESOLVED")}
                          disabled={isResolved || isBusy}
                        >
                          <Check size={13} aria-hidden="true" />
                          <span>{isResolved ? "Resolved" : "Resolve"}</span>
                        </button>

                        {!isSystem ? (
                          <Link
                            className="btn tracker-attention-btn-profile"
                            to={`/tracker/beneficiaries/${item.beneficiaryId}`}
                            state={{ backgroundLocation: location }}
                          >
                            <span>Profile</span>
                            <ArrowRight size={13} aria-hidden="true" />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="tracker-attention-empty-card">
              <p className="empty-state">No alerts found for selected filters</p>
            </div>
          )}

          <footer className="tracker-attention-pagination">
            <span>{pageInfoText}</span>
            <div className="tracker-beneficiary-pagination-right">
              <label htmlFor="attention-page-size">Rows</label>
              <select
                id="attention-page-size"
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
                disabled={attentionData.pagination.page <= 1}
              >
                Prev
              </button>
              <span className="tracker-pagination-current">
                {attentionData.pagination.page} / {attentionData.pagination.totalPages}
              </span>
              <button
                type="button"
                className="tracker-pagination-btn"
                onClick={() =>
                  setPagination((current) => ({
                    ...current,
                    page: Math.min(attentionData.pagination.totalPages, current.page + 1),
                  }))
                }
                disabled={attentionData.pagination.page >= attentionData.pagination.totalPages}
              >
                Next
              </button>
            </div>
          </footer>
        </div>

        <aside className="tracker-attention-sidebar">
          <article className="tracker-attention-side-card">
            <h3>Alerts by Type</h3>
            <div className="tracker-attention-donut-wrap">
              <div className="tracker-attention-donut" style={donutStyle} aria-hidden="true">
                <div>
                  <strong>{attentionData.summary.totalOpen}</strong>
                  <span>Open</span>
                </div>
              </div>
              <ul className="tracker-attention-type-list">
                {(attentionData.typeBreakdown || []).map((item) => (
                  <li key={item.type}>
                    <button
                      type="button"
                      className="tracker-attention-type-filter-btn"
                      onClick={() => filterByLegendType(item.type)}
                    >
                      <span
                        className="tracker-attention-type-dot"
                        style={{ backgroundColor: TYPE_LEGEND_COLORS[item.type] || "#94a3b8" }}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                      <strong>{item.count}</strong>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </article>

          <article className="tracker-attention-side-card">
            <h3>Quick Triage</h3>
            <div className="tracker-attention-triage-chips">
              <button
                type="button"
                className={appliedFilters.type === "INTEGRATION_OUT_OF_SYNC" ? "is-active" : ""}
                onClick={() =>
                  updateImmediateFilter(
                    "type",
                    appliedFilters.type === "INTEGRATION_OUT_OF_SYNC" ? "" : "INTEGRATION_OUT_OF_SYNC",
                  )
                }
              >
                <BellRing size={13} aria-hidden="true" />
                <span>Integration Issues</span>
              </button>
              <button
                type="button"
                className={queueTab === "HIGH" ? "is-active" : ""}
                onClick={() => {
                  setQueueTab((current) => (current === "HIGH" ? "ALL" : "HIGH"));
                  setPagination((current) => ({ ...current, page: 1 }));
                }}
              >
                <ShieldAlert size={13} aria-hidden="true" />
                <span>High Priority</span>
              </button>
              <button
                type="button"
                className={appliedFilters.type === "PROGRAMME_OVERDUE" ? "is-active" : ""}
                onClick={() =>
                  updateImmediateFilter(
                    "type",
                    appliedFilters.type === "PROGRAMME_OVERDUE" ? "" : "PROGRAMME_OVERDUE",
                  )
                }
              >
                <Clock3 size={13} aria-hidden="true" />
                <span>Programme Overdue</span>
              </button>
              <button
                type="button"
                className={queueTab === "RESOLVED" ? "is-active" : ""}
                onClick={() => {
                  setQueueTab((current) => (current === "RESOLVED" ? "ALL" : "RESOLVED"));
                  setPagination((current) => ({ ...current, page: 1 }));
                }}
              >
                <CheckCircle2 size={13} aria-hidden="true" />
                <span>Resolved History</span>
              </button>
              <button
                type="button"
                className={appliedFilters.search === "BEN-" ? "is-active" : ""}
                onClick={() => updateImmediateFilter("search", appliedFilters.search === "BEN-" ? "" : "BEN-")}
              >
                <UserRound size={13} aria-hidden="true" />
                <span>Beneficiaries Only</span>
              </button>
            </div>
          </article>
        </aside>
      </section>
    </section>
  );
}

export default TrackerAttentionPage;
