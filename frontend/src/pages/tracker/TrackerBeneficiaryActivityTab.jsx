import { useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { formatProgramLabel } from "../../config/constants";
import { formatDateTime } from "./trackerUtils";

function TrackerBeneficiaryActivityTab() {
  const { journey } = useOutletContext();

  const activities = useMemo(
    () =>
      (journey.activityFeed || []).map((item) => ({
        id: item.eventId,
        action: item.action,
        actor: item.actor,
        programCode: item.programCode,
        time: item.occurredAt,
        before: item.beforeStatus,
        after: item.afterStatus,
        notes: item.notes,
      })),
    [journey.activityFeed],
  );

  const summary = useMemo(() => {
    const total = activities.length;
    const manual = activities.filter((item) => String(item.actor || "").toUpperCase() !== "SYSTEM").length;
    const statusChanges = activities.filter((item) => item.before || item.after).length;

    return {
      total,
      manual,
      statusChanges,
      latestTime: total ? activities[0].time : null,
    };
  }, [activities]);

  return (
    <section className="profile-tab-content tracker-beneficiary-activity-tab">
      <section className="tracker-activity-summary-grid" aria-label="Activity summary">
        <article>
          <strong>{summary.total}</strong>
          <p>Total events</p>
        </article>
        <article>
          <strong>{summary.statusChanges}</strong>
          <p>Status changes</p>
        </article>
        <article>
          <strong>{summary.manual}</strong>
          <p>Manual updates</p>
        </article>
        <article>
          <strong>{summary.latestTime ? formatDateTime(summary.latestTime) : "-"}</strong>
          <p>Latest update</p>
        </article>
      </section>

      <section className="tracker-activity-feed" aria-label="Activity timeline">
        <header className="tracker-activity-feed-header">
          <h3>Activity timeline</h3>
          <span>{activities.length} record(s)</span>
        </header>
        <div className="tracker-activity-feed-list">
        {activities.length ? (
          activities.map((item) => (
            <article key={item.id} className="tracker-activity-item">
              <span className="tracker-activity-item-dot" aria-hidden="true" />
              <div>
              <h4>{item.action}</h4>
              <p>
                <strong>By:</strong> {item.actor}
              </p>
              <p>
                <strong>Programme:</strong> {formatProgramLabel(item.programCode)}
              </p>
              <p>
                <strong>Before/After:</strong> {item.before || "-"} {" -> "} {item.after || "-"}
              </p>
              <p>
                <strong>Notes:</strong> {item.notes || "-"}
              </p>
              <p>
                <strong>Time:</strong> {formatDateTime(item.time)}
              </p>
              <p>
                <strong>Correlation ID:</strong> {item.id}
              </p>
              </div>
            </article>
          ))
        ) : (
          <p className="empty-state">No activity feed entries available.</p>
        )}
        </div>
      </section>
    </section>
  );
}

export default TrackerBeneficiaryActivityTab;
