import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getTrackerIntegrationEvents,
  retryTrackerIntegrationEvent,
} from "../../services/trackerService";
import { PageErrorState, PageLoadingState } from "../../components/feedback/PageState";

function TrackerIntegrationEventDetailPage() {
  const { eventId } = useParams();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEvents = async () => {
    try {
      setLoading(true);
      const data = await getTrackerIntegrationEvents({ eventId });
      setRows(data.rows || []);
      setError("");
    } catch (apiError) {
      setError("Unable to load integration event detail");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [eventId]);

  const event = useMemo(() => rows.find((item) => item.eventId === eventId), [rows, eventId]);

  const onRetry = async () => {
    try {
      await retryTrackerIntegrationEvent(eventId);
      await loadEvents();
    } catch (apiError) {
      setError("Unable to retry integration event");
    }
  };

  if (loading) {
    return <PageLoadingState title="Loading integration event" />;
  }

  if (error) {
    return <PageErrorState message={error} onRetry={loadEvents} />;
  }

  if (!event) {
    return (
      <section className="state-card">
        <h2>Integration event not found</h2>
        <p>This event may no longer be present in the monitor list.</p>
        <Link to="/tracker/integrations">Back to monitor</Link>
      </section>
    );
  }

  return (
    <section className="profile-tab-content">
      <header className="page-header">
        <h2>Integration Event Detail</h2>
        <p>{event.eventId}</p>
      </header>

      <div className="details-grid">
        <div>
          <h4>Source system</h4>
          <p>{event.sourceSystem}</p>
        </div>
        <div>
          <h4>Event type</h4>
          <p>{event.eventType || "-"}</p>
        </div>
        <div>
          <h4>Beneficiary</h4>
          <p>{event.beneficiaryId || "-"}</p>
        </div>
        <div>
          <h4>Status</h4>
          <p>{event.processingStatus}</p>
        </div>
        <div>
          <h4>Retry count</h4>
          <p>{event.retryCount}</p>
        </div>
        <div>
          <h4>Processed time</h4>
          <p>{event.processedAt ? new Date(event.processedAt).toLocaleString() : "-"}</p>
        </div>
      </div>

      <article className="state-card">
        <h3>Processing diagnostics</h3>
        <p>
          <strong>Validation result:</strong> {event.validationResult || "Recorded"}
        </p>
        <p>
          <strong>Error details:</strong> {event.errorMessage || "No error recorded"}
        </p>
        <p>
          <strong>Correlation ID:</strong> {event.eventId}
        </p>
      </article>

      <div className="table-actions">
        <button data-edit-only
          type="button"
          className="btn btn-primary"
          disabled={event.processingStatus !== "FAILED"}
          onClick={onRetry}
        >
          Retry failed event
        </button>
        <Link className="btn" to="/tracker/integrations">
          Back to monitor
        </Link>
      </div>
    </section>
  );
}

export default TrackerIntegrationEventDetailPage;
