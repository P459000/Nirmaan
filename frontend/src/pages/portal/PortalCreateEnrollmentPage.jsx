import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  CircleDot,
  Flag,
  Layers,
  NotebookPen,
  Percent,
  Plus,
  UserRound,
  Users,
} from "lucide-react";
import {
  ENROLLMENT_STATUSES,
  PROGRAM_MILESTONES,
  formatProgramLabel,
} from "../../config/constants";
import { getBeneficiaries } from "../../services/beneficiaryService";
import { createEnrollment } from "../../services/enrollmentService";
import { getPrograms } from "../../services/programService";
import { formatStatusLabel } from "../tracker/trackerUtils";

const initialForm = {
  beneficiaryId: "",
  programCode: "",
  enrollmentDate: "",
  coordinatorName: "",
  status: "ENROLLED",
  completionPercentage: 0,
  currentMilestone: "",
  notes: "",
};

const toStatusClassName = (status = "") =>
  `portal-status-chip portal-status-${String(status).toLowerCase().replace(/_/g, "-")}`;

const getInitials = (firstName = "", lastName = "") => {
  const letters = [firstName, lastName]
    .map((part) => String(part || "").trim().charAt(0).toUpperCase())
    .filter(Boolean)
    .join("");
  return letters || "NS";
};

function PortalCreateEnrollmentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefilledBeneficiaryId = searchParams.get("beneficiaryId") || "";
  const prefilledProgramCode = searchParams.get("programCode") || "";

  const [beneficiaries, setBeneficiaries] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [form, setForm] = useState({
    ...initialForm,
    beneficiaryId: prefilledBeneficiaryId,
    programCode: prefilledProgramCode,
  });
  const [loadingSetup, setLoadingSetup] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoadingSetup(true);
        const [beneficiaryData, programData] = await Promise.all([
          getBeneficiaries(),
          getPrograms(),
        ]);
        setBeneficiaries(Array.isArray(beneficiaryData) ? beneficiaryData : []);
        setPrograms(Array.isArray(programData) ? programData : []);
      } catch (apiError) {
        setError("Unable to load enrollment setup data");
      } finally {
        setLoadingSetup(false);
      }
    };

    load();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]:
        name === "completionPercentage"
          ? Math.max(0, Math.min(100, Number(value || 0)))
          : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      const enrollment = await createEnrollment(form);
      navigate(`/portal/enrollments/${enrollment.enrollmentId}`);
    } catch (apiError) {
      const message =
        apiError?.response?.data?.errors?.join(", ") ||
        apiError?.response?.data?.message ||
        "Unable to create enrollment";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const selectedBeneficiary = useMemo(
    () => beneficiaries.find((item) => item.beneficiaryId === form.beneficiaryId) || null,
    [beneficiaries, form.beneficiaryId],
  );

  const selectedProgram = useMemo(
    () => programs.find((item) => item.code === form.programCode) || null,
    [programs, form.programCode],
  );

  const suggestedMilestones = useMemo(
    () => (form.programCode ? PROGRAM_MILESTONES[form.programCode] || [] : []),
    [form.programCode],
  );

  const readinessChecks = [
    { label: "Beneficiary selected", done: Boolean(form.beneficiaryId) },
    { label: "Programme chosen", done: Boolean(form.programCode) },
    { label: "Enrollment date set", done: Boolean(form.enrollmentDate) },
    { label: "Coordinator assigned", done: Boolean(form.coordinatorName.trim()) },
  ];

  const completedChecks = readinessChecks.filter((item) => item.done).length;
  const clampedCompletion = Math.max(0, Math.min(100, Number(form.completionPercentage || 0)));

  return (
    <section className="portal-page portal-create-enrollment-page">
      <header className="portal-dash-header">
        <div>
          <div className="portal-create-enroll-title-row">
            <h2>Create Enrollment</h2>
            <span className="portal-create-enroll-badge">
              {completedChecks} of {readinessChecks.length} Required Ready
            </span>
          </div>
          <p>Assign a registered student to a programme track and configure initial progression</p>
        </div>

        <div className="portal-dash-header-actions">
          <Link className="btn portal-cta-secondary" to="/portal/enrollments">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to Enrollments</span>
          </Link>
        </div>
      </header>

      {error ? <p className="error">{error}</p> : null}

      <div className="portal-create-enroll-workspace">
        <form className="beneficiary-form portal-create-enroll-form" onSubmit={handleSubmit}>
          <section className="portal-create-enroll-section">
            <div className="form-section-head">
              <h3>Student & Programme Assignment</h3>
              <p>Choose the beneficiary, target programme track, enrollment date, and coordinator.</p>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="enroll-beneficiary">
                  Beneficiary<span className="required-mark">*</span>
                </label>
                <div className="form-control-wrap">
                  <UserRound className="form-control-icon" aria-hidden="true" />
                  <select
                    id="enroll-beneficiary"
                    className="form-control has-leading-icon"
                    name="beneficiaryId"
                    value={form.beneficiaryId}
                    onChange={handleChange}
                    disabled={loadingSetup}
                    required
                  >
                    <option value="">
                      {loadingSetup ? "Loading beneficiaries..." : "Select beneficiary"}
                    </option>
                    {beneficiaries.map((beneficiary) => (
                      <option key={beneficiary.beneficiaryId} value={beneficiary.beneficiaryId}>
                        {beneficiary.beneficiaryId} - {beneficiary.firstName} {beneficiary.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="enroll-programme">
                  Programme<span className="required-mark">*</span>
                </label>
                <div className="form-control-wrap">
                  <Layers className="form-control-icon" aria-hidden="true" />
                  <select
                    id="enroll-programme"
                    className="form-control has-leading-icon"
                    name="programCode"
                    value={form.programCode}
                    onChange={handleChange}
                    disabled={loadingSetup}
                    required
                  >
                    <option value="">
                      {loadingSetup ? "Loading programmes..." : "Select programme"}
                    </option>
                    {programs.map((program) => (
                      <option key={program.code} value={program.code}>
                        {program.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="enroll-date">
                  Enrollment date<span className="required-mark">*</span>
                </label>
                <div className="form-control-wrap">
                  <CalendarPlus className="form-control-icon" aria-hidden="true" />
                  <input
                    id="enroll-date"
                    className="form-control has-leading-icon"
                    type="date"
                    name="enrollmentDate"
                    value={form.enrollmentDate}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="enroll-coordinator">
                  Coordinator<span className="required-mark">*</span>
                </label>
                <div className="form-control-wrap">
                  <Users className="form-control-icon" aria-hidden="true" />
                  <input
                    id="enroll-coordinator"
                    className="form-control has-leading-icon"
                    name="coordinatorName"
                    placeholder="Assigned programme coordinator"
                    value={form.coordinatorName}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="portal-create-enroll-section portal-create-enroll-divider">
            <div className="form-section-head">
              <h3>Lifecycle & Initial Progression</h3>
              <p>Set initial lifecycle status, completion percentage, milestone, and coordinator notes.</p>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="enroll-status">
                  Initial status
                </label>
                <div className="form-control-wrap">
                  <CircleDot className="form-control-icon" aria-hidden="true" />
                  <select
                    id="enroll-status"
                    className="form-control has-leading-icon"
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {ENROLLMENT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {formatStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="enroll-completion">
                  Completion percentage
                </label>
                <div className="form-control-wrap">
                  <Percent className="form-control-icon" aria-hidden="true" />
                  <input
                    id="enroll-completion"
                    className="form-control has-leading-icon"
                    type="number"
                    min={0}
                    max={100}
                    name="completionPercentage"
                    value={form.completionPercentage}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-field form-field-full">
                <label className="form-label" htmlFor="enroll-milestone">
                  Milestone
                </label>
                <div className="form-control-wrap">
                  <Flag className="form-control-icon" aria-hidden="true" />
                  <input
                    id="enroll-milestone"
                    className="form-control has-leading-icon"
                    name="currentMilestone"
                    placeholder="Enter or pick an initial milestone"
                    value={form.currentMilestone}
                    onChange={handleChange}
                  />
                </div>
                {suggestedMilestones.length ? (
                  <div className="portal-create-enroll-suggestions" aria-label="Suggested milestones">
                    <span>Suggested:</span>
                    {suggestedMilestones.map((milestone) => (
                      <button
                        key={milestone}
                        type="button"
                        className={form.currentMilestone === milestone ? "is-selected" : ""}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            currentMilestone: milestone,
                          }))
                        }
                      >
                        {milestone}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="form-field form-field-full">
                <label className="form-label" htmlFor="enroll-notes">
                  Notes
                </label>
                <div className="form-control-wrap">
                  <NotebookPen className="form-control-icon" aria-hidden="true" />
                  <textarea
                    id="enroll-notes"
                    className="form-control form-control-textarea has-leading-icon"
                    name="notes"
                    placeholder="Optional onboarding remarks, batch code, or readiness notes"
                    value={form.notes}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>
          </section>

          <div className="portal-create-enroll-footer">
            <Link className="btn portal-cta-secondary" to="/portal/enrollments">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary portal-cta-btn" disabled={saving}>
              <Plus size={15} aria-hidden="true" />
              <span>{saving ? "Creating..." : "Create Enrollment"}</span>
            </button>
          </div>
        </form>

        <aside className="portal-create-enroll-rail" aria-label="Enrollment live preview">
          <div className="portal-create-enroll-preview-card">
            <div className="portal-create-enroll-preview-head">
              <span className="portal-create-enroll-avatar" aria-hidden="true">
                {selectedBeneficiary
                  ? getInitials(selectedBeneficiary.firstName, selectedBeneficiary.lastName)
                  : "ST"}
              </span>
              <div>
                <h3>
                  {selectedBeneficiary
                    ? `${selectedBeneficiary.firstName} ${selectedBeneficiary.lastName}`.trim()
                    : "Select Beneficiary"}
                </h3>
                <p>
                  {selectedBeneficiary
                    ? selectedBeneficiary.beneficiaryId
                    : "Awaiting student selection"}
                </p>
              </div>
            </div>

            {selectedProgram || form.programCode ? (
              <span className="portal-create-enroll-prog-pill">
                {selectedProgram?.name || formatProgramLabel(form.programCode)}
              </span>
            ) : null}

            <div className="portal-create-enroll-progress-block">
              <div className="portal-create-enroll-progress-meta">
                <span>Initial Completion</span>
                <strong>{clampedCompletion}%</strong>
              </div>
              <div className="portal-create-enroll-progress-track" aria-hidden="true">
                <span style={{ width: `${clampedCompletion}%` }} />
              </div>
            </div>

            <dl className="portal-create-enroll-facts">
              <div>
                <dt>Status</dt>
                <dd>
                  <span className={toStatusClassName(form.status)}>
                    {formatStatusLabel(form.status)}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Enrollment Date</dt>
                <dd>{form.enrollmentDate || "Not set"}</dd>
              </div>
              <div>
                <dt>Coordinator</dt>
                <dd>{form.coordinatorName || "Not assigned"}</dd>
              </div>
              <div>
                <dt>Milestone</dt>
                <dd>{form.currentMilestone || "Not set"}</dd>
              </div>
            </dl>

            <div className="portal-create-enroll-checklist">
              <h4>Readiness Checklist</h4>
              <ul>
                {readinessChecks.map((item) => (
                  <li key={item.label} className={item.done ? "is-done" : ""}>
                    {item.done ? (
                      <CheckCircle2 size={13} aria-hidden="true" />
                    ) : (
                      <span className="portal-create-enroll-dot" aria-hidden="true" />
                    )}
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default PortalCreateEnrollmentPage;
