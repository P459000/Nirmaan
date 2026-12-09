import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getEnrollments } from "../../services/enrollmentService";
import { getProgramById, getPrograms } from "../../services/programService";

const toStatusClassName = (status = "") =>
  `portal-status-chip portal-status-${String(status).toLowerCase().replace(/_/g, "-")}`;

function PortalProgrammeDetailPage() {
  const { programCode } = useParams();
  const [program, setProgram] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const allPrograms = await getPrograms();
        const matched = allPrograms.find((item) => item.code === programCode);

        if (!matched) {
          setError("Programme not found");
          return;
        }

        const [details, enrollmentRows] = await Promise.all([
          getProgramById(matched.id),
          getEnrollments({ programCode }),
        ]);

        setProgram(details);
        setRows(enrollmentRows);
      } catch (apiError) {
        setError("Unable to load programme detail");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [programCode]);

  if (loading) {
    return <p className="info">Loading programme details...</p>;
  }

  if (error) {
    return <p className="error">{error}</p>;
  }

  return (
    <section className="portal-page portal-programme-detail-page">
      <header className="page-header">
        <h2>{program.name}</h2>
        <p>{program.description}</p>
      </header>

      <div className="details-grid">
        <div>
          <h4>Programme code</h4>
          <p>{program.code}</p>
        </div>
        <div>
          <h4>Status</h4>
          <p>{program.active ? "Active" : "Inactive"}</p>
        </div>
        <div>
          <h4>Current cohort size</h4>
          <p>{rows.length}</p>
        </div>
      </div>

      <div className="table-actions portal-inline-actions">
        <Link data-edit-only className="btn" to="/portal/beneficiaries/register">
          Register beneficiary
        </Link>
        <Link data-edit-only className="btn btn-primary" to="/portal/enrollments/new">
          Create enrolment
        </Link>
      </div>

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Enrolment ID</th>
              <th>Beneficiary</th>
              <th>Status</th>
              <th>Progress</th>
              <th>Milestone</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((item) => (
                <tr key={item.enrollmentId}>
                  <td>{item.enrollmentId}</td>
                  <td>{item.beneficiaryId}</td>
                  <td>
                    <span className={toStatusClassName(item.status)}>{item.status}</span>
                  </td>
                  <td>
                    <span className="portal-progress-pill">{item.completionPercentage}%</span>
                  </td>
                  <td>{item.currentMilestone || "-"}</td>
                  <td>
                    <Link to={`/portal/enrollments/${item.enrollmentId}`}>View</Link>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>No enrolments for this programme yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default PortalProgrammeDetailPage;
