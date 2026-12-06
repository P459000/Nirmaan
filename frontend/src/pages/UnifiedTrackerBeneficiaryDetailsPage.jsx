import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { formatProgramLabel } from "../config/constants";
import {
  getTrackerBeneficiaryById,
  getTrackerJourneyById,
} from "../services/trackerService";

const formatDate = (value) => {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleDateString();
};

const formatDateTime = (value) => {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleString();
};

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) {
    return "-";
  }

  const dob = new Date(dateOfBirth);
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDelta = now.getMonth() - dob.getMonth();

  if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }

  return age;
};

function UnifiedTrackerBeneficiaryDetailsPage() {
  const { beneficiaryId } = useParams();
  const [profile, setProfile] = useState(null);
  const [journey, setJourney] = useState({
    enrollments: [],
    events: [],
    programSummaryCards: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [beneficiary, journeyData] = await Promise.all([
          getTrackerBeneficiaryById(beneficiaryId),
          getTrackerJourneyById(beneficiaryId),
        ]);

        setProfile(beneficiary);
        setJourney(
          journeyData || {
            enrollments: [],
            events: [],
            programSummaryCards: [],
          },
        );
      } catch (apiError) {
        setError("Unable to load unified beneficiary profile");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [beneficiaryId]);

  return (
    <section>
      <header className="page-header">
        <h2>Unified Profile: {beneficiaryId}</h2>
        <p>Cross-programme profile and lifecycle view</p>
      </header>

      {loading ? <p className="info">Loading unified profile...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      {!loading && !profile ? (
        <p className="empty-state">
          This beneficiary has not been integrated into unified tracker yet.
        </p>
      ) : null}

      {profile ? (
        <>
          <div className="details-grid">
            <div>
              <h4>Full Name</h4>
              <p>{profile.fullName || "-"}</p>
            </div>
            <div>
              <h4>Phone</h4>
              <p>{profile.phone || "-"}</p>
            </div>
            <div>
              <h4>Email</h4>
              <p>{profile.email || "-"}</p>
            </div>
            <div>
              <h4>Date of Birth</h4>
              <p>{formatDate(profile.dateOfBirth)}</p>
            </div>
            <div>
              <h4>Age</h4>
              <p>{calculateAge(profile.dateOfBirth)}</p>
            </div>
            <div>
              <h4>Current Programme</h4>
              <p>
                {profile.currentProgram ? formatProgramLabel(profile.currentProgram) : "-"}
              </p>
            </div>
            <div>
              <h4>Current Status</h4>
              <p>{profile.currentStatus || "-"}</p>
            </div>
            <div>
              <h4>Education</h4>
              <p>{profile.educationLevel || "-"}</p>
            </div>
            <div>
              <h4>Location</h4>
              <p>
                {[
                  profile.location?.city,
                  profile.location?.district,
                  profile.location?.state,
                ]
                  .filter(Boolean)
                  .join(", ") || "-"}
              </p>
            </div>
            <div>
              <h4>Last Updated</h4>
              <p>{formatDateTime(profile.lastUpdatedAt || profile.updatedAt)}</p>
            </div>
          </div>

          <div className="section-head">
            <h3>Programme Summary</h3>
          </div>

          <div className="program-grid">
            {journey.programSummaryCards?.map((card) => (
              <article key={card.programCode} className="program-card">
                <h3>{card.label}</h3>
                <p>
                  <strong>Status:</strong> {card.status}
                </p>
                <p>
                  <strong>Progress:</strong> {card.completionPercentage}%
                </p>
                <p>
                  <strong>Milestone:</strong> {card.currentMilestone || "-"}
                </p>
                <p>
                  <strong>Source:</strong> {card.sourceSystem}
                </p>
                <p>
                  <strong>Updated:</strong> {formatDateTime(card.lastUpdatedAt)}
                </p>
              </article>
            ))}
          </div>

          <div className="section-head">
            <h3>Programme Journey</h3>
          </div>

          <div className="table-wrap">
            <table className="beneficiary-table">
              <thead>
                <tr>
                  <th>Programme</th>
                  <th>Status</th>
                  <th>Progress</th>
                  <th>Milestone</th>
                </tr>
              </thead>
              <tbody>
                {journey.enrollments?.length ? (
                  journey.enrollments.map((item) => (
                    <tr key={item.enrollmentId}>
                      <td>{formatProgramLabel(item.programCode)}</td>
                      <td>{item.status}</td>
                      <td>{item.completionPercentage}%</td>
                      <td>{item.currentMilestone || "-"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4}>No unified enrollment journey available yet</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="section-head">
            <h3>Lifecycle Timeline</h3>
          </div>

          <div className="timeline-list">
            {journey.events?.length ? (
              journey.events.map((event) => (
                <article key={event.eventId} className="timeline-item">
                  <h4>{event.eventType}</h4>
                  <p>
                    <strong>Programme:</strong> {formatProgramLabel(event.programCode)}
                  </p>
                  <p>
                    <strong>Status:</strong> {event.status || "-"}
                  </p>
                  <p>
                    <strong>Milestone:</strong> {event.milestone || "-"}
                  </p>
                  <p>
                    <strong>Source:</strong> {event.sourceSystem}
                  </p>
                  <p>
                    <strong>Occurred:</strong> {formatDateTime(event.occurredAt)}
                  </p>
                </article>
              ))
            ) : (
              <p className="empty-state">No lifecycle timeline events available yet</p>
            )}
          </div>
        </>
      ) : null}
    </section>
  );
}

export default UnifiedTrackerBeneficiaryDetailsPage;
