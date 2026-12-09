import { useState } from "react";
import { runTrackerReconciliation } from "../../services/trackerService";

function TrackerReconciliationPage() {
  const [result, setResult] = useState({ totalMismatches: 0, mismatches: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onRun = async () => {
    try {
      setLoading(true);
      const data = await runTrackerReconciliation();
      setResult(data || { totalMismatches: 0, mismatches: [] });
      setError("");
    } catch (apiError) {
      setError("Unable to run reconciliation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section>
      <header className="page-header">
        <h2>Reconciliation</h2>
        <p>Compare source-system records with unified tracker records</p>
      </header>

      <div className="details-grid">
        <div>
          <h4>Total mismatches</h4>
          <p>{result.totalMismatches}</p>
        </div>
        <div>
          <h4>Records checked</h4>
          <p>{result.recordsChecked ?? "-"}</p>
        </div>
      </div>

      <div className="table-actions">
        <button data-edit-only type="button" className="btn btn-primary" onClick={onRun} disabled={loading}>
          {loading ? "Running..." : "Run Reconciliation"}
        </button>
      </div>

      {error ? <p className="error">{error}</p> : null}

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Mismatch type</th>
              <th>Beneficiary</th>
              <th>Field/entity</th>
              <th>Source value</th>
              <th>Tracker value</th>
              <th>Recommended action</th>
            </tr>
          </thead>
          <tbody>
            {result.mismatches?.length ? (
              result.mismatches.map((item, index) => (
                <tr key={`${item.mismatchType}-${item.beneficiaryId}-${index}`}>
                  <td>{item.mismatchType}</td>
                  <td>{item.beneficiaryId || "-"}</td>
                  <td>{item.field || item.enrollmentId || "-"}</td>
                  <td>{typeof item.sourceValue === "string" ? item.sourceValue : "See source"}</td>
                  <td>{typeof item.trackerValue === "string" ? item.trackerValue : "See tracker"}</td>
                  <td>{item.recommendedAction || "Review and resolve"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>Run reconciliation to detect mismatches</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default TrackerReconciliationPage;
