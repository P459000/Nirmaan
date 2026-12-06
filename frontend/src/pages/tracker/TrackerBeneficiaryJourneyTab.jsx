import { useOutletContext } from "react-router-dom";
import { formatProgramLabel } from "../../config/constants";
import { formatDateTime } from "./trackerUtils";

const getStageTone = (status = "") => {
  const normalized = String(status).toUpperCase();
  if (normalized === "COMPLETED") {
    return "completed";
  }
  if (normalized === "IN_PROGRESS") {
    return "progress";
  }
  if (normalized === "ON_HOLD") {
    return "hold";
  }
  if (normalized === "NOT_STARTED") {
    return "idle";
  }
  return "neutral";
};

function TrackerBeneficiaryJourneyTab() {
  const { strip, journey, profile } = useOutletContext();

  return (
    <section className="profile-tab-content journey-layout tracker-beneficiary-journey-tab">
      <div className="journey-main-column">
        <section className="journey-stage-grid" aria-label="Programme journey strip">
          {strip.map((stage) => (
            <article key={stage.programCode} className="journey-stage-card">
              <header className="journey-stage-card-header">
                <h4>{stage.label}</h4>
                <span className={`journey-stage-chip ${getStageTone(stage.status)}`}>{stage.status}</span>
              </header>
              <p className="journey-stage-date">{stage.dateRange}</p>
              <p className="journey-stage-milestone">{stage.milestone || "Milestone pending"}</p>
              <div className="journey-stage-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={stage.progress || 0}>
                <span
                  className="journey-stage-progress-fill"
                  style={{ width: `${Math.max(0, Math.min(100, Number(stage.progress || 0)))}%` }}
                />
              </div>
              <p className="journey-stage-progress-label">{stage.progress || 0}% completion</p>
            </article>
          ))}
          <article className="journey-stage-card">
            <header className="journey-stage-card-header">
              <h4>Employment</h4>
              <span className={`journey-stage-chip ${profile?.employmentConfirmed ? "completed" : "idle"}`}>
                {profile?.employmentConfirmed ? "CONFIRMED" : "NOT_CONFIRMED"}
              </span>
            </header>
            <p className="journey-stage-date">Outcome stage</p>
            <p className="journey-stage-milestone">
              {profile?.employmentConfirmed ? "Beneficiary employment verified" : "Awaiting hiring outcome"}
            </p>
            <div className="journey-stage-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={profile?.employmentConfirmed ? 100 : 0}>
              <span
                className="journey-stage-progress-fill"
                style={{ width: profile?.employmentConfirmed ? "100%" : "0%" }}
              />
            </div>
            <p className="journey-stage-progress-label">{profile?.employmentConfirmed ? "100% completion" : "0% completion"}</p>
          </article>
        </section>

        <section className="journey-events-panel" aria-label="Programme timeline events">
          <header className="journey-events-header">
            <h3>Programme Timeline</h3>
            <span>{journey.events?.length || 0} event(s)</span>
          </header>
          <div className="journey-events-list">
          {journey.events?.length ? (
            journey.events.map((event, index) => (
              <article key={event.eventId || `event-${index}`} className="journey-event-card">
                <span className="journey-event-dot" aria-hidden="true" />
                <div>
                <h4>{(event.eventType || "EVENT_UPDATE").replaceAll("_", " ")}</h4>
                <p>
                  <strong>Programme:</strong> {formatProgramLabel(event.programCode)}
                </p>
                <p>
                  <strong>Status:</strong> {event.status || event.newStatus || "-"}
                </p>
                <p>
                  <strong>Milestone:</strong> {event.milestone || "-"}
                </p>
                <p>
                  <strong>Source:</strong> {event.sourceSystem}
                </p>
                <p>
                  <strong>When:</strong> {formatDateTime(event.occurredAt)}
                </p>
                </div>
              </article>
            ))
          ) : (
            <p className="empty-state">No journey timeline events yet.</p>
          )}
          </div>
        </section>
      </div>

      <aside className="journey-summary-card">
        <h3>Current snapshot</h3>
        <p>
          <strong>Current programme:</strong> {profile.currentProgram ? formatProgramLabel(profile.currentProgram) : "-"}
        </p>
        <p>
          <strong>Status:</strong> {profile.currentStatus || "-"}
        </p>
        <p>
          <strong>Progress:</strong> {profile.currentCompletionPercentage ?? 0}%
        </p>
        <p>
          <strong>Next recommendation:</strong> {journey.recommendation || "Under review"}
        </p>

        <h3>Programme cards</h3>
        {(journey.programSummaryCards || []).map((card) => (
          <p key={card.programCode}>
            <strong>{card.label}:</strong> {card.status} ({card.completionPercentage}%)
          </p>
        ))}
      </aside>
    </section>
  );
}

export default TrackerBeneficiaryJourneyTab;
