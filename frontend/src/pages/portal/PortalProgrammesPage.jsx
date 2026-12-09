import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardList,
  Layers,
  PlayCircle,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { formatProgramLabel } from "../../config/constants";
import { getEnrollments } from "../../services/enrollmentService";
import { getPrograms } from "../../services/programService";

const PROGRAMME_META = {
  SCHOOL_ADOPTION: {
    tag: "K-12 Education",
    cohort: "Cohort Q4",
    tone: "tone-blue",
    fallbackDesc: "Learning continuity, foundational literacy, and school retention support.",
  },
  SKILL_DEVELOPMENT: {
    tag: "Vocational",
    cohort: "Batch 12",
    tone: "tone-emerald",
    fallbackDesc: "Practical technical and workplace readiness training for youth.",
  },
  IMPACT_HIRING: {
    tag: "Placement",
    cohort: "Hiring Drive",
    tone: "tone-amber",
    fallbackDesc: "Interview readiness, employer matching, and sustained job placement.",
  },
};

function PortalProgrammesPage() {
  const [programs, setPrograms] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState("ALL");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [programData, enrollmentData] = await Promise.all([getPrograms(), getEnrollments()]);
        setPrograms(Array.isArray(programData) ? programData : []);
        setEnrollments(Array.isArray(enrollmentData) ? enrollmentData : []);
        setError("");
      } catch (apiError) {
        setError("Unable to load programmes");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const summary = useMemo(
    () => ({
      programmes: programs.length,
      totalEnrollments: enrollments.length,
      inProgress: enrollments.filter((item) => item.status === "IN_PROGRESS").length,
      completed: enrollments.filter((item) => item.status === "COMPLETED").length,
    }),
    [programs, enrollments],
  );

  const enrichedPrograms = useMemo(
    () =>
      programs.map((program) => {
        const rows = enrollments.filter((item) => item.programCode === program.code);
        const avgProgress = rows.length
          ? Math.round(
              rows.reduce((sum, item) => sum + Number(item.completionPercentage || 0), 0) /
                rows.length,
            )
          : 0;
        const meta = PROGRAMME_META[program.code] || {
          tag: "Programme",
          cohort: "Active",
          tone: "tone-blue",
          fallbackDesc: program.description,
        };

        return {
          ...program,
          meta,
          avgProgress,
          stats: {
            total: rows.length,
            enrolled: rows.filter((item) =>
              ["ENROLLED", "ONBOARDED", "ELIGIBLE", "REGISTERED"].includes(item.status),
            ).length,
            inProgress: rows.filter((item) => item.status === "IN_PROGRESS").length,
            completed: rows.filter((item) => item.status === "COMPLETED").length,
          },
        };
      }),
    [programs, enrollments],
  );

  const visiblePrograms = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return enrichedPrograms.filter((program) => {
      if (selectedCode !== "ALL" && program.code !== selectedCode) return false;
      if (!query) return true;
      const haystack = [
        program.name,
        program.code,
        program.description,
        program.meta.tag,
        program.meta.cohort,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [enrichedPrograms, selectedCode, searchQuery]);

  const hasFilters = selectedCode !== "ALL" || Boolean(searchQuery.trim());

  return (
    <section className="portal-page portal-programmes-page">
      <header className="portal-dash-header">
        <div>
          <h2>Programme Directory</h2>
          <p>School Adoption, Skill Development, and Impact Hiring operational cards</p>
        </div>

        <div className="portal-dash-header-actions">
          <Link className="btn portal-cta-secondary" to="/portal/enrollments">
            <ClipboardList size={14} aria-hidden="true" />
            <span>View Enrollments</span>
          </Link>
          <Link data-edit-only className="btn btn-primary portal-cta-btn" to="/portal/enrollments/new">
            <Plus size={15} aria-hidden="true" />
            <span>Create Enrollment</span>
          </Link>
        </div>
      </header>

      <section className="portal-prog-kpi-grid" aria-label="Programme operational metrics">
        <article className="portal-prog-kpi-card">
          <div className="portal-prog-kpi-head">
            <p>Active Programmes</p>
            <span className="portal-prog-kpi-icon tone-blue" aria-hidden="true">
              <Layers size={15} />
            </span>
          </div>
          <strong>{summary.programmes}</strong>
        </article>

        <article className="portal-prog-kpi-card">
          <div className="portal-prog-kpi-head">
            <p>Total Beneficiaries</p>
            <span className="portal-prog-kpi-icon tone-teal" aria-hidden="true">
              <BriefcaseBusiness size={15} />
            </span>
          </div>
          <strong>{summary.totalEnrollments}</strong>
        </article>

        <article className="portal-prog-kpi-card">
          <div className="portal-prog-kpi-head">
            <p>In Progress</p>
            <span className="portal-prog-kpi-icon tone-info" aria-hidden="true">
              <PlayCircle size={15} />
            </span>
          </div>
          <strong>{summary.inProgress}</strong>
        </article>

        <article className="portal-prog-kpi-card tone-emerald">
          <div className="portal-prog-kpi-head">
            <p>Completed / Placed</p>
            <span className="portal-prog-kpi-icon tone-green" aria-hidden="true">
              <CheckCircle2 size={15} />
            </span>
          </div>
          <strong>{summary.completed}</strong>
        </article>
      </section>

      <div className="portal-prog-toolbar-card">
        <div className="portal-prog-tabs" role="tablist" aria-label="Filter programmes">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCode === "ALL"}
            className={selectedCode === "ALL" ? "is-active" : ""}
            onClick={() => setSelectedCode("ALL")}
          >
            <span>All Tracks</span>
            <span className="portal-prog-tab-count">{programs.length}</span>
          </button>
          {programs.map((program) => (
            <button
              key={program.code}
              type="button"
              role="tab"
              aria-selected={selectedCode === program.code}
              className={selectedCode === program.code ? "is-active" : ""}
              onClick={() => setSelectedCode(program.code)}
            >
              <span>{formatProgramLabel(program.code) || program.name}</span>
            </button>
          ))}
        </div>

        <div className="portal-prog-controls-right">
          <div className="portal-prog-search">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search programme, track, or code..."
              aria-label="Search programmes"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
          {hasFilters ? (
            <button
              type="button"
              className="portal-prog-reset-btn"
              onClick={() => {
                setSelectedCode("ALL");
                setSearchQuery("");
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {loading ? <p className="info">Loading programmes...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <div className="portal-prog-directory-grid">
        {visiblePrograms.length ? (
          visiblePrograms.map((program) => (
            <article className="portal-prog-card" key={program.id || program.code}>
              <div className="portal-prog-card-top">
                <div className="portal-prog-badges">
                  <span className={`portal-prog-tag ${program.meta.tone}`}>{program.meta.tag}</span>
                  <span className="portal-cohort-pill">{program.meta.cohort}</span>
                </div>
                <code className="portal-prog-code-chip">{program.code}</code>
              </div>

              <div className="portal-prog-copy">
                <h3>{program.name}</h3>
                <p>{program.description || program.meta.fallbackDesc}</p>
              </div>

              <div className="portal-prog-progress-block">
                <div className="portal-prog-progress-meta">
                  <span>Average Milestone Progress</span>
                  <strong>{program.avgProgress}%</strong>
                </div>
                <div className="portal-prog-progress-track" aria-hidden="true">
                  <span style={{ width: `${program.avgProgress}%` }} />
                </div>
              </div>

              <div className="portal-prog-stat-grid">
                <div className="portal-prog-stat-box">
                  <span>Total Beneficiaries</span>
                  <strong>{program.stats.total}</strong>
                </div>
                <div className="portal-prog-stat-box">
                  <span>Pipeline / Enrolled</span>
                  <strong>{program.stats.enrolled}</strong>
                </div>
                <div className="portal-prog-stat-box">
                  <span>In Progress</span>
                  <strong>{program.stats.inProgress}</strong>
                </div>
                <div className="portal-prog-stat-box is-success">
                  <span>Completed / Placed</span>
                  <strong>{program.stats.completed}</strong>
                </div>
              </div>

              <div className="portal-prog-card-actions">
                <Link
                  className="btn portal-cta-secondary portal-prog-manage-btn"
                  to={`/portal/programmes/${program.code}`}
                >
                  <SlidersHorizontal size={14} aria-hidden="true" />
                  <span>Manage</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
                <Link data-edit-only
                  className="btn btn-primary portal-cta-btn portal-prog-enrol-btn"
                  to="/portal/enrollments/new"
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>Enrol</span>
                </Link>
              </div>
            </article>
          ))
        ) : (
          <div className="portal-prog-empty-state">
            <p>No programmes match the active filter.</p>
          </div>
        )}
      </div>
    </section>
  );
}

export default PortalProgrammesPage;
