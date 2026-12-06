const STATUS_COLORS = ["#1f7a8c", "#2b8a3e", "#c2255c", "#364fc7", "#f59f00", "#0f766e", "#5f3dc4"];

function NumberBarChart({ items, labelKey, valueKey, color = "#1f7a8c", suffix = "" }) {
  const maxValue = Math.max(1, ...items.map((item) => Number(item[valueKey] || 0)));

  return (
    <div className="simple-chart-list" role="img" aria-label="Bar chart">
      {items.map((item, index) => {
        const value = Number(item[valueKey] || 0);
        const width = Math.max((value / maxValue) * 100, value > 0 ? 3 : 0);
        return (
          <div key={`${item[labelKey]}-${index}`} className="simple-chart-row">
            <span className="simple-chart-label">{item[labelKey]}</span>
            <div className="simple-chart-bar-track" aria-hidden="true">
              <span className="simple-chart-bar-fill" style={{ width: `${width}%`, backgroundColor: color }} />
            </div>
            <span className="simple-chart-value">{value}{suffix}</span>
          </div>
        );
      })}
    </div>
  );
}

function StackedDistributionChart({ items, labelKey, valueKey }) {
  const total = items.reduce((sum, item) => sum + Number(item[valueKey] || 0), 0);

  return (
    <div className="simple-distribution" role="img" aria-label="Distribution chart">
      <div className="simple-distribution-track" aria-hidden="true">
        {items.map((item, index) => {
          const value = Number(item[valueKey] || 0);
          const width = total > 0 ? (value / total) * 100 : 0;
          return (
            <span
              key={`${item[labelKey]}-${index}`}
              className="simple-distribution-segment"
              style={{ width: `${width}%`, backgroundColor: STATUS_COLORS[index % STATUS_COLORS.length] }}
            />
          );
        })}
      </div>
      <div className="simple-distribution-legend">
        {items.map((item, index) => {
          const value = Number(item[valueKey] || 0);
          const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
          return (
            <div key={`${item[labelKey]}-${index}`} className="simple-distribution-item">
              <span
                className="simple-distribution-dot"
                style={{ backgroundColor: STATUS_COLORS[index % STATUS_COLORS.length] }}
              />
              <span>{item[labelKey]}</span>
              <strong>{value} ({percentage}%)</strong>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SparklineChart({ points, labelKey, valueKey, color = "#c2255c" }) {
  const width = 520;
  const height = 180;
  const padding = 18;
  const values = points.map((point) => Number(point[valueKey] || 0));
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const xStep = points.length > 1 ? (width - padding * 2) / (points.length - 1) : 0;
  const yRange = Math.max(max - min, 1);

  const chartPoints = points.map((point, index) => {
    const value = Number(point[valueKey] || 0);
    const x = padding + index * xStep;
    const y = height - padding - ((value - min) / yRange) * (height - padding * 2);
    return { x, y, label: point[labelKey], value };
  });

  const polylinePoints = chartPoints.map((point) => `${point.x},${point.y}`).join(" ");

  return (
    <div className="simple-sparkline" role="img" aria-label="Trend line chart">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
        <polyline className="simple-sparkline-line" points={polylinePoints} style={{ stroke: color }} />
        {chartPoints.map((point) => (
          <circle key={`${point.label}-${point.x}`} cx={point.x} cy={point.y} r="3" fill={color} />
        ))}
      </svg>
      <div className="simple-sparkline-labels">
        {chartPoints.map((point) => (
          <span key={`${point.label}-${point.value}`}>
            {point.label}: {point.value}
          </span>
        ))}
      </div>
    </div>
  );
}

function TrackerDashboardCharts({ data, toChartProgramLabel }) {
  return (
    <div className="chart-grid">
      <article className="chart-card">
        <h3>Beneficiaries by Programme</h3>
        <NumberBarChart
          items={toChartProgramLabel(data.beneficiariesByProgram || [])}
          labelKey="label"
          valueKey="count"
          color="#1f7a8c"
        />
      </article>

      <article className="chart-card">
        <h3>Beneficiaries by Status</h3>
        <StackedDistributionChart
          items={data.beneficiariesByStatus || []}
          labelKey="status"
          valueKey="count"
        />
      </article>

      <article className="chart-card">
        <h3>Monthly Enrollments</h3>
        <SparklineChart points={data.monthlyEnrollments || []} labelKey="month" valueKey="count" color="#c2255c" />
      </article>

      <article className="chart-card">
        <h3>Programme Completion Rate</h3>
        <NumberBarChart
          items={toChartProgramLabel(data.programmeCompletionRates || [])}
          labelKey="label"
          valueKey="completionRate"
          color="#2b8a3e"
          suffix="%"
        />
      </article>

      <article className="chart-card chart-card-wide">
        <h3>Movement Between Programmes</h3>
        <NumberBarChart
          items={data.movementBetweenPrograms || []}
          labelKey="transition"
          valueKey="count"
          color="#364fc7"
        />
      </article>
    </div>
  );
}

export default TrackerDashboardCharts;
