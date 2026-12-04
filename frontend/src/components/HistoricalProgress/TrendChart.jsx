import React from "react";

const SERIES_META = [
  { key: "totalSolved", label: "Total", color: "#0dcaf0" },
  { key: "easySolved", label: "Easy", color: "#198754" },
  { key: "mediumSolved", label: "Medium", color: "#ffc107" },
  { key: "hardSolved", label: "Hard", color: "#dc3545" },
];

export default function TrendChart({ points, title, emptyLabel }) {
  const validPoints = (points || [])
    .map((p) => (p ? { ...p, date: p.date || p.snapshotDate } : null))
    .filter(
      (p) => p && p.date && p.totalSolved !== null && p.totalSolved !== undefined
    );

  if (validPoints.length === 0) {
    return (
      <div className="history-empty-box">
        {emptyLabel || "No snapshot data points available for this period."}
      </div>
    );
  }

  if (validPoints.length === 1) {
    const only = validPoints[0];
    return (
      <div className="history-empty-box">
        <div>
          <strong>1 snapshot recorded ({only.date}):</strong> Total {only.totalSolved} (Easy{" "}
          {only.easySolved ?? "N/A"}, Med {only.mediumSolved ?? "N/A"}, Hard{" "}
          {only.hardSolved ?? "N/A"}).
        </div>
        <div className="small text-secondary mt-1">
          At least 2 daily snapshots are required to plot a trend line.
        </div>
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padLeft = 48;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues = [];
  validPoints.forEach((p) => {
    SERIES_META.forEach((s) => {
      const val = Number(p[s.key]);
      if (!Number.isNaN(val)) allValues.push(val);
    });
  });

  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const span = maxVal === minVal ? 1 : maxVal - minVal;

  const xForIndex = (idx) =>
    padLeft + (idx / Math.max(1, validPoints.length - 1)) * plotW;
  const yForValue = (val) =>
    padTop + plotH - ((Number(val) - minVal) / span) * plotH;

  const midVal = Math.round(minVal + span / 2);

  return (
    <div className="trend-chart-card">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-2 gap-2">
        <div className="small fw-semibold text-light">{title}</div>
        <div className="d-flex flex-wrap gap-3 small">
          {SERIES_META.map((s) => (
            <span key={s.key} className="d-inline-flex align-items-center gap-1">
              <span
                className="legend-dot"
                style={{ backgroundColor: s.color }}
              ></span>
              <span className="text-secondary">{s.label}</span>
            </span>
          ))}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="trend-svg"
        role="img"
        aria-label={title}
      >
        {/* Horizontal Gridlines & Y Labels */}
        {[
          { val: maxVal, y: padTop },
          { val: midVal, y: padTop + plotH / 2 },
          { val: minVal, y: padTop + plotH },
        ].map((tick, i) => (
          <g key={i}>
            <line
              x1={padLeft}
              y1={tick.y}
              x2={width - padRight}
              y2={tick.y}
              stroke="#3a3a3a"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <text
              x={padLeft - 6}
              y={tick.y + 4}
              textAnchor="end"
              fill="#9a9a9a"
              fontSize="10"
            >
              {tick.val}
            </text>
          </g>
        ))}

        {/* X Axis Date Labels (first, middle, last) */}
        {[0, Math.floor((validPoints.length - 1) / 2), validPoints.length - 1]
          .filter((idx, i, arr) => arr.indexOf(idx) === i)
          .map((idx) => (
            <text
              key={idx}
              x={xForIndex(idx)}
              y={height - 8}
              textAnchor={
                idx === 0 ? "start" : idx === validPoints.length - 1 ? "end" : "middle"
              }
              fill="#9a9a9a"
              fontSize="10"
            >
              {validPoints[idx].date}
            </text>
          ))}

        {/* Lines & Dots per Difficulty Series */}
        {SERIES_META.map((series) => {
          const pts = validPoints
            .map((p, idx) => {
              const raw = p[series.key];
              if (raw === null || raw === undefined || Number.isNaN(Number(raw))) {
                return null;
              }
              return {
                x: xForIndex(idx),
                y: yForValue(raw),
                val: Number(raw),
                date: p.date,
              };
            })
            .filter(Boolean);

          if (pts.length === 0) return null;
          const polylinePoints = pts.map((pt) => `${pt.x},${pt.y}`).join(" ");

          return (
            <g key={series.key}>
              {pts.length >= 2 ? (
                <polyline
                  fill="none"
                  stroke={series.color}
                  strokeWidth="2"
                  points={polylinePoints}
                />
              ) : null}
              {pts.map((pt, i) => (
                <circle
                  key={`${series.key}-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="3.2"
                  fill={series.color}
                >
                  <title>{`${pt.date} · ${series.label}: ${pt.val}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
