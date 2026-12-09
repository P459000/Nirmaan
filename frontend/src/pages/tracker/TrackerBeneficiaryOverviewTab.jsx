import { useOutletContext } from "react-router-dom";
import { formatProgramLabel } from "../../config/constants";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  ShieldCheck,
} from "lucide-react";
import { formatDate, formatStatusLabel, maskAadhaar } from "./trackerUtils";

function TrackerBeneficiaryOverviewTab() {
  const { profile, journey, strip = [], activeEnrollment } = useOutletContext();

  const quickStats = journey.quickStats || {
    daysInProgram: 0,
    daysInCurrentStatus: 0,
    completionPercentage: 0,
    openAlerts: 0,
  };

  const timeline = journey.programmeTimeline || [];
  const openAlerts = journey.openAlerts || [];

  const lifecycleStages = [
    ...strip.map((stage) => ({
      key: stage.programCode,
      label: stage.label,
      status: stage.status,
      progress: stage.progress || 0,
      isCompleted: String(stage.status).toUpperCase() === "COMPLETED",
      isActive:
        String(stage.status).toUpperCase() === "IN_PROGRESS" ||
        String(stage.status).toUpperCase() === "ENROLLED",
      subtitle:
        String(stage.status).toUpperCase() === "COMPLETED"
          ? "Completed · 100%"
          : String(stage.status).toUpperCase() === "NOT_STARTED"
            ? "Pending"
            : formatStatusLabel(stage.status),
    })),
    {
      key: "EMPLOYMENT",
      label: "Employment",
      status: profile?.employmentConfirmed ? "CONFIRMED" : "PENDING",
      progress: profile?.employmentConfirmed ? 100 : 0,
      isCompleted: Boolean(profile?.employmentConfirmed),
      isActive: false,
      subtitle: profile?.employmentConfirmed ? "Verified · 100%" : "Pending",
    },
  ];

  const completionPct = Math.max(
    0,
    Math.min(100, activeEnrollment?.completionPercentage ?? quickStats.completionPercentage ?? 0),
  );
  const maskedAadhaar = maskAadhaar(profile.aadhaarNumber);

  return (
    <section className="profile-tab-content tracker-beneficiary-overview-tab">
      <article className="tracker-stepper-card" aria-label="Beneficiary lifecycle progress">
        <div className="tracker-stepper-head">
          <h3>Lifecycle Progress</h3>
          <span>{journey.recommendation || "Active journey"}</span>
        </div>

        <ol className="tracker-lifecycle-stepper">
          {lifecycleStages.map((stage, index) => {
            const stateClass = stage.isCompleted
              ? "completed"
              : stage.isActive
                ? "active"
                : "idle";
            return (
              <li key={stage.key} className={`tracker-lifecycle-step ${stateClass}`}>
                <div className="tracker-step-track-row">
                  <span className="tracker-step-node" aria-hidden="true">
                    {stage.isCompleted ? (
                      <Check size={13} strokeWidth={2.75} />
                    ) : stage.isActive ? (
                      <span className="tracker-step-dot" />
                    ) : (
                      <span className="tracker-step-dot muted" />
                    )}
                  </span>
                  {index < lifecycleStages.length - 1 ? (
                    <span
                      className={`tracker-step-line${stage.isCompleted ? " filled" : ""}`}
                      aria-hidden="true"
                    />
                  ) : null}
                </div>

                <div className="tracker-step-copy">
                  <strong>{stage.label}</strong>
                  <span>{stage.subtitle}</span>
                  {stage.isActive ? (
                    <div className="tracker-step-mini-progress">
                      <div className="tracker-step-mini-track">
                        <span style={{ width: `${stage.progress}%` }} />
                      </div>
                      <small>{stage.progress}%</small>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </article>

      <div className="tracker-profile-two-col">
        <article className="tracker-profile-card">
          <div className="tracker-profile-card-head">
            <div>
              <h3>Programme Progress & Milestones</h3>
              <p>
                {activeEnrollment?.programCode
                  ? formatProgramLabel(activeEnrollment.programCode)
                  : "No active programme"}
                {activeEnrollment?.enrollmentDate
                  ? ` · Started ${formatDate(activeEnrollment.enrollmentDate)}`
                  : ""}
              </p>
            </div>
            <strong className="tracker-profile-pct">{completionPct}%</strong>
          </div>

          <div className="tracker-progress-bar-track">
            <span
              className="tracker-progress-bar-fill"
              style={{ width: `${completionPct}%` }}
            />
          </div>

          <ul className="tracker-milestone-checklist">
            {timeline.length ? (
              timeline.map((item, index) => {
                const stateUpper = String(item?.state || "PENDING").toUpperCase();
                const done = stateUpper === "COMPLETED" || stateUpper === "DONE";
                return (
                  <li key={item?.milestone || `milestone-${index}`} className={done ? "done" : ""}>
                    <span className="tracker-milestone-check" aria-hidden="true">
                      {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    </span>
                    <div>
                      <strong>{item?.milestone || "Milestone"}</strong>
                      {item?.note ? <small>{item.note}</small> : null}
                    </div>
                  </li>
                );
              })
            ) : (
              <li className="empty">
                <Circle size={16} aria-hidden="true" />
                <div>
                  <strong>{activeEnrollment?.currentMilestone || "No milestones recorded yet"}</strong>
                  <small>Milestone updates will appear here as progress is logged.</small>
                </div>
              </li>
            )}
          </ul>
        </article>

        <div className="tracker-profile-right-stack">
          <article className="tracker-profile-card">
            <h3>Quick Stats & Open Alerts</h3>
            <div className="tracker-quick-stats-row">
              <div className="tracker-quick-stat-box">
                <span>Days in Programme</span>
                <strong>{quickStats.daysInProgram}</strong>
              </div>
              <div className="tracker-quick-stat-box">
                <span>Completion</span>
                <strong>{completionPct}%</strong>
              </div>
              <div
                className={`tracker-quick-stat-box${
                  quickStats.openAlerts > 0 ? " alert-highlight" : ""
                }`}
              >
                <span>Open Alerts</span>
                <strong>
                  {quickStats.openAlerts}
                  {quickStats.openAlerts > 0 ? (
                    <AlertTriangle size={14} aria-hidden="true" />
                  ) : null}
                </strong>
              </div>
            </div>

            {openAlerts.length ? (
              <div className="tracker-profile-alert-note">
                <AlertTriangle size={14} aria-hidden="true" />
                <span>{openAlerts[0].message}</span>
              </div>
            ) : null}
          </article>

          <article className="tracker-profile-card">
            <h3>Identity & Consent</h3>
            <div className="tracker-identity-rows">
              <div className="tracker-identity-row">
                <span className="tracker-identity-label">
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>Aadhaar Number</span>
                </span>
                <strong className="tracker-identity-value">{maskedAadhaar}</strong>
              </div>

              <div className="tracker-identity-row">
                <span className="tracker-identity-label">
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>Consent Status</span>
                </span>
                <strong className={profile.consentGiven ? "text-emerald" : "text-amber"}>
                  {profile.consentGiven ? "Consent Captured" : "Pending Consent"}
                </strong>
              </div>

              <div className="tracker-identity-row">
                <span className="tracker-identity-label">
                  <span>Education</span>
                </span>
                <strong>{profile.educationLevel || "Not specified"}</strong>
              </div>

              <div className="tracker-identity-row">
                <span className="tracker-identity-label">
                  <span>Donor</span>
                </span>
                <strong>{profile.donorName || "Not specified"}</strong>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

export default TrackerBeneficiaryOverviewTab;
