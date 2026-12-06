import { useEffect, useState } from "react";
import { CircleDot, Layers, RefreshCw, Search, SlidersHorizontal } from "lucide-react";
import { PROGRAM_CODE_LIST, formatProgramLabel } from "../config/constants";
import {
  getTrackerRecommendations,
  recalculateTrackerRecommendations,
  updateTrackerRecommendationStatus,
} from "../services/trackerService";

const RECOMMENDATION_STATUSES = [
  "PENDING_REVIEW",
  "APPROVED",
  "REJECTED",
  "ENROLLED",
];

function UnifiedTrackerRecommendationsPage() {
  const [filters, setFilters] = useState({
    beneficiaryId: "",
    status: "",
    recommendedProgram: "",
  });
  const [rows, setRows] = useState([]);
  const [recalculateBeneficiaryId, setRecalculateBeneficiaryId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRows = async (activeFilters = {}) => {
    try {
      setLoading(true);
      const data = await getTrackerRecommendations(activeFilters);
      setRows(data);
      setError("");
    } catch (apiError) {
      setError("Unable to load recommendations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows({});
  }, []);

  const onApplyFilters = async (event) => {
    event.preventDefault();

    const activeFilters = {
      ...(filters.beneficiaryId ? { beneficiaryId: filters.beneficiaryId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.recommendedProgram
        ? { recommendedProgram: filters.recommendedProgram }
        : {}),
    };

    await loadRows(activeFilters);
  };

  const onClearFilters = async () => {
    const cleared = {
      beneficiaryId: "",
      status: "",
      recommendedProgram: "",
    };
    setFilters(cleared);
    await loadRows({});
  };

  const onUpdateStatus = async (recommendationId, status) => {
    try {
      await updateTrackerRecommendationStatus(recommendationId, { status });
      setNotice(`Recommendation updated to ${status}`);
      await onApplyFilters({ preventDefault: () => {} });
    } catch (apiError) {
      setError("Unable to update recommendation status");
    }
  };

  const onRecalculate = async (event) => {
    event.preventDefault();

    if (!recalculateBeneficiaryId.trim()) {
      setError("Enter beneficiary ID to recalculate recommendations");
      return;
    }

    try {
      const result = await recalculateTrackerRecommendations(recalculateBeneficiaryId.trim());
      setNotice(
        `Recalculation completed for ${result.beneficiaryId}. Created ${result.createdCount} recommendation(s).`,
      );
      setRecalculateBeneficiaryId("");
      await onApplyFilters({ preventDefault: () => {} });
    } catch (apiError) {
      setError("Unable to recalculate recommendations");
    }
  };

  return (
    <section>
      <header className="page-header">
        <h2>Recommendations</h2>
        <p>Rule-based next programme recommendations with review workflow</p>
      </header>

      <form className="search-row" onSubmit={onApplyFilters}>
        <div className="filter-field filter-field-wide">
          <Search className="filter-icon" aria-hidden="true" />
          <input
            className="filter-input has-leading-icon"
            type="text"
            placeholder="Beneficiary ID"
            value={filters.beneficiaryId}
            onChange={(event) =>
              setFilters((current) => ({ ...current, beneficiaryId: event.target.value }))
            }
          />
        </div>
        <div className="filter-field">
          <Layers className="filter-icon" aria-hidden="true" />
          <select
            className="filter-input has-leading-icon"
            value={filters.recommendedProgram}
            onChange={(event) =>
              setFilters((current) => ({ ...current, recommendedProgram: event.target.value }))
            }
          >
            <option value="">All programmes</option>
            {PROGRAM_CODE_LIST.map((programCode) => (
              <option key={programCode} value={programCode}>
                {formatProgramLabel(programCode)}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <CircleDot className="filter-icon" aria-hidden="true" />
          <select
            className="filter-input has-leading-icon"
            value={filters.status}
            onChange={(event) =>
              setFilters((current) => ({ ...current, status: event.target.value }))
            }
          >
            <option value="">All statuses</option>
            {RECOMMENDATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field-actions">
          <button type="submit" className="btn btn-primary">
            <SlidersHorizontal size={16} aria-hidden="true" /> Apply
          </button>
          <button type="button" className="secondary-button" onClick={onClearFilters}>
            Clear
          </button>
        </div>
      </form>

      <form className="search-row" onSubmit={onRecalculate}>
        <div className="filter-field filter-field-wide">
          <Search className="filter-icon" aria-hidden="true" />
          <input
            className="filter-input has-leading-icon"
            type="text"
            placeholder="Recalculate for beneficiary ID"
            value={recalculateBeneficiaryId}
            onChange={(event) => setRecalculateBeneficiaryId(event.target.value)}
          />
        </div>
        <div className="filter-field-actions">
          <button type="submit" className="btn btn-primary">
            <RefreshCw size={16} aria-hidden="true" /> Recalculate
          </button>
        </div>
      </form>

      {loading ? <p className="info">Loading recommendations...</p> : null}
      {error ? <p className="error">{error}</p> : null}
      {notice ? <p className="info">{notice}</p> : null}

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Beneficiary</th>
              <th>Recommended Programme</th>
              <th>Reason</th>
              <th>Rule</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((item) => (
                <tr key={item.recommendationId}>
                  <td>{item.beneficiaryId}</td>
                  <td>{formatProgramLabel(item.recommendedProgram)}</td>
                  <td>{item.reason}</td>
                  <td>{item.ruleMatched || "-"}</td>
                  <td>{item.status}</td>
                  <td>{new Date(item.createdAt).toLocaleString()}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="inline-action"
                        onClick={() => onUpdateStatus(item.recommendationId, "APPROVED")}
                        disabled={item.status === "ENROLLED"}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="inline-action"
                        onClick={() => onUpdateStatus(item.recommendationId, "REJECTED")}
                        disabled={item.status === "ENROLLED"}
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7}>No recommendations found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default UnifiedTrackerRecommendationsPage;
