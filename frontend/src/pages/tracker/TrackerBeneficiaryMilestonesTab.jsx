import { useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { formatProgramLabel } from "../../config/constants";
import { formatDate } from "./trackerUtils";

function TrackerBeneficiaryMilestonesTab() {
  const { journey, activeEnrollment } = useOutletContext();

  const milestones = useMemo(
    () => {
      if (journey.programmeTimeline?.length) {
        return journey.programmeTimeline.map((item) => ({
          id: `${item.milestone}-${item.state}`,
          milestone: item.milestone,
          programCode: activeEnrollment?.programCode,
          targetDate: null,
          completedDate: item.occurredAt,
          status: item.state,
          notes: item.note,
          createdBy: "TRACKER",
        }));
      }

      return (journey.events || [])
        .filter((event) => event.milestone)
        .map((event) => ({
          id: event.eventId,
          milestone: event.milestone,
          programCode: event.programCode,
          targetDate: null,
          completedDate: event.occurredAt,
          status: event.status || "IN_PROGRESS",
          notes: "Captured from lifecycle event",
          createdBy: event.sourceSystem,
        }));
    },
    [journey.programmeTimeline, journey.events, activeEnrollment?.programCode],
  );

  return (
    <section className="profile-tab-content">
      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Milestone</th>
              <th>Programme</th>
              <th>Target date</th>
              <th>Completed date</th>
              <th>Status</th>
              <th>Evidence or notes</th>
              <th>Created by</th>
            </tr>
          </thead>
          <tbody>
            {milestones.length ? (
              milestones.map((item) => (
                <tr key={item.id}>
                  <td>{item.milestone}</td>
                  <td>{item.programCode ? formatProgramLabel(item.programCode) : "-"}</td>
                  <td>{formatDate(item.targetDate)}</td>
                  <td>{formatDate(item.completedDate)}</td>
                  <td>{item.status}</td>
                  <td>{item.notes || "-"}</td>
                  <td>{item.createdBy}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7}>No milestones have been captured yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default TrackerBeneficiaryMilestonesTab;
