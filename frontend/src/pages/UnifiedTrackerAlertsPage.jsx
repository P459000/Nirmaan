import { useEffect, useState } from "react";
import { CircleDot, Layers, SlidersHorizontal, TriangleAlert } from "lucide-react";
import { PROGRAM_CODE_LIST, formatProgramLabel } from "../config/constants";
import { getTrackerAlerts, updateTrackerAlertStatus } from "../services/trackerService";

const ALERT_TYPES = [
  "NO_PROGRESS_UPDATE",
  "PROGRAMME_OVERDUE",
  "POSSIBLE_DUPLICATE",
  "NEXT_PROGRAMME_ELIGIBLE",
  "MISSING_DATA",
  "WEBHOOK_FAILED",
  "INTEGRATION_OUT_OF_SYNC",
];

const ALERT_SEVERITIES = ["LOW", "MEDIUM", "HIGH"];
const ALERT_STATUSES = ["OPEN", "ACKNOWLEDGED", "RESOLVED"];

function UnifiedTrackerAlertsPage() {
  const [filters, setFilters] = useState({
    type: "",
    severity: "",
    status: "",
    programCode: "",
  });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAlerts = async (activeFilters = {}) => {
    try {
      setLoading(true);
      const data = await getTrackerAlerts(activeFilters);
      setRows(data);
      setError("");
    } catch (apiError) {
      setError("Unable to load alerts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts({});
  }, []);

  const onApply = async (event) => {
    event.preventDefault();

    const activeFilters = {
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.severity ? { severity: filters.severity } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.programCode ? { programCode: filters.programCode } : {}),
    };

    await loadAlerts(activeFilters);
  };

  const onClear = async () => {
    const cleared = { type: "", severity: "", status: "", programCode: "" };
    setFilters(cleared);
    await loadAlerts({});
  };

  const onStatusUpdate = async (alertId, status) => {
    try {
      await updateTrackerAlertStatus(alertId, { status });
      await onApply({ preventDefault: () => {} });
    } catch (apiError) {
      setError("Unable to update alert status");
    }
  };

  return (
    <section>
      <header className="page-header">
        <h2>Alerts</h2>
        <p>Beneficiary and integration alerts requiring action</p>
      </header>

      <form className="search-row" onSubmit={onApply}>
        <div className="filter-field">
          <TriangleAlert className="filter-icon" aria-hidden="true" />
          <select
            className="filter-input has-leading-icon"
            value={filters.type}
            onChange={(event) =>
              setFilters((current) => ({ ...current, type: event.target.value }))
            }
          >
            <option value="">All alert types</option>
            {ALERT_TYPES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <TriangleAlert className="filter-icon" aria-hidden="true" />
          <select
            className="filter-input has-leading-icon"
            value={filters.severity}
            onChange={(event) =>
              setFilters((current) => ({ ...current, severity: event.target.value }))
            }
          >
            <option value="">All severities</option>
            {ALERT_SEVERITIES.map((item) => (
              <option key={item} value={item}>
                {item}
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
            {ALERT_STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <Layers className="filter-icon" aria-hidden="true" />
          <select
            className="filter-input has-leading-icon"
            value={filters.programCode}
            onChange={(event) =>
              setFilters((current) => ({ ...current, programCode: event.target.value }))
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

        <div className="filter-field-actions">
          <button type="submit" className="btn btn-primary">
            <SlidersHorizontal size={16} aria-hidden="true" /> Apply
          </button>
          <button type="button" className="secondary-button" onClick={onClear}>
            Clear
          </button>
        </div>
      </form>

      {loading ? <p className="info">Loading alerts...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Alert ID</th>
              <th>Type</th>
              <th>Severity</th>
              <th>Beneficiary</th>
              <th>Programme</th>
              <th>Message</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((item) => (
                <tr key={item.alertId}>
                  <td>{item.alertId}</td>
                  <td>{item.type}</td>
                  <td>{item.severity}</td>
                  <td>{item.beneficiaryId || "-"}</td>
                  <td>{item.programCode ? formatProgramLabel(item.programCode) : "-"}</td>
                  <td>{item.message}</td>
                  <td>{item.status}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="inline-action"
                        onClick={() => onStatusUpdate(item.alertId, "ACKNOWLEDGED")}
                        disabled={item.status === "RESOLVED"}
                      >
                        Acknowledge
                      </button>
                      <button
                        type="button"
                        className="inline-action"
                        onClick={() => onStatusUpdate(item.alertId, "RESOLVED")}
                        disabled={item.status === "RESOLVED"}
                      >
                        Resolve
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8}>No alerts found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default UnifiedTrackerAlertsPage;
