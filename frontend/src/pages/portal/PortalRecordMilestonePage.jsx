import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Calendar, CircleDot, Flag, NotebookPen, Percent, Users } from "lucide-react";
import { PROGRAM_MILESTONES } from "../../config/constants";
import { getEnrollmentById, updateEnrollmentStatus } from "../../services/enrollmentService";

function PortalRecordMilestonePage() {
  const navigate = useNavigate();
  const { enrollmentId } = useParams();
  const [enrollment, setEnrollment] = useState(null);
  const [form, setForm] = useState({
    milestone: "",
    completionPercentage: 0,
    notes: "",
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
          milestone: data.currentMilestone || "",
          completionPercentage: data.completionPercentage,
          notes: data.notes || "",
        });
      } catch (apiError) {
        setError("Unable to load enrolment for milestone update");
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
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: name === "completionPercentage" ? Number(value) : value,
    }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      await updateEnrollmentStatus(enrollmentId, {
        status: enrollment.status,
        milestone: form.milestone,
        completionPercentage: form.completionPercentage,
        notes: form.notes,
      });
      navigate(`/portal/enrollments/${enrollmentId}`);
    } catch (apiError) {
      const message =
        apiError?.response?.data?.errors?.join(", ") ||
        apiError?.response?.data?.message ||
        "Unable to save milestone";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="info">Loading milestone form...</p>;
  }

  return (
    <section className="portal-page portal-record-milestone-page">
      <header className="page-header">
        <h2>Record Milestone</h2>
        <p>Add milestone, date, and supporting notes for this enrolment</p>
      </header>

      {error ? <p className="error">{error}</p> : null}

      <form className="beneficiary-form" onSubmit={onSubmit}>
        <section className="form-section">
          <div className="form-section-head">
            <h3>Milestone Details</h3>
            <p>Capture milestone completion and supporting notes for this programme journey.</p>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="milestone-programme">Programme</label>
              <div className="form-control-wrap">
                <Users className="form-control-icon" aria-hidden="true" />
                <input id="milestone-programme" className="form-control has-leading-icon" value={enrollment.programCode} disabled />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="milestone-current-status">Current status</label>
              <div className="form-control-wrap">
                <CircleDot className="form-control-icon" aria-hidden="true" />
                <input id="milestone-current-status" className="form-control has-leading-icon" value={enrollment.status} disabled />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="milestone-entry">
                Milestone<span className="required-mark">*</span>
              </label>
              <div className="form-control-wrap">
                <Flag className="form-control-icon" aria-hidden="true" />
                <input
                  id="milestone-entry"
                  className="form-control has-leading-icon"
                  name="milestone"
                  list="portal-milestones-add"
                  value={form.milestone}
                  onChange={onChange}
                  required
                />
                <datalist id="portal-milestones-add">
                  {milestoneOptions.map((milestone) => (
                    <option key={milestone} value={milestone} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="milestone-date">Date achieved</label>
              <div className="form-control-wrap">
                <Calendar className="form-control-icon" aria-hidden="true" />
                <input
                  id="milestone-date"
                  className="form-control has-leading-icon"
                  type="date"
                  disabled
                  value={new Date().toISOString().slice(0, 10)}
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="milestone-completion">Completion percentage</label>
              <div className="form-control-wrap">
                <Percent className="form-control-icon" aria-hidden="true" />
                <input
                  id="milestone-completion"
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

            <div className="form-field form-field-full">
              <label className="form-label" htmlFor="milestone-notes">Notes or evidence</label>
              <div className="form-control-wrap">
                <NotebookPen className="form-control-icon" aria-hidden="true" />
                <textarea
                  id="milestone-notes"
                  className="form-control form-control-textarea has-leading-icon"
                  name="notes"
                  value={form.notes}
                  onChange={onChange}
                />
              </div>
            </div>
          </div>
        </section>

        <div className="table-actions">
          <div className="table-actions-left">
            <Link className="btn" to={`/portal/enrollments/${enrollmentId}`}>
              Cancel
            </Link>
          </div>
          <div className="table-actions-right">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save milestone"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}

export default PortalRecordMilestonePage;
