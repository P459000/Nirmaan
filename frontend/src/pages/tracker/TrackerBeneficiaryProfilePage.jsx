import { Link, NavLink, Outlet, useLocation, useParams } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Mail, Phone, Sparkles } from "lucide-react";
import {
  getTrackerBeneficiaryById,
  getTrackerJourneyById,
} from "../../services/trackerService";
import { PageErrorState, PageLoadingState } from "../../components/feedback/PageState";
import {
  calculateAge,
  formatStatusLabel,
  toJourneyStrip,
} from "./trackerUtils";

const tabs = [
  { label: "Overview", to: "" },
  { label: "Journey", to: "journey" },
  { label: "Programmes", to: "programmes" },
  { label: "Milestones", to: "milestones" },
  { label: "Documents", to: "documents" },
  { label: "Activity", to: "activity" },
];

function TrackerBeneficiaryProfilePage() {
  const { beneficiaryId } = useParams();
  const location = useLocation();
  const [profile, setProfile] = useState(null);
  const [journey, setJourney] = useState({
    enrollments: [],
    events: [],
    programSummaryCards: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsRef = useRef(null);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");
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
      setError("Unable to load beneficiary 360 profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [beneficiaryId]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (actionsRef.current && !actionsRef.current.contains(event.target)) {
        setActionsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const outletContext = useMemo(
    () => ({
      beneficiaryId,
      profile,
      journey,
      strip: toJourneyStrip(journey.enrollments),
      activeEnrollment: (journey.enrollments || [])[0] || null,
    }),
    [beneficiaryId, profile, journey],
  );

  if (loading) {
    return <PageLoadingState title="Loading beneficiary profile" />;
  }

  if (error) {
    return <PageErrorState message={error} onRetry={loadProfile} />;
  }

  if (!profile) {
    return (
      <section className="state-card">
        <h2>Beneficiary not found</h2>
        <p>This record has not been integrated yet.</p>
      </section>
    );
  }

  const initials = (profile.fullName || beneficiaryId)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  const age = calculateAge(profile.dateOfBirth);
  const locationText = [profile.location?.city, profile.location?.state]
    .filter(Boolean)
    .join(", ");
  const statusUpper = String(profile.currentStatus || "").toUpperCase();
  const statusClass = `status-chip ${
    statusUpper === "COMPLETED"
      ? "status-chip-completed"
      : statusUpper === "IN_PROGRESS"
        ? "status-chip-in-progress"
        : statusUpper === "ON_HOLD"
          ? "status-chip-on-hold"
          : statusUpper === "DROPPED_OUT"
            ? "status-chip-dropped"
            : "status-chip-enrolled"
  }`;

  return (
    <section className="tracker-beneficiary-profile-page">
      <header className="tracker-beneficiary-hero">
        <div className="tracker-beneficiary-hero-main">
          <span className="tracker-beneficiary-hero-avatar" aria-hidden="true">
            {initials || "NA"}
          </span>

          <div className="tracker-beneficiary-hero-copy">
            <div className="tracker-beneficiary-hero-title-row">
              <h2>{profile.fullName || beneficiaryId}</h2>
              <span className={statusClass}>
                {formatStatusLabel(profile.currentStatus || "REGISTERED")}
              </span>
            </div>

            <p className="tracker-beneficiary-meta-line">
              {beneficiaryId}
              {age !== "-" ? ` · ${age} yrs` : ""}
              {locationText ? ` · ${locationText}` : ""}
            </p>

            <div className="tracker-beneficiary-hero-contact-row">
              <span className="tracker-contact-chip">
                <Phone size={13} aria-hidden="true" /> {profile.phone || "-"}
              </span>
              <span className="tracker-contact-chip">
                <Mail size={13} aria-hidden="true" /> {profile.email || "-"}
              </span>
            </div>
          </div>
        </div>

        <div className="tracker-beneficiary-hero-side">
          <div className="tracker-next-action-pill">
            <Sparkles size={13} aria-hidden="true" />
            <span>
              Next Action: {journey.nextAction?.title || "Review lifecycle progress"}
            </span>
          </div>

          <div className="tracker-beneficiary-actions-menu" ref={actionsRef}>
            <button
              type="button"
              className="tracker-actions-trigger"
              aria-expanded={actionsOpen}
              aria-label={`Open actions for ${profile.fullName || beneficiaryId}`}
              onClick={() => setActionsOpen((current) => !current)}
            >
              <span>Actions</span>
              <ChevronDown size={14} aria-hidden="true" />
            </button>

            {actionsOpen ? (
              <div className="tracker-beneficiary-actions-popover">
                <Link to="journey" state={location.state} onClick={() => setActionsOpen(false)}>
                  View journey
                </Link>
                <Link to="programmes" state={location.state} onClick={() => setActionsOpen(false)}>
                  View programmes
                </Link>
                <Link to="documents" state={location.state} onClick={() => setActionsOpen(false)}>
                  View documents
                </Link>
                <Link
                  to="/tracker/recommendations"
                  state={{ beneficiaryId }}
                  onClick={() => setActionsOpen(false)}
                >
                  Open recommendations
                </Link>
                <Link
                  to="/tracker/attention"
                  state={{ beneficiaryId }}
                  onClick={() => setActionsOpen(false)}
                >
                  Open attention queue
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <nav className="tracker-beneficiary-tab-nav" aria-label="Beneficiary profile tabs">
        {tabs.map((tab) => (
          <NavLink
            key={tab.label}
            end={tab.to === ""}
            to={tab.to || "."}
            state={location.state}
            className={({ isActive }) =>
              isActive ? "tracker-profile-tab active" : "tracker-profile-tab"
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Outlet context={outletContext} />
    </section>
  );
}

export default TrackerBeneficiaryProfilePage;
