const REPORT_COLORS = [
  "#10986a",
  "#1f7ae0",
  "#5b64d8",
  "#f59f00",
  "#ef4444",
  "#64748b",
  "#16a085",
  "#8b5cf6",
  "#94a3b8",
];

const toMonthLabel = (value = "") => {
  const [yearText, monthText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);

  if (!year || !month) {
    return value;
  }

  const date = new Date(Date.UTC(year, month - 1, 1));
  return date.toLocaleString("en-IN", { month: "short" });
};

function TrackerReportsCharts({ data, toChartProgramLabel }) {
  const monthlyItems = data.monthlyEnrollments || [];
  const statusItems = data.beneficiariesByStatus || [];
  const programmeItems = toChartProgramLabel(data.beneficiariesByProgram || []);

  const monthlyMax = Math.max(1, ...monthlyItems.map((item) => item.count || 0));
  const statusTotal = statusItems.reduce((sum, item) => sum + (item.count || 0), 0);
  const programmeMax = Math.max(1, ...programmeItems.map((item) => item.count || 0));

  return (
    <section className="tracker-reports-charts-grid">
      <article className="tracker-reports-chart-card">
        <div className="tracker-reports-chart-head">
          <h3>Beneficiaries over time</h3>
          <select className="tracker-reports-chart-select" disabled>
            <option>Monthly</option>
          </select>
        </div>

        <div className="tracker-reports-line-chart" role="img" aria-label="Beneficiaries over time">
          {monthlyItems.length ? (
            monthlyItems.map((item, index) => (
              <div key={`${item.month}-${index}`} className="tracker-reports-line-item">
                <span
                  className="tracker-reports-line-bar"
                  style={{ height: `${Math.max(8, Math.round(((item.count || 0) / monthlyMax) * 100))}%` }}
                />
                <small>{toMonthLabel(item.month)}</small>
              </div>
            ))
          ) : (
            <p className="tracker-overview-muted">No trend data available.</p>
          )}
        </div>
      </article>

      <article className="tracker-reports-chart-card">
        <div className="tracker-reports-chart-head">
          <h3>Programme outcomes</h3>
        </div>

        <div className="tracker-reports-donut-wrap">
          <div
            className="tracker-reports-donut"
            style={{
              background: `conic-gradient(${statusItems
                .map((item, index) => {
                  const previous = statusItems
                    .slice(0, index)
                    .reduce((sum, entry) => sum + (entry.count || 0), 0);
                  const current = previous + (item.count || 0);
                  const start = statusTotal ? Math.round((previous / statusTotal) * 100) : 0;
                  const end = statusTotal ? Math.round((current / statusTotal) * 100) : 0;
                  return `${REPORT_COLORS[index % REPORT_COLORS.length]} ${start}% ${end}%`;
                })
                .join(", ") || "#e8efeb 0% 100%"}`,
            }}
          >
            <span>
              <strong>{data.totalBeneficiaries || 0}</strong>
              <small>Total</small>
            </span>
          </div>

          <div className="tracker-reports-donut-legend">
            {statusItems.map((item, index) => (
              <div key={item.status} className="tracker-reports-donut-item">
                <span
                  className="tracker-reports-donut-dot"
                  style={{ backgroundColor: REPORT_COLORS[index % REPORT_COLORS.length] }}
                />
                <span>{item.status}</span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </div>
      </article>

      <article className="tracker-reports-chart-card">
        <div className="tracker-reports-chart-head">
          <h3>Programme comparison</h3>
          <select className="tracker-reports-chart-select" disabled>
            <option>Beneficiaries</option>
          </select>
        </div>

        <div className="tracker-reports-programme-bars">
          {programmeItems.map((item) => (
            <div key={item.programCode} className="tracker-reports-programme-row">
              <span>{item.label}</span>
              <div className="tracker-reports-programme-track" aria-hidden="true">
                <span
                  className="tracker-reports-programme-fill"
                  style={{ width: `${Math.max(6, Math.round(((item.count || 0) / programmeMax) * 100))}%` }}
                />
              </div>
              <strong>{item.count}</strong>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}

export default TrackerReportsCharts;
