import { Link } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  RotateCcw,
  Send,
  Users,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ENROLLMENT_STATUSES,
  PROGRAM_CODE_LIST,
  formatProgramLabel,
} from "../config/constants";
import {
  exportTrackerDashboard,
  getTrackerDashboard,
} from "../services/trackerService";

const formatStatusLabel = (value = "") => {
  if (!value) {
    return "-";
  }

  return String(value)
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const toDateTime = (value) => {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const toDateLabel = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const toMonthShortLabel = (value = "") => {
  if (!value) {
    return "-";
  }

  const [yearText, monthText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);

  if (!year || !month) {
    return value;
  }

  const date = new Date(Date.UTC(year, month - 1, 1));
  return date.toLocaleString("en-IN", { month: "short" });
};

const buildApiParams = (filters = {}) => ({
  ...(filters.fromDate ? { fromDate: filters.fromDate } : {}),
  ...(filters.toDate ? { toDate: filters.toDate } : {}),
  ...(filters.programCode ? { programCode: filters.programCode } : {}),
  ...(filters.status ? { status: filters.status } : {}),
  ...(filters.location ? { location: filters.location } : {}),
});

const STATUS_COLORS = [
  "#004d3b",
  "#007a55",
  "#18b47f",
  "#68cfab",
  "#a9e5cf",
  "#2374d8",
  "#6e4dd6",
  "#b7791f",
  "#94a3b8",
];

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

const initialFilters = () => ({
  fromDate: "",
  toDate: "",
  programCode: "",
  status: "",
  location: "",
});

const INITIAL_DASHBOARD = {
  dateRange: { fromDate: "", toDate: "" },
  summaryTrends: {},
  filterOptions: { programs: [], statuses: [], locations: [] },
  totalBeneficiaries: 0,
  activeBeneficiaries: 0,
  inProgressBeneficiaries: 0,
  completedPrograms: 0,
  completionRate: 0,
  eligibleForNextProgram: 0,
  beneficiariesRequiringAttention: 0,
  beneficiariesByProgram: [],
  beneficiariesByStatus: [],
  monthlyEnrollments: [],
  programmeCompletionRates: [],
  movementBetweenPrograms: [],
  recentUpdates: [],
};

const trendLabel = (value) => {
  if (value > 0) {
    return `+${value}%`;
  }

  return `${value}%`;
};

function UnifiedTrackerDashboardPage() {
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [data, setData] = useState(INITIAL_DASHBOARD);
  const [programmeMetricMode, setProgrammeMetricMode] = useState("count");
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const datePopoverRef = useRef(null);

  const loadDashboard = async (activeFilters = appliedFilters) => {
    try {
      setLoading(true);
      const response = await getTrackerDashboard(buildApiParams(activeFilters));
      setData(response || INITIAL_DASHBOARD);
      setError("");
    } catch (apiError) {
      setError("Unable to load tracker dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard(appliedFilters);
  }, [appliedFilters]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (datePopoverRef.current && !datePopoverRef.current.contains(event.target)) {
        setDateMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const updateImmediateFilter = (key, value) => {
    setDraftFilters((current) => ({ ...current, [key]: value }));
    setAppliedFilters((current) => ({ ...current, [key]: value }));
  };

  const handleDateRangeApply = (event) => {
    event.preventDefault();
    setAppliedFilters((current) => ({
      ...current,
      fromDate: draftFilters.fromDate,
      toDate: draftFilters.toDate,
    }));
    setDateMenuOpen(false);
  };

  const applyLast30Days = () => {
    const today = new Date();
    const past = new Date(today);
    past.setDate(today.getDate() - 30);
    const fromDate = past.toISOString().slice(0, 10);
    const toDate = today.toISOString().slice(0, 10);
    setDraftFilters((current) => ({ ...current, fromDate, toDate }));
    setAppliedFilters((current) => ({ ...current, fromDate, toDate }));
    setDateMenuOpen(false);
  };

  const handleFilterClear = () => {
    const cleared = initialFilters();
    setDraftFilters(cleared);
    setAppliedFilters(cleared);
    setDateMenuOpen(false);
  };

  const removeAppliedFilter = (key) => {
    if (key === "dateRange") {
      setDraftFilters((current) => ({ ...current, fromDate: "", toDate: "" }));
      setAppliedFilters((current) => ({ ...current, fromDate: "", toDate: "" }));
      return;
    }

    setDraftFilters((current) => ({ ...current, [key]: "" }));
    setAppliedFilters((current) => ({ ...current, [key]: "" }));
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const blob = await exportTrackerDashboard(buildApiParams(appliedFilters));
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `tracker-overview-${Date.now()}.csv`;
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch (apiError) {
      setError("Unable to export overview report right now");
    } finally {
      setExporting(false);
    }
  };

  const summaryCards = useMemo(
    () => [
      {
        key: "totalBeneficiaries",
        title: "Total Beneficiaries",
        value: data.totalBeneficiaries,
        icon: Users,
        inverseTrend: false,
      },
      {
        key: "activeBeneficiaries",
        title: "Active Beneficiaries",
        value: data.activeBeneficiaries,
        icon: Users,
        inverseTrend: false,
      },
      {
        key: "inProgressBeneficiaries",
        title: "In Progress",
        value: data.inProgressBeneficiaries,
        icon: Clock3,
        inverseTrend: false,
      },
      {
        key: "completedPrograms",
        title: "Completed Programmes",
        value: data.completedPrograms,
        icon: CheckCircle2,
        inverseTrend: false,
      },
      {
        key: "eligibleForNextProgram",
        title: "Eligible for Next",
        value: data.eligibleForNextProgram,
        icon: Send,
        inverseTrend: false,
      },
      {
        key: "beneficiariesRequiringAttention",
        title: "Needs Attention",
        value: data.beneficiariesRequiringAttention,
        icon: AlertTriangle,
        inverseTrend: true,
      },
    ],
    [
      data.totalBeneficiaries,
      data.activeBeneficiaries,
      data.inProgressBeneficiaries,
      data.completedPrograms,
      data.eligibleForNextProgram,
      data.beneficiariesRequiringAttention,
    ],
  );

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
        appliedFilters.location
          ? { key: "location", label: `Location: ${appliedFilters.location}` }
          : null,
        appliedFilters.fromDate || appliedFilters.toDate
          ? {
              key: "dateRange",
              label: `Date: ${
                appliedFilters.fromDate ? toDateLabel(appliedFilters.fromDate) : "Start"
              } - ${appliedFilters.toDate ? toDateLabel(appliedFilters.toDate) : "Today"}`,
            }
          : null,
      ].filter(Boolean),
    [appliedFilters],
  );

  const monthlyChartData = useMemo(() => {
    const raw = (data.monthlyEnrollments || []).map((item) => ({
      month: toMonthShortLabel(item.month),
      rawMonth: item.month,
      count: item.count || 0,
    }));

    if (raw.length === 1) {
      return [
        { month: "Prev", rawMonth: "prev", count: 0 },
        raw[0],
      ];
    }

    return raw;
  }, [data.monthlyEnrollments]);

  const statusChartData = useMemo(
    () =>
      (data.beneficiariesByStatus || []).map((item, index) => ({
        ...item,
        label: formatStatusLabel(item.status),
        color: STATUS_COLORS[index % STATUS_COLORS.length],
      })),
    [data.beneficiariesByStatus],
  );

  const movementNodes = useMemo(() => {
    const items = data.movementBetweenPrograms || [];
    if (!items.length) {
      return null;
    }

    const stages = [];
    const addStage = (code) => {
      if (code && !stages.includes(code)) {
        stages.push(code);
      }
    };

    items.forEach((item) => {
      addStage(item.fromProgram);
      addStage(item.toProgram);
    });

    const width = 360;
    const height = 166;
    const padLeft = 18;
    const padRight = 24;
    const colCount = Math.max(2, stages.length);
    const usableW = width - padLeft - padRight;
    const stepX = colCount > 1 ? usableW / (colCount - 1) : 0;

    const stagePositions = Object.fromEntries(
      stages.map((code, index) => {
        const isFirst = index === 0;
        const isLast = index === colCount - 1;
        return [
          code,
          {
            code,
            label: formatProgramLabel(code),
            x: padLeft + index * stepX,
            y: 26 + (index % 2) * 10,
            height: 102 - (index % 2) * 14,
            anchor: isFirst ? "start" : isLast ? "end" : "middle",
            labelX: isFirst ? 0 : isLast ? 6 : 3,
          },
        ];
      }),
    );

    const maxCount = Math.max(1, ...items.map((item) => item.count || 0));
    const ribbons = items
      .map((item, idx) => {
        const from = stagePositions[item.fromProgram];
        const to = stagePositions[item.toProgram];
        if (!from || !to) {
          return null;
        }

        const thickness = Math.max(14, Math.round(((item.count || 0) / maxCount) * 34));
        const yOffset = (idx % 2) * 18;
        const startY = from.y + 14 + yOffset;
        const endY = to.y + 14 + yOffset;
        const midX = (from.x + to.x) / 2;

        return {
          key: item.transition || `${item.fromProgram}-${item.toProgram}`,
          fromLabel: from.label,
          toLabel: to.label,
          count: item.count || 0,
          midX,
          midY: (startY + endY) / 2 + thickness / 2,
          path: `M ${from.x + 6} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${to.x} ${endY} L ${to.x} ${endY + thickness} C ${midX} ${endY + thickness}, ${midX} ${startY + thickness}, ${from.x + 6} ${startY + thickness} Z`,
        };
      })
      .filter(Boolean);

    return { width, height, stages: Object.values(stagePositions), ribbons };
  }, [data.movementBetweenPrograms]);

  const hasAppliedDateFilter = Boolean(appliedFilters.fromDate || appliedFilters.toDate);
  const dateRangeLabel = hasAppliedDateFilter
    ? `${appliedFilters.fromDate ? toDateLabel(appliedFilters.fromDate) : "Start"} - ${
        appliedFilters.toDate ? toDateLabel(appliedFilters.toDate) : "Today"
      }`
    : "All time";

  const activeProgrammeRows =
    programmeMetricMode === "completion"
      ? data.programmeCompletionRates || []
      : data.beneficiariesByProgram || [];

  const programmeMaxCount = Math.max(
    1,
    ...(data.beneficiariesByProgram || []).map((entry) => entry.count || 0),
  );

  return (
    <section className="tracker-overview-page">
      <header className="tracker-overview-header">
        <div>
          <h2>Unified Tracker Dashboard</h2>
          <p>Cross-programme operational overview</p>
        </div>
        <div className="tracker-overview-header-actions">
          <button
            type="button"
            className="tracker-overview-date-pill"
            onClick={() => setDateMenuOpen((current) => !current)}
            title="Filter date range"
          >
            <Calendar size={15} aria-hidden="true" />
            <span>{dateRangeLabel}</span>
            <ChevronDown size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn btn-primary tracker-overview-export-btn"
            onClick={handleExport}
            disabled={loading || exporting}
          >
            <Download size={15} aria-hidden="true" />
            {exporting ? "Exporting..." : "Export Report"}
          </button>
        </div>
      </header>

      <div className="tracker-overview-filter-bar">
        <div className="tracker-overview-filter-pills">
          <label className="tracker-pill-select">
            <select
              id="overview-programme"
              aria-label="Programme"
              value={draftFilters.programCode}
              onChange={(event) => updateImmediateFilter("programCode", event.target.value)}
            >
              <option value="">Programme</option>
              {(data.filterOptions.programs.length
                ? data.filterOptions.programs
                : PROGRAM_CODE_LIST
              ).map((programCode) => (
                <option key={programCode} value={programCode}>
                  {formatProgramLabel(programCode)}
                </option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </label>

          <label className="tracker-pill-select">
            <select
              id="overview-status"
              aria-label="Status"
              value={draftFilters.status}
              onChange={(event) => updateImmediateFilter("status", event.target.value)}
            >
              <option value="">Status</option>
              {(data.filterOptions.statuses.length
                ? data.filterOptions.statuses
                : ENROLLMENT_STATUSES
              ).map((status) => (
                <option key={status} value={status}>
                  {formatStatusLabel(status)}
                </option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </label>

          <label className="tracker-pill-select">
            <select
              id="overview-location"
              aria-label="Location"
              value={draftFilters.location}
              onChange={(event) => updateImmediateFilter("location", event.target.value)}
            >
              <option value="">Location</option>
              {data.filterOptions.locations.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </label>

          <div className="tracker-date-popover-wrap" ref={datePopoverRef}>
            <button
              type="button"
              className={`tracker-pill-btn${hasAppliedDateFilter ? " active" : ""}`}
              onClick={() => setDateMenuOpen((current) => !current)}
              aria-expanded={dateMenuOpen}
            >
              <span>Date Range</span>
              <ChevronDown size={14} aria-hidden="true" />
            </button>

            {dateMenuOpen ? (
              <form className="tracker-date-popover" onSubmit={handleDateRangeApply}>
                <div className="tracker-date-popover-grid">
                  <label>
                    <span>From</span>
                    <input
                      id="overview-from-date"
                      type="date"
                      value={draftFilters.fromDate}
                      onChange={(event) =>
                        setDraftFilters((current) => ({
                          ...current,
                          fromDate: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    <span>To</span>
                    <input
                      id="overview-to-date"
                      type="date"
                      value={draftFilters.toDate}
                      onChange={(event) =>
                        setDraftFilters((current) => ({
                          ...current,
                          toDate: event.target.value,
                        }))
                      }
                    />
                  </label>
                </div>
                <div className="tracker-date-popover-actions">
                  <button
                    type="button"
                    className="tracker-date-preset-btn"
                    onClick={applyLast30Days}
                  >
                    Last 30 Days
                  </button>
                  <button type="submit" className="btn btn-primary tracker-date-apply-btn">
                    Apply
                  </button>
                </div>
              </form>
            ) : null}
          </div>

          {activeFilterChips.length ? (
            activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                className="tracker-filter-pill"
                onClick={() => removeAppliedFilter(chip.key)}
              >
                <span>{chip.label}</span>
                <X size={13} aria-hidden="true" />
              </button>
            ))
          ) : (
            <span className="tracker-filter-pill tracker-filter-pill-static">
              Programme: All
            </span>
          )}
        </div>

        <button
          type="button"
          className="tracker-overview-reset-link"
          onClick={handleFilterClear}
        >
          <RotateCcw size={13} aria-hidden="true" />
          Reset
        </button>
      </div>

      {error ? (
        <div className="tracker-overview-error-banner" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => loadDashboard(appliedFilters)}>
            Retry
          </button>
        </div>
      ) : null}

      <section className="tracker-overview-summary-grid" aria-label="Overview summary">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const trend = Number(data.summaryTrends?.[card.key] || 0);
          const isPositiveGlyph = trend >= 0;
          const isFavorableTrend = card.inverseTrend ? trend <= 0 : trend >= 0;
          const toneClass = `summary-${String(card.key)
            .replace(/([a-z])([A-Z])/g, "$1-$2")
            .toLowerCase()}`;

          return (
            <article key={card.key} className={`tracker-overview-summary-card ${toneClass}`}>
              <div className="tracker-overview-summary-top">
                <span className="tracker-overview-summary-icon" aria-hidden="true">
                  <Icon size={15} />
                </span>
                <p>{card.title}</p>
              </div>
              <div className="tracker-overview-summary-bottom">
                <strong>{loading ? "—" : Number(card.value || 0).toLocaleString()}</strong>
                <span
                  className={`tracker-trend-pill ${isFavorableTrend ? "positive" : "negative"}`}
                >
                  {isPositiveGlyph ? (
                    <ArrowUp size={11} aria-hidden="true" />
                  ) : (
                    <ArrowDown size={11} aria-hidden="true" />
                  )}
                  {trendLabel(trend)}
                </span>
              </div>
            </article>
          );
        })}
      </section>

      <section className="tracker-overview-insights-grid">
        <article className="tracker-overview-card">
          <div className="tracker-overview-card-head">
            <h3>
              {programmeMetricMode === "completion"
                ? "Programme Completion Rate"
                : "Beneficiaries by Programme"}
            </h3>
            <div className="tracker-card-segmented" role="tablist" aria-label="Programme metric">
              <button
                type="button"
                role="tab"
                aria-selected={programmeMetricMode === "count"}
                className={programmeMetricMode === "count" ? "active" : ""}
                onClick={() => setProgrammeMetricMode("count")}
              >
                Counts
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={programmeMetricMode === "completion"}
                className={programmeMetricMode === "completion" ? "active" : ""}
                onClick={() => setProgrammeMetricMode("completion")}
              >
                Rate %
              </button>
            </div>
          </div>

          <div className="tracker-overview-programme-list">
            {activeProgrammeRows.length ? (
              activeProgrammeRows.map((item) => {
                const value =
                  programmeMetricMode === "completion"
                    ? item.completionRate || 0
                    : item.count || 0;
                const width =
                  programmeMetricMode === "completion"
                    ? Math.max(38, Math.min(100, value))
                    : Math.max(42, Math.round((value / programmeMaxCount) * 100));

                return (
                  <div key={item.programCode} className="tracker-overview-pillbar-row">
                    <div className="tracker-overview-pillbar-track">
                      <span
                        className="tracker-overview-pillbar-fill"
                        style={{ width: `${width}%` }}
                      >
                        {formatProgramLabel(item.programCode)}
                      </span>
                    </div>
                    <strong>
                      {programmeMetricMode === "completion"
                        ? `${value}%`
                        : Number(value).toLocaleString()}
                    </strong>
                  </div>
                );
              })
            ) : (
              <p className="tracker-overview-muted">No programme breakdown available.</p>
            )}
          </div>
        </article>

        <article className="tracker-overview-card">
          <div className="tracker-overview-card-head">
            <h3>Beneficiaries by Status</h3>
            <span>{statusChartData.length} statuses</span>
          </div>
          <div className="tracker-overview-status-wrap">
            <div className="tracker-overview-donut-box">
              <ResponsiveContainer width="100%" height={134}>
                <PieChart>
                  <Pie
                    data={
                      statusChartData.length
                        ? statusChartData
                        : [{ label: "No data", count: 1, color: "#e5efea" }]
                    }
                    dataKey="count"
                    nameKey="label"
                    innerRadius={40}
                    outerRadius={58}
                    paddingAngle={statusChartData.length > 1 ? 2 : 0}
                    stroke="none"
                  >
                    {(statusChartData.length
                      ? statusChartData
                      : [{ label: "No data", count: 1, color: "#e5efea" }]
                    ).map((entry, index) => (
                      <Cell key={`${entry.label}-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  {statusChartData.length ? (
                    <Tooltip
                      formatter={(value, name) => [`${value} beneficiaries`, name]}
                    />
                  ) : null}
                </PieChart>
              </ResponsiveContainer>
              <div className="tracker-overview-donut-center">
                <strong>{Number(data.totalBeneficiaries || 0).toLocaleString()}</strong>
                <small>Total</small>
              </div>
            </div>

            <div className="tracker-overview-status-legend">
              {statusChartData.slice(0, 6).map((item) => (
                <div key={item.status} className="tracker-overview-status-item">
                  <span
                    className="tracker-overview-status-dot"
                    style={{ backgroundColor: item.color }}
                  />
                  <span>{item.label}</span>
                  <strong>{item.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="tracker-overview-card tracker-overview-movement-card">
          <div className="tracker-overview-card-head">
            <h3>Programme Movement Flow</h3>
            <span>Transitions</span>
          </div>

          {movementNodes ? (
            <div className="tracker-sankey-wrap">
              <svg
                className="tracker-sankey-svg"
                viewBox={`0 0 ${movementNodes.width} ${movementNodes.height}`}
                role="img"
                aria-label="Programme movement flow diagram"
              >
                {movementNodes.ribbons.map((ribbon) => (
                  <g key={ribbon.key} className="tracker-sankey-ribbon-group">
                    <path d={ribbon.path} className="tracker-sankey-ribbon">
                      <title>
                        {`${ribbon.fromLabel} → ${ribbon.toLabel}: ${ribbon.count} beneficiaries`}
                      </title>
                    </path>
                    <g transform={`translate(${ribbon.midX}, ${ribbon.midY})`}>
                      <rect
                        x="-14"
                        y="-9"
                        width="28"
                        height="18"
                        rx="5"
                        fill="#ffffff"
                        stroke="#bfe2d1"
                      />
                      <text
                        x="0"
                        y="3.5"
                        textAnchor="middle"
                        className="tracker-sankey-count"
                      >
                        {ribbon.count}
                      </text>
                    </g>
                  </g>
                ))}

                {movementNodes.stages.map((stage) => (
                  <g key={stage.code} transform={`translate(${stage.x}, ${stage.y})`}>
                    <rect
                      x="0"
                      y="0"
                      width="6"
                      height={stage.height}
                      rx="3"
                      className="tracker-sankey-node"
                    />
                    <text
                      x={stage.labelX}
                      y="-8"
                      textAnchor={stage.anchor}
                      className="tracker-sankey-label"
                    >
                      {stage.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          ) : (
            <p className="tracker-overview-muted">
              No programme transitions in selected range.
            </p>
          )}
        </article>
      </section>

      <section className="tracker-overview-bottom-grid">
        <article className="tracker-overview-card">
          <div className="tracker-overview-card-head">
            <h3>Monthly Enrolments</h3>
            <span>Trend over time</span>
          </div>

          {monthlyChartData.length ? (
            <div className="tracker-overview-area-wrap">
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart
                  data={monthlyChartData}
                  margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="nirmaanEnrolmentGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#007a55" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#007a55" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4efe9" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11.5, fill: "#5f716a" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11.5, fill: "#5f716a" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #d5e6dd",
                      boxShadow: "0 8px 20px rgba(16, 62, 46, 0.08)",
                      fontSize: "12px",
                    }}
                    formatter={(value) => [`${value} enrolments`, "Count"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#007a55"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#nirmaanEnrolmentGradient)"
                    dot={{ r: 4, fill: "#007a55", stroke: "#fff", strokeWidth: 1.5 }}
                    activeDot={{ r: 6, fill: "#007a55", stroke: "#fff", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="tracker-overview-muted">No monthly enrolments recorded yet.</p>
          )}
        </article>

        <article className="tracker-overview-card tracker-overview-activity-card">
          <div className="tracker-overview-card-head tracker-overview-activity-head">
            <div>
              <h3>Recent Activity</h3>
              <span>Latest lifecycle sync events</span>
            </div>
            <Link className="tracker-overview-link-btn" to="/tracker/integrations">
              View All
            </Link>
          </div>

          {data?.recentUpdates?.length ? (
            <div className="tracker-overview-activity-table-wrap">
              <table className="beneficiary-table tracker-overview-activity-table">
                <thead>
                  <tr>
                    <th>Beneficiary</th>
                    <th>Programme</th>
                    <th>Status</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentUpdates.map((item) => (
                    <tr key={item.eventId}>
                      <td>
                        <div className="tracker-activity-user">
                          <strong>{item.beneficiaryName || item.beneficiaryId}</strong>
                        </div>
                      </td>
                      <td>{formatProgramLabel(item.programCode)}</td>
                      <td>
                        <span
                          className={
                            STATUS_CHIP_CLASS[item.status] || "status-chip status-chip-muted"
                          }
                        >
                          {formatStatusLabel(item.status)}
                        </span>
                      </td>
                      <td>{toDateTime(item.occurredAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="tracker-overview-empty-activity">
              <p className="tracker-overview-muted">
                No recent updates yet. Updates will appear once webhook events arrive.
              </p>
            </div>
          )}
        </article>
      </section>

      {data.totalBeneficiaries === 0 && !loading ? (
        <p className="empty-state">
          No unified data available yet. Tracker will populate after webhook integration.
        </p>
      ) : null}
    </section>
  );
}

export default UnifiedTrackerDashboardPage;
