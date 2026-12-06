import { useEffect, useState } from "react";
import { CircleDot, RefreshCw, SlidersHorizontal } from "lucide-react";
import {
  getTrackerIntegrationEvents,
  retryTrackerIntegrationEvent,
  runTrackerReconciliation,
} from "../services/trackerService";

const INTEGRATION_STATUSES = [
  "RECEIVED",
  "PROCESSING",
  "PROCESSED",
  "FAILED",
  "DUPLICATE",
  "RETRY_PENDING",
];

function UnifiedTrackerIntegrationMonitorPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [rows, setRows] = useState([]);
  const [reconciliation, setReconciliation] = useState({ totalMismatches: 0, mismatches: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEvents = async (status = "") => {
    try {
      setLoading(true);
      const data = await getTrackerIntegrationEvents(status ? { status } : {});
      setRows(data);
      setError("");
    } catch (apiError) {
      setError("Unable to load integration events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents("");
  }, []);

  const onApplyStatusFilter = async (event) => {
    event.preventDefault();
    await loadEvents(statusFilter);
  };

  const onRetry = async (eventId) => {
    try {
      await retryTrackerIntegrationEvent(eventId);
      await loadEvents(statusFilter);
    } catch (apiError) {
      setError("Unable to retry integration event");
    }
  };

  const onRunReconciliation = async () => {
    try {
      const result = await runTrackerReconciliation();
      setReconciliation(result);
      setError("");
    } catch (apiError) {
      setError("Unable to run reconciliation");
    }
  };

  return (
    <section>
      <header className="page-header">
        <h2>Integration Monitor</h2>
        <p>Webhook processing, retries, and reconciliation visibility</p>
      </header>

      <form className="search-row" onSubmit={onApplyStatusFilter}>
        <div className="filter-field">
          <CircleDot className="filter-icon" aria-hidden="true" />
          <select
            className="filter-input has-leading-icon"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">All statuses</option>
            {INTEGRATION_STATUSES.map((status) => (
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
          <button type="button" className="secondary-button" onClick={onRunReconciliation}>
            <RefreshCw size={16} aria-hidden="true" /> Run Reconciliation
          </button>
        </div>
      </form>

      {loading ? <p className="info">Loading integration events...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Event ID</th>
              <th>Source</th>
              <th>Type</th>
              <th>Beneficiary</th>
              <th>Status</th>
              <th>Retry Count</th>
              <th>Error</th>
              <th>Processed At</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((item) => (
                <tr key={`${item.sourceSystem}-${item.eventId}`}>
                  <td>{item.eventId}</td>
                  <td>{item.sourceSystem}</td>
                  <td>{item.eventType || "-"}</td>
                  <td>{item.beneficiaryId || "-"}</td>
                  <td>{item.processingStatus}</td>
                  <td>{item.retryCount}</td>
                  <td>{item.errorMessage || "-"}</td>
                  <td>{item.processedAt ? new Date(item.processedAt).toLocaleString() : "-"}</td>
                  <td>
                    <button
                      type="button"
                      className="inline-action"
                      disabled={item.processingStatus !== "FAILED"}
                      onClick={() => onRetry(item.eventId)}
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={9}>No integration events found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="section-head">
        <h3>Reconciliation Results</h3>
      </div>

      <p className="info">Total mismatches: {reconciliation.totalMismatches}</p>

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Mismatch Type</th>
              <th>Beneficiary</th>
              <th>Enrollment</th>
              <th>Source Value</th>
              <th>Tracker Value</th>
              <th>Recommended Action</th>
            </tr>
          </thead>
          <tbody>
            {reconciliation.mismatches?.length ? (
              reconciliation.mismatches.map((item, index) => (
                <tr key={`${item.mismatchType}-${item.beneficiaryId}-${index}`}>
                  <td>{item.mismatchType}</td>
                  <td>{item.beneficiaryId || "-"}</td>
                  <td>{item.enrollmentId || "-"}</td>
                  <td>{typeof item.sourceValue === "string" ? item.sourceValue : "See source"}</td>
                  <td>{typeof item.trackerValue === "string" ? item.trackerValue : "See tracker"}</td>
                  <td>{item.recommendedAction}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>Run reconciliation to detect data mismatches</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default UnifiedTrackerIntegrationMonitorPage;
