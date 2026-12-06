import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Calendar, CircleDot, Flag, NotebookPen, Percent, ShieldCheck } from "lucide-react";
import { ENROLLMENT_STATUSES, PROGRAM_MILESTONES } from "../../config/constants";
import { getEnrollmentById, updateEnrollmentStatus } from "../../services/enrollmentService";

function PortalUpdateStatusPage() {
  const navigate = useNavigate();
  const { enrollmentId } = useParams();

  const [enrollment, setEnrollment] = useState(null);
  const [form, setForm] = useState({
    status: "IN_PROGRESS",
    milestone: "",
    completionPercentage: 0,
    notes: "",
    authorizedOverride: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await getEnrollmentById(enrollmentId);
        setEnrollment(data);
        setForm({
          status: data.status,
          milestone: data.currentMilestone || "",
          completionPercentage: data.completionPercentage,
          notes: data.notes || "",
          authorizedOverride: false,
        });
      } catch (apiError) {
        setError("Unable to load enrolment status");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [enrollmentId]);

  const milestoneOptions = useMemo(
    () => (enrollment ? PROGRAM_MILESTONES[enrollment.programCode] || [] : []),
    [enrollment],
  );

  const onChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : name === "completionPercentage" ? Number(value) : value,
    }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      await updateEnrollmentStatus(enrollmentId, form);
      navigate(`/portal/enrollments/${enrollmentId}`);
    } catch (apiError) {
      const message =
        apiError?.response?.data?.errors?.join(", ") ||
        apiError?.response?.data?.message ||
        "Unable to update status";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="info">Loading status form...</p>;
  }

  return (
    <section className="portal-page portal-update-status-page">
      <header className="page-header">
        <h2>Update Programme Status</h2>
        <p>
          Saving this change will create a lifecycle event and notify the Unified Tracker.
        </p>
      </header>

      {error ? <p className="error">{error}</p> : null}

      <form className="beneficiary-form" onSubmit={onSubmit}>
        <section className="form-section">
          <div className="form-section-head">
            <h3>Status and Progress</h3>
            <p>Update lifecycle status, completion percentage, and milestone for this enrolment.</p>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="current-status">Current status</label>
              <div className="form-control-wrap">
                <CircleDot className="form-control-icon" aria-hidden="true" />
                <input id="current-status" className="form-control has-leading-icon" value={enrollment.status} disabled />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="new-status">New status</label>
              <div className="form-control-wrap">
                <CircleDot className="form-control-icon" aria-hidden="true" />
                <select id="new-status" className="form-control has-leading-icon" name="status" value={form.status} onChange={onChange}>
                  {ENROLLMENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="completion-percentage">Completion percentage</label>
              <div className="form-control-wrap">
                <Percent className="form-control-icon" aria-hidden="true" />
                <input
                  id="completion-percentage"
                  className="form-control has-leading-icon"
                  type="number"
                  min={0}
                  max={100}
                  name="completionPercentage"
                  value={form.completionPercentage}
                  onChange={onChange}
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="milestone">Milestone</label>
              <div className="form-control-wrap">
                <Flag className="form-control-icon" aria-hidden="true" />
                <input
                  id="milestone"
                  className="form-control has-leading-icon"
                  name="milestone"
                  list="portal-milestones"
                  value={form.milestone}
                  onChange={onChange}
                />
                <datalist id="portal-milestones">
                  {milestoneOptions.map((milestone) => (
                    <option key={milestone} value={milestone} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="effective-date">Effective date</label>
              <div className="form-control-wrap">
                <Calendar className="form-control-icon" aria-hidden="true" />
                <input
                  id="effective-date"
                  className="form-control has-leading-icon"
                  type="date"
                  disabled
                  value={new Date().toISOString().slice(0, 10)}
                />
              </div>
            </div>

            <div className="form-field form-field-full">
              <label className="form-label" htmlFor="status-notes">Notes</label>
              <div className="form-control-wrap">
                <NotebookPen className="form-control-icon" aria-hidden="true" />
                <textarea
                  id="status-notes"
                  className="form-control form-control-textarea has-leading-icon"
                  name="notes"
                  value={form.notes}
                  onChange={onChange}
                />
              </div>
            </div>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              name="authorizedOverride"
              checked={form.authorizedOverride}
              onChange={onChange}
            />
            <span>
              <ShieldCheck size={16} style={{ marginRight: 6, verticalAlign: "text-bottom" }} aria-hidden="true" />
              Authorised override for controlled status transitions
            </span>
          </label>
        </section>

        <div className="table-actions">
          <div className="table-actions-left">
            <Link className="btn" to={`/portal/enrollments/${enrollmentId}`}>
              Cancel
            </Link>
            <button type="button" className="btn">
              Save as draft
            </button>
          </div>
          <div className="table-actions-right">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save and send update"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}

export default PortalUpdateStatusPage;
