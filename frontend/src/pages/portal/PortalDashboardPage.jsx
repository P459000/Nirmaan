import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BellRing,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  UserPlus,
  Users,
} from "lucide-react";
import { getBeneficiaries } from "../../services/beneficiaryService";
import { getEnrollments } from "../../services/enrollmentService";
import { getPrograms } from "../../services/programService";
import { formatProgramLabel } from "../../config/constants";
import { formatStatusLabel } from "../tracker/trackerUtils";
import { useAuth } from "../../context/AuthContext";

const PROGRAMME_META = {
  SCHOOL_ADOPTION: {
    tag: "K-12 Education",
    cohort: "Cohort Q4",
    fallbackDesc: "Learning continuity, foundational literacy, and school retention support.",
  },
  SKILL_DEVELOPMENT: {
    tag: "Vocational",
    cohort: "Batch 12",
    fallbackDesc: "Practical technical and workplace readiness training for youth.",
  },
  IMPACT_HIRING: {
    tag: "Placement",
    cohort: "Hiring Drive",
    fallbackDesc: "Interview readiness, employer matching, and sustained job placement.",
  },
};

function PortalDashboardPage() {
  const { canEdit } = useAuth();
  const [programs, setPrograms] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [programData, beneficiaryData, enrollmentData] = await Promise.all([
          getPrograms(),
          getBeneficiaries(),
          getEnrollments(),
        ]);

        setPrograms(programData);
        setBeneficiaries(beneficiaryData);
        setEnrollments(enrollmentData);
      } catch (apiError) {
        setError("Unable to load portal dashboard");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const beneficiaryNameMap = useMemo(() => {
    const map = new Map();
    beneficiaries.forEach((item) => {
      const fullName = `${item.firstName || ""} ${item.lastName || ""}`.trim();
      if (item.beneficiaryId) {
        map.set(item.beneficiaryId, fullName || item.beneficiaryId);
      }
    });
    return map;
  }, [beneficiaries]);

  const metrics = useMemo(() => {
    const now = Date.now();
    const lastSevenDays = 7 * 24 * 60 * 60 * 1000;

    return {
      registeredBeneficiaries: beneficiaries.length,
      newRegistrations: beneficiaries.filter(
        (item) => new Date(item.createdAt).getTime() >= now - lastSevenDays,
      ).length,
      activeEnrollments: enrollments.filter((item) => item.status !== "COMPLETED").length,
      completedProgrammes: enrollments.filter((item) => item.status === "COMPLETED").length,
      updatesDue: enrollments.filter((item) =>
        ["IN_PROGRESS", "ENROLLED", "ON_HOLD"].includes(item.status),
      ).length,
    };
  }, [beneficiaries, enrollments]);

  const programmeCards = useMemo(
    () =>
      programs.map((program) => {
        const programmeEnrollments = enrollments.filter(
          (item) => item.programCode === program.code,
        );
        const enrolledCount =
          programmeEnrollments.length || program.totalBeneficiaries || 0;
        const avgProgress = programmeEnrollments.length
          ? Math.round(
              programmeEnrollments.reduce(
                (sum, item) => sum + Number(item.completionPercentage || 0),
                0,
              ) / programmeEnrollments.length,
            )
          : 0;
        const meta = PROGRAMME_META[program.code] || {
          tag: "Programme",
          cohort: "Active",
          fallbackDesc: program.description,
        };

        return {
          ...program,
          enrolledCount,
          avgProgress,
          tag: meta.tag,
          cohort: meta.cohort,
          description: program.description || meta.fallbackDesc,
        };
      }),
    [programs, enrollments],
  );

  const actionQueue = useMemo(
    () =>
      enrollments
        .filter((item) => item.status !== "COMPLETED" && item.status !== "DROPPED_OUT")
        .slice(0, 5),
    [enrollments],
  );

  return (
    <section className="portal-page portal-dashboard-page">
      <header className="portal-dash-header">
        <div>
          <h2>Programme Portal Dashboard</h2>
          <p>Field operations for registration, enrolments, and milestone updates</p>
        </div>

        <div className="portal-dash-header-actions">
          {canEdit ? (
            <Link className="btn btn-primary portal-cta-btn" to="/portal/beneficiaries/register">
              <Plus size={15} aria-hidden="true" />
              Register Beneficiary
            </Link>
          ) : null}
          <Link data-edit-only className="btn portal-cta-secondary" to="/portal/enrollments/new">
            <Plus size={15} aria-hidden="true" />
            Create Enrolment
          </Link>
        </div>
      </header>

      {error ? <p className="error">{error}</p> : null}

      <section className="portal-kpi-grid" aria-label="Portal operational metrics">
        <article className="portal-kpi-card">
          <div className="portal-kpi-top">
            <span className="portal-kpi-icon" aria-hidden="true">
              <Users size={16} />
            </span>
            <h4>Registered Beneficiaries</h4>
          </div>
          <strong className="portal-kpi-value">
            {loading ? "—" : metrics.registeredBeneficiaries.toLocaleString()}
          </strong>
          <Link className="portal-kpi-link" to="/portal/beneficiaries">
            View all <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </article>

        <article className="portal-kpi-card">
          <div className="portal-kpi-top">
            <span className="portal-kpi-icon" aria-hidden="true">
              <CalendarPlus size={16} />
            </span>
            <h4>New This Week</h4>
          </div>
          <div className="portal-kpi-value-row">
            <strong className="portal-kpi-value">
              {loading ? "—" : metrics.newRegistrations.toLocaleString()}
            </strong>
            <span className="portal-kpi-badge">7 days</span>
          </div>
          <Link className="portal-kpi-link" to="/portal/updates">
            Weekly log <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </article>

        <article className="portal-kpi-card">
          <div className="portal-kpi-top">
            <span className="portal-kpi-icon" aria-hidden="true">
              <ClipboardCheck size={16} />
            </span>
            <h4>Active Enrolments</h4>
          </div>
          <strong className="portal-kpi-value">
            {loading ? "—" : metrics.activeEnrollments.toLocaleString()}
          </strong>
          <Link className="portal-kpi-link" to="/portal/enrollments">
            Manage <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </article>

        <article className="portal-kpi-card">
          <div className="portal-kpi-top">
            <span className="portal-kpi-icon" aria-hidden="true">
              <CheckCircle2 size={16} />
            </span>
            <h4>Completed Programmes</h4>
          </div>
          <strong className="portal-kpi-value">
            {loading ? "—" : metrics.completedProgrammes.toLocaleString()}
          </strong>
          <Link className="portal-kpi-link" to="/portal/programmes">
            Programmes <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </article>

        <article className="portal-kpi-card portal-kpi-card-amber">
          <div className="portal-kpi-top">
            <span className="portal-kpi-icon amber" aria-hidden="true">
              <BellRing size={16} />
            </span>
            <h4>Updates Due Today</h4>
          </div>
          <div className="portal-kpi-value-row">
            <strong className="portal-kpi-value">
              {loading ? "—" : metrics.updatesDue.toLocaleString()}
            </strong>
            {metrics.updatesDue > 0 ? (
              <span className="portal-kpi-badge amber">Action needed</span>
            ) : null}
          </div>
          <Link className="portal-kpi-link amber" to="/portal/enrollments">
            Review queue <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </article>
      </section>

      <div className="portal-dash-split">
        <section className="portal-programmes-section">
          <div className="portal-section-head">
            <h3>Active Programmes</h3>
            <Link to="/portal/programmes">View all programmes</Link>
          </div>

          <div className="portal-programme-cards-grid">
            {programmeCards.map((program) => (
              <article className="portal-programme-card-v2" key={program.id}>
                <div className="portal-programme-card-head">
                  <h4>{program.name || formatProgramLabel(program.code)}</h4>
                  <span className="portal-programme-tag">{program.tag}</span>
                </div>

                <p className="portal-programme-desc">{program.description}</p>

                <div className="portal-programme-progress-block">
                  <div className="portal-programme-progress-meta">
                    <span>{program.enrolledCount} Enrolled</span>
                    <strong>{program.avgProgress}%</strong>
                  </div>
                  <div className="portal-programme-progress-track">
                    <span
                      style={{ width: `${Math.max(4, Math.min(100, program.avgProgress))}%` }}
                    />
                  </div>
                  <span className="portal-cohort-pill">{program.cohort}</span>
                </div>

                <div className="portal-programme-actions">
                  <Link
                    className="btn portal-programme-manage-btn"
                    to={`/portal/programmes/${program.code}`}
                  >
                    Manage
                  </Link>
                  <Link data-edit-only
                    className="btn btn-primary portal-programme-enrol-btn"
                    to={`/portal/enrollments/new?programCode=${program.code}`}
                  >
                    <UserPlus size={14} aria-hidden="true" />
                    Enrol
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="portal-queue-section">
          <div className="portal-section-head">
            <h3>Today&apos;s Field Action Queue</h3>
            <Link to="/portal/updates">Updates log</Link>
          </div>

          <div className="portal-queue-card">
            <div className="portal-sync-banner">
              <span className="portal-sync-dot" aria-hidden="true" />
              <span>Portal Sync Active · {enrollments.length} records</span>
            </div>

            {actionQueue.length ? (
              <ul className="portal-queue-list">
                {actionQueue.map((item) => {
                  const studentName =
                    beneficiaryNameMap.get(item.beneficiaryId) || item.beneficiaryId;
                  return (
                    <li key={item.enrollmentId} className="portal-queue-item">
                      <div className="portal-queue-item-copy">
                        <strong>{studentName}</strong>
                        <p>
                          <span>{formatProgramLabel(item.programCode)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="portal-queue-status-pill">
                            {item.currentMilestone || formatStatusLabel(item.status)}
                          </span>
                        </p>
                      </div>
                      <Link data-edit-only
                        className="portal-queue-update-btn"
                        to={`/portal/enrollments/${item.enrollmentId}/update-status`}
                      >
                        Update Status
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="portal-queue-empty">
                All active enrolments are up to date.
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

export default PortalDashboardPage;
