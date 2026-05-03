import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { vacancyData } from "../data/portalData";

const chartSeries = [
  {
    key: "applications",
    label: "Application Sent",
    color: "#4f2bd8",
    track: "rgba(79, 43, 216, 0.22)",
  },
  {
    key: "interviews",
    label: "Interviews",
    color: "#23c892",
    track: "rgba(35, 200, 146, 0.24)",
  },
  {
    key: "rejected",
    label: "Rejected",
    color: "#ff5a7a",
    track: "rgba(255, 90, 122, 0.2)",
  },
];

function ChartToggle({ active, color, label, onClick, track }) {
  return (
    <button
      aria-pressed={active}
      className={`chart-toggle ${active ? "is-active" : ""}`}
      onClick={onClick}
      style={{
        "--toggle-color": color,
        "--toggle-track": track,
      }}
      type="button"
    >
      <span>{label}</span>
      <span className="chart-toggle__switch" />
    </button>
  );
}

export default function Chart() {
  const [selectedRange, setSelectedRange] = useState("This Month");
  const [visibleSeries, setVisibleSeries] = useState({
    applications: true,
    interviews: true,
    rejected: false,
  });
  const [activeIndex, setActiveIndex] = useState(7);

  const chartData = vacancyData[selectedRange] || vacancyData["This Month"];
  const rangeOptions = Object.keys(vacancyData);
  const clampedActiveIndex = Math.min(activeIndex, Math.max(chartData.length - 1, 0));
  const activePoint = chartData[clampedActiveIndex];
  const highlightedSeries =
    chartSeries.find((series) => visibleSeries[series.key]) || chartSeries[0];
  const highlightedValue = activePoint?.[highlightedSeries.key] ?? 0;
  const yMax = Math.max(
    80,
    Math.ceil(
      (Math.max(
        ...chartData.map((item) =>
          Math.max(item.applications, item.interviews, item.rejected)
        )
      ) +
        8) /
        10
    ) * 10
  );

  const toggleSeries = (seriesKey) => {
    setVisibleSeries((current) => {
      const next = {
        ...current,
        [seriesKey]: !current[seriesKey],
      };

      return Object.values(next).some(Boolean) ? next : current;
    });
  };

  const handleRangeChange = (event) => {
    const nextRange = event.target.value;
    const nextData = vacancyData[nextRange] || [];

    setSelectedRange(nextRange);
    setActiveIndex(Math.min(7, Math.max(nextData.length - 1, 0)));
  };

  return (
    <article className="panel application-flow-panel">
      <div className="panel-header application-flow-panel__header">
        <div>
          <h2>Vacancy Stats</h2>
          <p>Weekly job application flow shown as a smooth trend line.</p>
        </div>

        <div className="chart-controls">
          {chartSeries.map((series) => (
            <ChartToggle
              active={visibleSeries[series.key]}
              color={series.color}
              key={series.key}
              label={series.label}
              onClick={() => toggleSeries(series.key)}
              track={series.track}
            />
          ))}

          <select
            aria-label="Select chart range"
            className="range-select"
            onChange={handleRangeChange}
            value={selectedRange}
          >
            {rangeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="chart-surface application-flow-panel__surface">
        <div className="application-flow-panel__floating-card">
          <span className="application-flow-panel__floating-date">{activePoint?.week}</span>

          <div className="application-flow-panel__floating-grid">
            {chartSeries
              .filter((series) => visibleSeries[series.key])
              .map((series) => (
                <div className="application-flow-panel__floating-item" key={series.key}>
                  <div className="application-flow-panel__floating-value">
                    <span
                      className="application-flow-panel__floating-dot"
                      style={{ backgroundColor: series.color }}
                    />
                    <strong>{activePoint?.[series.key] ?? 0}</strong>
                  </div>
                  <p>{series.label}</p>
                </div>
              ))}
          </div>
        </div>

        <div className="application-flow-panel__chart">
          <ResponsiveContainer height="100%" width="100%">
            <LineChart
              data={chartData}
              margin={{ top: 18, right: 18, left: 0, bottom: 0 }}
              onMouseMove={(state) => {
                if (typeof state?.activeTooltipIndex === "number") {
                  setActiveIndex(state.activeTooltipIndex);
                }
              }}
            >
              <CartesianGrid
                stroke="rgba(101, 88, 143, 0.12)"
                strokeDasharray="0"
                vertical
              />
              <XAxis
                axisLine={false}
                dataKey="week"
                dy={12}
                tick={{ fill: "#8a85a6", fontSize: 12 }}
                tickLine={false}
              />
              <YAxis
                axisLine={false}
                domain={[0, yMax]}
                tick={{ fill: "#8a85a6", fontSize: 12 }}
                tickCount={6}
                tickLine={false}
                width={44}
              />

              <ReferenceLine
                stroke="rgba(101, 88, 143, 0.22)"
                strokeDasharray="5 7"
                x={activePoint?.week}
              />
              <ReferenceLine
                stroke="rgba(101, 88, 143, 0.22)"
                strokeDasharray="5 7"
                y={highlightedValue}
              />

              {visibleSeries.applications ? (
                <Line
                  activeDot={{
                    fill: "#4f2bd8",
                    r: 9,
                    stroke: "#ffffff",
                    strokeWidth: 4,
                  }}
                  dataKey="applications"
                  dot={false}
                  stroke="#4f2bd8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={4}
                  type="monotone"
                />
              ) : null}

              {visibleSeries.interviews ? (
                <Line
                  activeDot={{
                    fill: "#23c892",
                    r: 7,
                    stroke: "#ffffff",
                    strokeWidth: 3,
                  }}
                  dataKey="interviews"
                  dot={false}
                  stroke="#23c892"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={4}
                  type="monotone"
                />
              ) : null}

              {visibleSeries.rejected ? (
                <Line
                  activeDot={{
                    fill: "#ff5a7a",
                    r: 7,
                    stroke: "#ffffff",
                    strokeWidth: 3,
                  }}
                  dataKey="rejected"
                  dot={false}
                  stroke="#ff5a7a"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  type="monotone"
                />
              ) : null}

              {visibleSeries[highlightedSeries.key] && activePoint ? (
                <ReferenceDot
                  fill={highlightedSeries.color}
                  isFront
                  r={10}
                  stroke="#ffffff"
                  strokeWidth={4}
                  x={activePoint.week}
                  y={highlightedValue}
                />
              ) : null}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="chart-legend">
        {chartSeries.map((series) => (
          <div className="chart-legend__item" key={series.key}>
            <span
              className="chart-legend__dot"
              style={{
                backgroundColor: series.color,
                opacity: visibleSeries[series.key] ? 1 : 0.28,
              }}
            />
            <span>{series.label}</span>
          </div>
        ))}
      </div>
    </article>
  );
}
