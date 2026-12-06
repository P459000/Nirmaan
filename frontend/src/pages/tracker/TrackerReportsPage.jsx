import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  CircleDot,
  Download,
  FileText,
  Layers,
  MapPin,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
  Users,
  Workflow,
} from "lucide-react";
import { ENROLLMENT_STATUSES, PROGRAM_CODE_LIST, formatProgramLabel } from "../../config/constants";
import TrackerReportsCharts from "../../components/charts/TrackerReportsCharts";
import {
  exportTrackerBeneficiaries,
  exportTrackerDashboard,
  exportTrackerProgress,
  getTrackerAlerts,
  getTrackerDashboard,
  getTrackerIntegrationEvents,
  getTrackerRecommendations,
} from "../../services/trackerService";
import { formatStatusLabel } from "./trackerUtils";

const toChartProgramLabel = (items = []) =>
  items.map((item) => ({
    ...item,
    label: formatProgramLabel(item.programCode),
  }));

const EMPTY_FILTERS = {
  fromDate: "",
  toDate: "",
  programCode: "",
  status: "",
  location: "",
};

function TrackerReportsPage() {
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [showDateFilters, setShowDateFilters] = useState(false);
  const [reportSearch, setReportSearch] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [activeReportId, setActiveReportId] = useState("");
  const [error, setError] = useState("");

  const load = async (activeFilters = appliedFilters) => {
    try {
      setLoading(true);
      const response = await getTrackerDashboard({
        ...(activeFilters.fromDate ? { fromDate: activeFilters.fromDate } : {}),
        ...(activeFilters.toDate ? { toDate: activeFilters.toDate } : {}),
        ...(activeFilters.programCode ? { programCode: activeFilters.programCode } : {}),
        ...(activeFilters.status ? { status: activeFilters.status } : {}),
        ...(activeFilters.location ? { location: activeFilters.location } : {}),
      });
      setData(response);
      setError("");
    } catch (apiError) {
      setError("Unable to load report analytics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(appliedFilters);
  }, [appliedFilters]);

  const updateImmediateFilter = (field, value) => {
    setDraftFilters((current) => ({ ...current, [field]: value }));
    setAppliedFilters((current) => ({ ...current, [field]: value }));
  };

  const onApply = (event) => {
    event.preventDefault();
    setAppliedFilters(draftFilters);
  };

  const onClear = () => {
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
  };

  const toDateLabel = (value) =>
    value
      ? new Date(value).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "-";

  const appliedDateLabel =
    appliedFilters.fromDate || appliedFilters.toDate
      ? `${toDateLabel(appliedFilters.fromDate)} - ${toDateLabel(appliedFilters.toDate)}`
      : "All time";

  const dashboardParams = {
    ...(appliedFilters.fromDate ? { fromDate: appliedFilters.fromDate } : {}),
    ...(appliedFilters.toDate ? { toDate: appliedFilters.toDate } : {}),
    ...(appliedFilters.programCode ? { programCode: appliedFilters.programCode } : {}),
    ...(appliedFilters.status ? { status: appliedFilters.status } : {}),
    ...(appliedFilters.location ? { location: appliedFilters.location } : {}),
  };

  const downloadBlob = (blob, fileName) => {
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    window.URL.revokeObjectURL(url);
  };

  const downloadCsvString = (content, fileName) => {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    downloadBlob(blob, fileName);
  };

  const csvEscape = (value) => {
    const text = value === null || value === undefined ? "" : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  };

  const handleTopExport = async () => {
    try {
      setExporting(true);
      const blob = await exportTrackerDashboard(dashboardParams);
      downloadBlob(blob, `tracker-reports-${Date.now()}.csv`);
    } catch (apiError) {
      setError("Unable to export report right now");
    } finally {
      setExporting(false);
    }
  };

  const generateReport = async (reportId) => {
    try {
      setActiveReportId(reportId);

      if (reportId === "beneficiary") {
        const blob = await exportTrackerBeneficiaries({
          ...(appliedFilters.programCode ? { programCode: appliedFilters.programCode } : {}),
          ...(appliedFilters.status ? { status: appliedFilters.status } : {}),
          ...(appliedFilters.location ? { location: appliedFilters.location } : {}),
        });
        downloadBlob(blob, `beneficiary-report-${Date.now()}.csv`);
        return;
      }

      if (reportId === "performance") {
        const blob = await exportTrackerDashboard(dashboardParams);
        downloadBlob(blob, `programme-performance-${Date.now()}.csv`);
        return;
      }

      if (reportId === "journey") {
        const rows = data?.movementBetweenPrograms || [];
        const lines = [
          ["From Programme", "To Programme", "Count"],
          ...rows.map((item) => [
            formatProgramLabel(item.fromProgram),
            formatProgramLabel(item.toProgram),
            item.count,
          ]),
        ];
        downloadCsvString(
          lines.map((line) => line.map(csvEscape).join(",")).join("\n"),
          `journey-transition-${Date.now()}.csv`,
        );
        return;
      }

      if (reportId === "attention") {
        const alerts = await getTrackerAlerts({
          status: "OPEN",
          ...(appliedFilters.programCode ? { programCode: appliedFilters.programCode } : {}),
        });
        const lines = [
          ["Alert ID", "Beneficiary ID", "Programme", "Severity", "Type", "Message", "Status"],
          ...alerts.map((item) => [
            item.alertId,
            item.beneficiaryId,
            item.programCode,
            item.severity,
            item.type,
            item.message,
            item.status,
          ]),
        ];
        downloadCsvString(
          lines.map((line) => line.map(csvEscape).join(",")).join("\n"),
          `attention-overdue-${Date.now()}.csv`,
        );
        return;
      }

      if (reportId === "recommendation") {
        const recommendations = await getTrackerRecommendations({
          ...(appliedFilters.programCode ? { recommendedProgram: appliedFilters.programCode } : {}),
        });
        const lines = [
          ["Beneficiary ID", "Recommended Programme", "Status", "Rule Matched", "Reason"],
          ...recommendations.map((item) => [
            item.beneficiaryId,
            item.recommendedProgram,
            item.status,
            item.ruleMatched,
            item.reason,
          ]),
        ];
        downloadCsvString(
          lines.map((line) => line.map(csvEscape).join(",")).join("\n"),
          `recommendation-decisions-${Date.now()}.csv`,
        );
        return;
      }

      if (reportId === "employment") {
        const blob = await exportTrackerProgress({
          programCode: "IMPACT_HIRING",
          sortBy: "updatedAt",
          sortOrder: "desc",
        });
        downloadBlob(blob, `employment-outcomes-${Date.now()}.csv`);
        return;
      }

      if (reportId === "integration") {
        const events = await getTrackerIntegrationEvents({ limit: 500 });
        const lines = [
          ["Event ID", "Beneficiary ID", "Programme", "Event Type", "Status", "Retry Count", "Occurred At"],
          ...events.map((item) => [
            item.eventId,
            item.beneficiaryId,
            item.programCode,
            item.eventType,
            item.status,
            item.retryCount,
            item.occurredAt,
          ]),
        ];
        downloadCsvString(
          lines.map((line) => line.map(csvEscape).join(",")).join("\n"),
          `integration-processing-${Date.now()}.csv`,
        );
        return;
      }

      if (reportId === "custom") {
        const blob = await exportTrackerDashboard(dashboardParams);
        downloadBlob(blob, `custom-report-${Date.now()}.csv`);
      }
    } catch (apiError) {
      setError("Unable to generate selected report right now");
    } finally {
      setActiveReportId("");
    }
  };

  const summaryCards = useMemo(
    () => [
      {
        key: "total",
        title: "Total Beneficiaries",
        value: data?.totalBeneficiaries || 0,
        icon: Users,
      },
      {
        key: "active",
        title: "Active",
        value: data?.activeBeneficiaries || 0,
        icon: TrendingUp,
      },
      {
        key: "completion",
        title: "Completions",
        value: data?.completedPrograms || 0,
        icon: CheckCircle2,
      },
      {
        key: "employment",
        title: "Placements",
        value: data?.employmentConfirmed || 0,
        icon: Briefcase,
      },
      {
        key: "rate",
        title: "Completion Rate",
        value: `${data?.completionRate || 0}%`,
        icon: CircleDot,
      },
    ],
    [
      data?.totalBeneficiaries,
      data?.activeBeneficiaries,
      data?.completedPrograms,
      data?.employmentConfirmed,
      data?.completionRate,
    ],
  );

  const reportCards = useMemo(
    () => [
      {
        id: "beneficiary",
        title: "Beneficiary Master",
        description: "Full directory of enrolled beneficiaries, contacts, and status",
        tag: "Directory",
        tone: "teal",
        icon: FileText,
      },
      {
        id: "performance",
        title: "Programme Performance",
        description: "Cohort completion, active stages, and outcome metrics",
        tag: "Outcomes",
        tone: "green",
        icon: TrendingUp,
      },
      {
        id: "journey",
        title: "Journey Transitions",
        description: "Stage-by-stage progression across connected programmes",
        tag: "Pipeline",
        tone: "indigo",
        icon: Workflow,
      },
      {
        id: "attention",
        title: "Attention & Overdue",
        description: "Flagged follow-ups, stale profiles, and overdue alerts",
        tag: "Alerts",
        tone: "coral",
        icon: AlertTriangle,
      },
      {
        id: "recommendation",
        title: "Recommendation Decisions",
        description: "Approval, rejection, and override history across tracks",
        tag: "Governance",
        tone: "blue",
        icon: CircleDot,
      },
      {
        id: "employment",
        title: "Employment Outcomes",
        description: "Impact Hiring placements and transition milestones",
        tag: "Placements",
        tone: "purple",
        icon: Briefcase,
      },
      {
        id: "integration",
        title: "Integration Processing",
        description: "Webhook delivery quality, retries, and sync events",
        tag: "Integrations",
        tone: "amber",
        icon: ShieldAlert,
      },
      {
        id: "custom",
        title: "Custom Snapshot",
        description: "Download analytics filtered to the current workspace view",
        tag: "Snapshot",
        tone: "slate",
        icon: SlidersHorizontal,
      },
    ],
    [],
  );

  const filteredReportCards = useMemo(() => {
    const query = reportSearch.trim().toLowerCase();
    if (!query) {
      return reportCards;
    }

    return reportCards.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.tag.toLowerCase().includes(query),
    );
  }, [reportCards, reportSearch]);

  const hasFilters = Boolean(
    appliedFilters.fromDate ||
      appliedFilters.toDate ||
      appliedFilters.programCode ||
      appliedFilters.status ||
      appliedFilters.location,
  );

  return (
    <section className="tracker-reports-page">
      <header className="tracker-reports-header">
        <div>
          <h2>Reports & Impact Analytics</h2>
          <p>Cross-programme outcomes and export-ready analytics snapshots</p>
        </div>

        <div className="tracker-reports-header-actions">
          <div className="tracker-reports-date-pill">
            <Calendar size={14} aria-hidden="true" />
            <span>{appliedDateLabel}</span>
          </div>

          <button
            type="button"
            className="btn btn-primary tracker-reports-export-btn"
            onClick={handleTopExport}
            disabled={loading || exporting}
          >
            <Download size={15} aria-hidden="true" />
            <span>{exporting ? "Exporting..." : "Export Summary CSV"}</span>
          </button>
        </div>
      </header>

      <form className="tracker-reports-toolbar-card" onSubmit={onApply}>
        <div className="tracker-reports-toolbar-row">
          <div className="tracker-reports-controls-left">
            <div className="tracker-reports-control">
              <Layers className="tracker-reports-control-icon" size={14} aria-hidden="true" />
              <select
                id="reports-programme"
                aria-label="Filter by programme"
                value={draftFilters.programCode}
                onChange={(event) => updateImmediateFilter("programCode", event.target.value)}
              >
                <option value="">All programmes</option>
                {(data?.filterOptions?.programs?.length
                  ? data.filterOptions.programs
                  : PROGRAM_CODE_LIST
                ).map((programCode) => (
                  <option key={programCode} value={programCode}>
                    {formatProgramLabel(programCode)}
                  </option>
                ))}
              </select>
            </div>

            <div className="tracker-reports-control">
              <CircleDot className="tracker-reports-control-icon" size={14} aria-hidden="true" />
              <select
                id="reports-status"
                aria-label="Filter by status"
                value={draftFilters.status}
                onChange={(event) => updateImmediateFilter("status", event.target.value)}
              >
                <option value="">All statuses</option>
                {(data?.filterOptions?.statuses?.length
                  ? data.filterOptions.statuses
                  : ENROLLMENT_STATUSES
                ).map((status) => (
                  <option key={status} value={status}>
                    {formatStatusLabel(status)}
                  </option>
                ))}
              </select>
            </div>

            <div className="tracker-reports-control">
              <MapPin className="tracker-reports-control-icon" size={14} aria-hidden="true" />
              <select
                id="reports-location"
                aria-label="Filter by location"
                value={draftFilters.location}
                onChange={(event) => updateImmediateFilter("location", event.target.value)}
              >
                <option value="">All locations</option>
                {(data?.filterOptions?.locations || []).map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className={`tracker-reports-date-btn ${showDateFilters ? "is-active" : ""}`}
              onClick={() => setShowDateFilters((current) => !current)}
            >
              <Calendar size={14} aria-hidden="true" />
              <span>Date Range</span>
            </button>
          </div>

          {hasFilters ? (
            <button type="button" className="tracker-reports-reset-btn" onClick={onClear}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>

        {showDateFilters ? (
          <div className="tracker-reports-date-row">
            <label htmlFor="reports-from-date">
              <span>From</span>
              <input
                id="reports-from-date"
                type="date"
                value={draftFilters.fromDate}
                onChange={(event) =>
                  setDraftFilters((current) => ({ ...current, fromDate: event.target.value }))
                }
              />
            </label>
            <label htmlFor="reports-to-date">
              <span>To</span>
              <input
                id="reports-to-date"
                type="date"
                value={draftFilters.toDate}
                onChange={(event) =>
                  setDraftFilters((current) => ({ ...current, toDate: event.target.value }))
                }
              />
            </label>
            <button type="submit" className="btn btn-primary tracker-reports-apply-btn">
              Apply Dates
            </button>
          </div>
        ) : null}
      </form>

      {loading ? <p className="info">Loading reports...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <section className="tracker-reports-summary-grid" aria-label="Reports summary">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const toneClass = `summary-${card.key}`;
          return (
            <article key={card.key} className={`tracker-reports-summary-card ${toneClass}`}>
              <div className="tracker-reports-summary-head">
                <p>{card.title}</p>
                <span className="tracker-reports-summary-icon" aria-hidden="true">
                  <Icon size={15} />
                </span>
              </div>
              <strong>{card.value}</strong>
            </article>
          );
        })}
      </section>

      <TrackerReportsCharts data={data || {}} toChartProgramLabel={toChartProgramLabel} />

      <section className="tracker-reports-catalog-card">
        <div className="tracker-reports-catalog-head">
          <div>
            <h3>Exportable Reports Library</h3>
            <p>Generate and download structured CSV exports filtered to your current scope</p>
          </div>

          <div className="tracker-reports-search">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search reports..."
              aria-label="Search exportable reports"
              value={reportSearch}
              onChange={(event) => setReportSearch(event.target.value)}
            />
          </div>
        </div>

        <div className="tracker-reports-catalog-grid">
          {filteredReportCards.map((item) => {
            const Icon = item.icon;
            const isBusy = activeReportId === item.id;

            return (
              <article key={item.id} className="tracker-reports-item-card">
                <div className="tracker-reports-item-top">
                  <span className={`tracker-reports-item-icon tone-${item.tone}`} aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <span className="tracker-reports-item-tag">{item.tag}</span>
                </div>

                <div className="tracker-reports-item-copy">
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                </div>

                <button
                  type="button"
                  className="tracker-reports-generate-btn"
                  onClick={() => generateReport(item.id)}
                  disabled={Boolean(activeReportId)}
                >
                  <Download size={14} aria-hidden="true" />
                  <span>{isBusy ? "Generating..." : "Download CSV"}</span>
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </section>
  );
}

export default TrackerReportsPage;
