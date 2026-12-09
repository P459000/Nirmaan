import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  CircleDot,
  Download,
  Eye,
  GraduationCap,
  Layers,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  ENROLLMENT_STATUSES,
  PROGRAM_CODE_LIST,
  formatProgramLabel,
} from "../config/constants";
import {
  exportTrackerBeneficiaries,
  getTrackerBeneficiaries,
} from "../services/trackerService";
import { useAuth } from "../context/AuthContext";
import { formatStatusLabel, maskAadhaar } from "./tracker/trackerUtils";

const INITIAL_DATA = {
  summary: { totalBeneficiaries: 0, totalTrendPercent: 0, programs: [] },
  filterOptions: { programs: [], statuses: [], locations: [] },
  pagination: { page: 1, pageSize: 10, totalRows: 0, totalPages: 1 },
  rows: [],
};

const PROGRAM_CARD_META = {
  SCHOOL_ADOPTION: { label: "School Adoption", icon: GraduationCap },
  SKILL_DEVELOPMENT: { label: "Skill Development", icon: Layers },
  IMPACT_HIRING: { label: "Impact Hiring", icon: Briefcase },
};

const STATUS_CLASS = {
  REGISTERED: "status-chip status-chip-registered",
  ELIGIBLE: "status-chip status-chip-eligible",
  ONBOARDED: "status-chip status-chip-onboarded",
  ENROLLED: "status-chip status-chip-enrolled",
  IN_PROGRESS: "status-chip status-chip-in-progress",
  COMPLETED: "status-chip status-chip-completed",
  ON_HOLD: "status-chip status-chip-on-hold",
  DROPPED_OUT: "status-chip status-chip-dropped",
  NOT_ELIGIBLE: "status-chip status-chip-muted",
};

const buildApiParams = (filters, pagination, sorting) => ({
  ...(filters.search ? { search: filters.search.trim() } : {}),
  ...(filters.programCode ? { programCode: filters.programCode } : {}),
  ...(filters.status ? { status: filters.status } : {}),
  ...(filters.location ? { location: filters.location } : {}),
  ...(filters.lastUpdatedDays ? { lastUpdatedDays: filters.lastUpdatedDays } : {}),
  page: pagination.page,
  pageSize: pagination.pageSize,
  sortBy: sorting.sortBy,
  sortOrder: sorting.sortOrder,
});

const toDateLabel = (value) => {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getInitials = (fullName = "", fallback = "NB") =>
  (fullName || fallback)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "NB";

const trendNode = (value) => {
  const numeric = Number(value || 0);
  const isPositive = numeric >= 0;
  const Icon = isPositive ? ArrowUp : ArrowDown;

  return (
    <span className={`tracker-trend-pill ${isPositive ? "positive" : "negative"}`}>
      <Icon size={11} aria-hidden="true" />
      {numeric >= 0 ? `+${numeric}%` : `${numeric}%`}
    </span>
  );
};

const buildPaginationNumbers = (page, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (page <= 4) {
    return [1, 2, 3, 4, 5, "...", totalPages];
  }

  if (page >= totalPages - 3) {
    return [1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, "...", page - 1, page, page + 1, "...", totalPages];
};

function UnifiedTrackerBeneficiariesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const headerSearch = searchParams.get("q") || "";
  const canRegister = user?.role === "ADMIN" || user?.role === "PROGRAMME_OPERATOR";

  const [draftFilters, setDraftFilters] = useState({
    search: headerSearch,
    programCode: "",
    status: "",
    location: "",
    lastUpdatedDays: "",
  });
  const [appliedFilters, setAppliedFilters] = useState({
    search: headerSearch,
    programCode: "",
    status: "",
    location: "",
    lastUpdatedDays: "",
  });
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10 });
  const [sorting] = useState({ sortBy: "lastUpdatedAt", sortOrder: "desc" });
  const [data, setData] = useState(INITIAL_DATA);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const loadRows = async (activeFilters = appliedFilters, activePagination = pagination) => {
    try {
      setLoading(true);
      const response = await getTrackerBeneficiaries(
        buildApiParams(activeFilters, activePagination, sorting),
      );
      setData(response);
      setError("");
    } catch (apiError) {
      setError("Unable to load unified beneficiaries");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows(appliedFilters, pagination);
  }, [appliedFilters, pagination.page, pagination.pageSize]);

  useEffect(() => {
    setDraftFilters((current) => ({ ...current, search: headerSearch }));
    setAppliedFilters((current) => ({ ...current, search: headerSearch }));
    setPagination((current) => ({ ...current, page: 1 }));
  }, [headerSearch]);

  const onSearch = (event) => {
    event.preventDefault();
    setAppliedFilters(draftFilters);
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const onImmediateSelect = (key, value) => {
    setDraftFilters((current) => ({ ...current, [key]: value }));
    setAppliedFilters((current) => ({ ...current, [key]: value }));
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const onClear = () => {
    const cleared = {
      search: "",
      programCode: "",
      status: "",
      location: "",
      lastUpdatedDays: "",
    };
    setDraftFilters(cleared);
    setAppliedFilters(cleared);
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const onRemoveFilterChip = (key) => {
    setDraftFilters((current) => ({ ...current, [key]: "" }));
    setAppliedFilters((current) => ({ ...current, [key]: "" }));
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const onExport = async () => {
    try {
      setExporting(true);
      const blob = await exportTrackerBeneficiaries(
        buildApiParams(appliedFilters, pagination, sorting),
      );
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `tracker-beneficiaries-${Date.now()}.csv`;
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch (apiError) {
      setError("Unable to export beneficiaries right now");
    } finally {
      setExporting(false);
    }
  };

  const activeFilterChips = useMemo(
    () =>
      [
        appliedFilters.search
          ? { key: "search", label: `Search: ${appliedFilters.search}` }
          : null,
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
        appliedFilters.lastUpdatedDays
          ? {
              key: "lastUpdatedDays",
              label: `Updated ≤ ${appliedFilters.lastUpdatedDays} days`,
            }
          : null,
      ].filter(Boolean),
    [appliedFilters],
  );

  const startRow =
    data.pagination.totalRows === 0
      ? 0
      : (data.pagination.page - 1) * data.pagination.pageSize + 1;
  const endRow = Math.min(
    data.pagination.totalRows,
    data.pagination.page * data.pagination.pageSize,
  );

  const pageNumbers = useMemo(
    () => buildPaginationNumbers(data.pagination.page, data.pagination.totalPages),
    [data.pagination.page, data.pagination.totalPages],
  );

  const summaryCards = useMemo(() => {
    const totalCard = {
      key: "total",
      title: "Total Beneficiaries",
      value: data.summary.totalBeneficiaries,
      icon: Users,
      trendPercent: data.summary.totalTrendPercent,
    };

    const programCards = data.summary.programs.map((item) => {
      const meta = PROGRAM_CARD_META[item.programCode] || {
        label: formatProgramLabel(item.programCode),
        icon: Layers,
      };

      return {
        key: item.programCode,
        title: meta.label,
        value: item.count,
        icon: meta.icon,
        trendPercent: item.trendPercent,
      };
    });

    return [totalCard, ...programCards];
  }, [data.summary]);

  return (
    <section className="tracker-beneficiaries-page">
      <header className="tracker-beneficiary-header">
        <div>
          <h2>Beneficiaries Directory</h2>
          <p>Search and manage all registered beneficiaries across Nirmaan programmes</p>
        </div>
        <div className="tracker-beneficiary-header-actions">
          <button
            type="button"
            className="btn tracker-export-btn"
            onClick={onExport}
            disabled={exporting || loading}
          >
            <Download size={15} aria-hidden="true" />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
          {canRegister ? (
            <button
              type="button"
              className="btn btn-primary tracker-register-btn"
              onClick={() => navigate("/tracker/beneficiaries/register")}
            >
              <UserPlus size={15} aria-hidden="true" /> Register Beneficiary
            </button>
          ) : null}
        </div>
      </header>

      <section className="tracker-beneficiary-summary-grid" aria-label="Beneficiary summary">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const toneClass = `summary-${String(card.key || "default")
            .toLowerCase()
            .replaceAll("_", "-")}`;

          return (
            <article
              className={`tracker-beneficiary-summary-card ${toneClass}`}
              key={card.key || card.title}
            >
              <div className="tracker-beneficiary-summary-top">
                <span className="tracker-beneficiary-summary-icon" aria-hidden="true">
                  <Icon size={16} />
                </span>
                <p>{card.title}</p>
              </div>
              <div className="tracker-beneficiary-summary-bottom">
                <strong>{Number(card.value || 0).toLocaleString()}</strong>
                {trendNode(card.trendPercent)}
              </div>
            </article>
          );
        })}
      </section>

      <form className="tracker-beneficiary-filters" onSubmit={onSearch}>
        <div className="tracker-filter-grid">
          <div className="filter-field tracker-filter-search">
            <Search className="filter-icon" aria-hidden="true" />
            <input
              className="filter-input has-leading-icon"
              value={draftFilters.search}
              onChange={(event) =>
                setDraftFilters((current) => ({ ...current, search: event.target.value }))
              }
              placeholder="Search by name, ID, phone or email"
            />
          </div>

          <div className="filter-field">
            <Layers className="filter-icon" aria-hidden="true" />
            <select
              className="filter-input has-leading-icon"
              aria-label="Filter by programme"
              value={draftFilters.programCode}
              onChange={(event) => onImmediateSelect("programCode", event.target.value)}
            >
              <option value="">All programmes</option>
              {(data.filterOptions.programs.length
                ? data.filterOptions.programs
                : PROGRAM_CODE_LIST
              ).map((code) => (
                <option key={code} value={code}>
                  {formatProgramLabel(code)}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <CircleDot className="filter-icon" aria-hidden="true" />
            <select
              className="filter-input has-leading-icon"
              aria-label="Filter by status"
              value={draftFilters.status}
              onChange={(event) => onImmediateSelect("status", event.target.value)}
            >
              <option value="">All statuses</option>
              {(data.filterOptions.statuses.length
                ? data.filterOptions.statuses
                : ENROLLMENT_STATUSES
              ).map((status) => (
                <option key={status} value={status}>
                  {formatStatusLabel(status)}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn-primary tracker-filter-search-btn">
            <Search size={14} aria-hidden="true" /> Search
          </button>
          <button
            type="button"
            className="btn tracker-more-filters-btn"
            onClick={() => setShowMoreFilters((current) => !current)}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            {showMoreFilters ? "Less" : "More"}
          </button>
        </div>

        {showMoreFilters ? (
          <div className="tracker-filter-grid tracker-filter-grid-advanced">
            <div className="filter-field">
              <MapPin className="filter-icon" aria-hidden="true" />
              <select
                className="filter-input has-leading-icon"
                aria-label="Filter by location"
                value={draftFilters.location}
                onChange={(event) => onImmediateSelect("location", event.target.value)}
              >
                <option value="">All locations</option>
                {data.filterOptions.locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-field">
              <SlidersHorizontal className="filter-icon" aria-hidden="true" />
              <input
                type="number"
                min="0"
                placeholder="Updated <= days"
                className="filter-input has-leading-icon"
                value={draftFilters.lastUpdatedDays}
                onChange={(event) =>
                  setDraftFilters((current) => ({
                    ...current,
                    lastUpdatedDays: event.target.value,
                  }))
                }
              />
            </div>
          </div>
        ) : null}

        {activeFilterChips.length ? (
          <div className="tracker-active-filter-row">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                className="tracker-active-filter-chip"
                onClick={() => onRemoveFilterChip(chip.key)}
              >
                <span>{chip.label}</span>
                <X size={12} aria-hidden="true" />
              </button>
            ))}
            <button type="button" className="inline-action" onClick={onClear}>
              Clear all
            </button>
          </div>
        ) : null}
      </form>

      <div className="tracker-beneficiary-table-card">
        <div className="tracker-beneficiary-table-head">
          <p>
            Showing {startRow}–{endRow} of {data.pagination.totalRows} beneficiaries
          </p>
        </div>

        {loading ? <p className="info">Loading beneficiaries...</p> : null}
        {error ? <p className="error">{error}</p> : null}

        <div className="table-wrap tracker-beneficiary-table-wrap">
          <table className="beneficiary-table tracker-beneficiary-table">
            <thead>
              <tr>
                <th>Beneficiary</th>
                <th>Masked Aadhaar</th>
                <th>Location</th>
                <th>Donor</th>
                <th>Current Programme</th>
                <th>Status</th>
                <th>Last Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.length ? (
                data.rows.map((item) => {
                  const maskedId = maskAadhaar(item.aadhaarNumber);
                  return (
                    <tr key={item.beneficiaryId}>
                      <td>
                        <div className="tracker-dir-user">
                          <span className="tracker-dir-avatar" aria-hidden="true">
                            {getInitials(item.fullName, item.beneficiaryId)}
                          </span>
                          <div>
                            <strong>{item.fullName || "-"}</strong>
                            <small>
                              {item.beneficiaryId}
                              {item.age ? ` · ${item.age} yrs` : ""}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="tracker-masked-aadhaar">
                          {maskedId !== "-" ? (
                            <ShieldCheck size={14} aria-hidden="true" />
                          ) : null}
                          <span>{maskedId}</span>
                        </span>
                      </td>
                      <td>{item.locationLabel || "-"}</td>
                      <td>{item.donorName || "-"}</td>
                      <td>
                        {item.currentProgram ? (
                          <span className="tracker-program-pill">
                            {formatProgramLabel(item.currentProgram)}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td>
                        <span
                          className={
                            STATUS_CLASS[item.currentStatus] ||
                            "status-chip status-chip-muted"
                          }
                        >
                          {formatStatusLabel(item.currentStatus || "NOT_STARTED")}
                        </span>
                      </td>
                      <td>{toDateLabel(item.lastUpdatedAt)}</td>
                      <td>
                        <Link
                          className="tracker-view-profile-btn"
                          to={`/tracker/beneficiaries/${item.beneficiaryId}`}
                          state={{ backgroundLocation: location }}
                        >
                          <Eye size={14} aria-hidden="true" />
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8}>No unified beneficiary records found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="tracker-beneficiary-pagination">
          <div className="tracker-beneficiary-pagination-left">
            <label htmlFor="rows-per-page">Rows per page</label>
            <select
              id="rows-per-page"
              value={pagination.pageSize}
              onChange={(event) =>
                setPagination({ page: 1, pageSize: Number(event.target.value) })
              }
            >
              {[10, 20, 30, 50].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="tracker-beneficiary-pagination-right">
            <button
              type="button"
              className="btn"
              disabled={data.pagination.page <= 1}
              onClick={() =>
                setPagination((current) => ({ ...current, page: current.page - 1 }))
              }
            >
              Prev
            </button>
            {pageNumbers.map((pageNumber, index) =>
              pageNumber === "..." ? (
                <span key={`ellipsis-${index}`} className="tracker-pagination-ellipsis">
                  ...
                </span>
              ) : (
                <button
                  key={pageNumber}
                  type="button"
                  className={`btn ${data.pagination.page === pageNumber ? "btn-primary" : ""}`}
                  onClick={() =>
                    setPagination((current) => ({ ...current, page: Number(pageNumber) }))
                  }
                >
                  {pageNumber}
                </button>
              ),
            )}
            <button
              type="button"
              className="btn"
              disabled={data.pagination.page >= data.pagination.totalPages}
              onClick={() =>
                setPagination((current) => ({ ...current, page: current.page + 1 }))
              }
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default UnifiedTrackerBeneficiariesPage;
