import { useOutletContext } from "react-router-dom";
import { formatProgramLabel } from "../../config/constants";
import { formatDate } from "./trackerUtils";

function TrackerBeneficiaryProgrammesTab() {
  const { journey } = useOutletContext();

  return (
    <section className="profile-tab-content">
      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Programme</th>
              <th>Enrolment ID</th>
              <th>Enrolment date</th>
              <th>Status</th>
              <th>Completion %</th>
              <th>Coordinator</th>
              <th>Completion date</th>
              <th>Outcome</th>
            </tr>
          </thead>
          <tbody>
            {journey.enrollments?.length ? (
              journey.enrollments.map((item) => (
                <tr key={item.enrollmentId}>
                  <td>{formatProgramLabel(item.programCode)}</td>
                  <td>{item.enrollmentId}</td>
                  <td>{formatDate(item.enrollmentDate)}</td>
                  <td>
                    <span
                      className={`status-chip ${
                        item.status === "COMPLETED"
                          ? "status-chip-completed"
                          : item.status === "IN_PROGRESS"
                            ? "status-chip-in-progress"
                            : "status-chip-enrolled"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td>{item.completionPercentage ?? 0}%</td>
                  <td>{item.coordinatorName || "-"}</td>
                  <td>{formatDate(item.completionDate)}</td>
                  <td>{item.outcome || "-"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8}>No programme enrolments found for this beneficiary.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default TrackerBeneficiaryProgrammesTab;
