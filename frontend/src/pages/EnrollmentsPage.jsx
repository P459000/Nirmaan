import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getBeneficiaries } from "../services/beneficiaryService";
import { getPrograms } from "../services/programService";
import { ENROLLMENT_STATUSES, PROGRAM_MILESTONES } from "../config/constants";
import {
  createEnrollment,
  getEnrollmentStatusHistory,
  getEnrollments,
  updateEnrollmentStatus,
} from "../services/enrollmentService";

const STATUS_OPTIONS = ENROLLMENT_STATUSES;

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

const initialStatusForm = {
  status: "IN_PROGRESS",
  milestone: "",
  completionPercentage: 0,
  notes: "",
  authorizedOverride: false,
};

function EnrollmentsPage() {
  const [searchParams] = useSearchParams();
  const prefilledBeneficiaryId = searchParams.get("beneficiaryId") || "";

  const [beneficiaries, setBeneficiaries] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [statusHistory, setStatusHistory] = useState([]);
  const [form, setForm] = useState({
    ...initialForm,
    beneficiaryId: prefilledBeneficiaryId,
  });
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(null);
  const [statusForm, setStatusForm] = useState(initialStatusForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const selectedEnrollment = useMemo(
    () =>
      enrollments.find((item) => item.enrollmentId === selectedEnrollmentId) || null,
    [enrollments, selectedEnrollmentId],
  );

  const milestoneOptions = useMemo(() => {
    if (!selectedEnrollment) {
      return [];
    }

    return PROGRAM_MILESTONES[selectedEnrollment.programCode] || [];
  }, [selectedEnrollment]);

  const loadStatusHistory = async (enrollmentId) => {
    if (!enrollmentId) {
      setStatusHistory([]);
      return;
    }

    try {
      const history = await getEnrollmentStatusHistory(enrollmentId);
      setStatusHistory(history);
    } catch (apiError) {
      setStatusHistory([]);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [beneficiaryData, programData, enrollmentData] = await Promise.all([
        getBeneficiaries(),
        getPrograms(),
        getEnrollments(),
      ]);

      setBeneficiaries(beneficiaryData);
      setPrograms(programData);
      setEnrollments(enrollmentData);
    } catch (apiError) {
      setError("Unable to load enrollment setup data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedEnrollment) {
      setStatusForm({
        status: selectedEnrollment.status,
        milestone: selectedEnrollment.currentMilestone || "",
        completionPercentage: selectedEnrollment.completionPercentage,
        notes: selectedEnrollment.notes || "",
        authorizedOverride: false,
      });

      loadStatusHistory(selectedEnrollment.enrollmentId);
    } else {
      setStatusForm(initialStatusForm);
      setStatusHistory([]);
    }
  }, [selectedEnrollment]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: name === "completionPercentage" ? Number(value) : value,
    }));
  };

  const resetCreateForm = () => {
    setForm({
      ...initialForm,
      beneficiaryId: prefilledBeneficiaryId,
    });
  };

  const resetStatusSelection = () => {
    setSelectedEnrollmentId(null);
    setStatusForm(initialStatusForm);
    setStatusHistory([]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      await createEnrollment(form);
      setSuccessMessage("Enrollment created successfully");

      await loadData();
      resetCreateForm();
    } catch (apiError) {
      const message =
        apiError?.response?.data?.errors?.join(", ") ||
        apiError?.response?.data?.message ||
        "Unable to save enrollment";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = (event) => {
    const { name, value, type, checked } = event.target;

    setStatusForm((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? checked
          : name === "completionPercentage"
            ? Number(value)
            : value,
    }));
  };

  const submitStatusUpdate = async (event) => {
    event.preventDefault();

    if (!selectedEnrollment) {
      return;
    }

    try {
      setStatusSaving(true);
      setError("");
      setSuccessMessage("");

      await updateEnrollmentStatus(selectedEnrollment.enrollmentId, statusForm);

      await loadData();
      setSuccessMessage("Enrollment status updated successfully");
      await loadStatusHistory(selectedEnrollment.enrollmentId);
    } catch (apiError) {
      const message =
        apiError?.response?.data?.errors?.join(", ") ||
        apiError?.response?.data?.message ||
        "Unable to update status";
      setError(message);
    } finally {
      setStatusSaving(false);
    }
  };

  return (
    <section>
      <header className="page-header">
        <h2>Programme Enrolment</h2>
        <p>Enrol beneficiaries into programmes and update participation records</p>
      </header>

      {loading ? <p className="info">Loading enrollment data...</p> : null}
      {error ? <p className="error">{error}</p> : null}
      {successMessage ? <p className="info">{successMessage}</p> : null}

      <form className="beneficiary-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label>
            Beneficiary
            <select
              name="beneficiaryId"
              value={form.beneficiaryId}
              onChange={handleChange}
              required
            >
              <option value="">Select beneficiary</option>
              {beneficiaries.map((beneficiary) => (
                <option key={beneficiary.beneficiaryId} value={beneficiary.beneficiaryId}>
                  {beneficiary.beneficiaryId} - {beneficiary.firstName} {beneficiary.lastName}
                </option>
              ))}
            </select>
          </label>

          <label>
            Programme
            <select name="programCode" value={form.programCode} onChange={handleChange} required>
              <option value="">Select programme</option>
              {programs.map((program) => (
                <option key={program.code} value={program.code}>
                  {program.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Enrolment Date
            <input
              type="date"
              name="enrollmentDate"
              value={form.enrollmentDate}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Coordinator
            <input
              name="coordinatorName"
              value={form.coordinatorName}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Status
            <select name="status" value={form.status} onChange={handleChange} required>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>

          <label>
            Completion Percentage
            <input
              type="number"
              min={0}
              max={100}
              name="completionPercentage"
              value={form.completionPercentage}
              onChange={handleChange}
            />
          </label>

          <label>
            Current Milestone
            <input
              name="currentMilestone"
              value={form.currentMilestone}
              onChange={handleChange}
            />
          </label>

          <label>
            Notes
            <input name="notes" value={form.notes} onChange={handleChange} />
          </label>
        </div>

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Create Enrollment"}
        </button>
      </form>

      <div className="table-wrap" style={{ marginTop: "1rem" }}>
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Enrollment ID</th>
              <th>Beneficiary ID</th>
              <th>Programme</th>
              <th>Status</th>
              <th>Progress</th>
              <th>Milestone</th>
              <th>Last Updated</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {enrollments.map((enrollment) => (
              <tr key={enrollment.enrollmentId}>
                <td>{enrollment.enrollmentId}</td>
                <td>{enrollment.beneficiaryId}</td>
                <td>{enrollment.programCode}</td>
                <td>{enrollment.status}</td>
                <td>{enrollment.completionPercentage}%</td>
                <td>{enrollment.currentMilestone || "-"}</td>
                <td>{new Date(enrollment.updatedAt).toLocaleString()}</td>
                <td>
                  <button
                    type="button"
                    className="inline-action"
                    onClick={() =>
                      setSelectedEnrollmentId(
                        selectedEnrollmentId === enrollment.enrollmentId
                          ? null
                          : enrollment.enrollmentId,
                      )
                    }
                  >
                    {selectedEnrollmentId === enrollment.enrollmentId
                      ? "Hide details"
                      : "Manage status"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedEnrollment ? (
        <section className="status-panel">
          <div className="section-head">
            <h3>Status and Progress: {selectedEnrollment.enrollmentId}</h3>
            <button
              type="button"
              className="secondary-button"
              onClick={resetStatusSelection}
            >
              Close
            </button>
          </div>

          <div className="details-grid">
            <div>
              <h4>Current Status</h4>
              <p>{selectedEnrollment.status}</p>
            </div>
            <div>
              <h4>Current Milestone</h4>
              <p>{selectedEnrollment.currentMilestone || "-"}</p>
            </div>
            <div>
              <h4>Completion Percentage</h4>
              <p>{selectedEnrollment.completionPercentage}%</p>
            </div>
            <div>
              <h4>Last Updated Time</h4>
              <p>{new Date(selectedEnrollment.updatedAt).toLocaleString()}</p>
            </div>
            <div>
              <h4>Notes</h4>
              <p>{selectedEnrollment.notes || "-"}</p>
            </div>
          </div>

          <form className="beneficiary-form" onSubmit={submitStatusUpdate}>
            <div className="form-grid">
              <label>
                New Status
                <select name="status" value={statusForm.status} onChange={handleStatusChange}>
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Milestone
                <input
                  name="milestone"
                  list="milestone-options"
                  value={statusForm.milestone}
                  onChange={handleStatusChange}
                />
                <datalist id="milestone-options">
                  {milestoneOptions.map((milestone) => (
                    <option key={milestone} value={milestone} />
                  ))}
                </datalist>
              </label>

              <label>
                Completion Percentage
                <input
                  type="number"
                  min={0}
                  max={100}
                  name="completionPercentage"
                  value={statusForm.completionPercentage}
                  onChange={handleStatusChange}
                />
              </label>

              <label>
                Notes
                <input
                  name="notes"
                  value={statusForm.notes}
                  onChange={handleStatusChange}
                />
              </label>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                name="authorizedOverride"
                checked={statusForm.authorizedOverride}
                onChange={handleStatusChange}
              />
              Authorized override for transition rule
            </label>

            <button type="submit" disabled={statusSaving}>
              {statusSaving ? "Updating..." : "Update Status"}
            </button>
          </form>

          <div className="section-head">
            <h3>Status History</h3>
          </div>

          <div className="table-wrap">
            <table className="beneficiary-table">
              <thead>
                <tr>
                  <th>Event ID</th>
                  <th>Previous Status</th>
                  <th>New Status</th>
                  <th>Milestone</th>
                  <th>Progress</th>
                  <th>Occurred At</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {statusHistory.length ? (
                  statusHistory.map((event) => (
                    <tr key={event.eventId}>
                      <td>{event.eventId}</td>
                      <td>{event.previousStatus || "-"}</td>
                      <td>{event.newStatus}</td>
                      <td>{event.milestone || "-"}</td>
                      <td>{event.completionPercentage}%</td>
                      <td>{new Date(event.occurredAt).toLocaleString()}</td>
                      <td>{event.notes || "-"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7}>No status history yet</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </section>
  );
}

export default EnrollmentsPage;
