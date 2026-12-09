import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { formatProgramLabel } from "../../config/constants";
import {
  getEnrollmentById,
  getEnrollmentStatusHistory,
} from "../../services/enrollmentService";

const toStatusClassName = (status = "") =>
  `portal-status-chip portal-status-${String(status).toLowerCase().replace(/_/g, "-")}`;

function PortalEnrollmentDetailPage() {
  const { enrollmentId } = useParams();
  const [enrollment, setEnrollment] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [details, events] = await Promise.all([
          getEnrollmentById(enrollmentId),
          getEnrollmentStatusHistory(enrollmentId),
        ]);
        setEnrollment(details);
        setHistory(events);
      } catch (apiError) {
        setError("Unable to load enrolment details");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [enrollmentId]);

  if (loading) {
    return <p className="info">Loading enrolment details...</p>;
  }

  if (error) {
    return <p className="error">{error}</p>;
  }

  return (
    <section className="portal-page portal-enrollment-detail-page">
      <header className="page-header">
        <h2>{enrollment.enrollmentId}</h2>
        <p>Enrolment detail, progress, and lifecycle timeline</p>
      </header>

      <div className="details-grid">
        <div>
          <h4>Beneficiary</h4>
          <p>{enrollment.beneficiaryId}</p>
        </div>
        <div>
          <h4>Programme</h4>
          <p>{formatProgramLabel(enrollment.programCode)}</p>
        </div>
        <div>
          <h4>Status</h4>
          <p>
            <span className={toStatusClassName(enrollment.status)}>{enrollment.status}</span>
          </p>
        </div>
        <div>
          <h4>Progress</h4>
          <p>
            <span className="portal-progress-pill">{enrollment.completionPercentage}%</span>
          </p>
        </div>
        <div>
          <h4>Current milestone</h4>
          <p>{enrollment.currentMilestone || "-"}</p>
        </div>
        <div>
          <h4>Coordinator</h4>
          <p>{enrollment.coordinatorName || "-"}</p>
        </div>
      </div>

      <div className="table-actions portal-inline-actions">
        <Link data-edit-only className="btn btn-primary" to={`/portal/enrollments/${enrollment.enrollmentId}/update-status`}>
          Update status
        </Link>
        <Link data-edit-only className="btn" to={`/portal/enrollments/${enrollment.enrollmentId}/milestones/new`}>
          Record milestone
        </Link>
      </div>

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Event ID</th>
              <th>Previous</th>
              <th>New</th>
              <th>Milestone</th>
              <th>Progress</th>
              <th>Time</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {history.length ? (
              history.map((event) => (
                <tr key={event.eventId}>
                  <td>{event.eventId}</td>
                  <td>
                    {event.previousStatus ? (
                      <span className={toStatusClassName(event.previousStatus)}>{event.previousStatus}</span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td>
                    <span className={toStatusClassName(event.newStatus)}>{event.newStatus}</span>
                  </td>
                  <td>{event.milestone || "-"}</td>
                  <td>
                    <span className="portal-progress-pill">{event.completionPercentage}%</span>
                  </td>
                  <td>{new Date(event.occurredAt).toLocaleString()}</td>
                  <td>{event.notes || "-"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7}>No timeline events yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default PortalEnrollmentDetailPage;
