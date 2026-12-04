import React from "react";

function formatVal(val, suffix = "") {
  if (val === null || val === undefined || val === "") return "N/A";
  return `${val}${suffix}`;
}

function formatDelta(val) {
  if (val === null || val === undefined) return "N/A";
  const num = Number(val);
  if (Number.isNaN(num)) return "N/A";
  return `${num > 0 ? "+" : ""}${num}`;
}

export default function PrintableReportModal({ report, onClose }) {
  if (!report) return null;

  const summary = report.summary || {};
  const periodProgress = summary.periodProgress || {};
  const periodTitle = report.period === "monthly" ? "Monthly" : "Weekly";

  return (
    <div className="print-report-backdrop" role="dialog" aria-modal="true">
      <div className="print-report-sheet">
        <div className="d-flex justify-content-between align-items-start border-bottom pb-3 mb-3">
          <div>
            <h4 className="mb-1 fw-bold">
              LeetCode Activity Monitoring — {periodTitle} Performance Report
            </h4>
            <div className="small text-muted">
              Monitoring Group: <strong>{report.viewName}</strong> (ID #{report.viewID})
            </div>
            <div className="small text-muted">
              Generated (UTC): {report.generatedAt} · Activity Window: Last {report.activityDays} Days
            </div>
            {periodProgress.available ? (
              <div className="small text-muted">
                Historical Comparison Range: {periodProgress.earliestFromDate} →{" "}
                {periodProgress.latestToDate} ({periodProgress.includedStudents} student
                {periodProgress.includedStudents === 1 ? "" : "s"} with snapshots)
              </div>
            ) : (
              <div className="small text-muted">
                Historical Comparison: Insufficient snapshot history for this {report.period} window.
              </div>
            )}
          </div>

          <div className="d-flex gap-2 no-print">
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => window.print()}
            >
              <i className="fa-solid fa-print me-1"></i> Print / Save as PDF
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>

        {/* Group Summary */}
        <h6 className="fw-bold mb-2">Group Summary</h6>
        <div className="row g-2 mb-3 small">
          <div className="col-6 col-md-3">
            <div className="border rounded p-2">
              <div className="text-muted">Monitored Students</div>
              <div className="fw-bold fs-6">{summary.totalStudents ?? 0}</div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="border rounded p-2">
              <div className="text-muted">Active / Inactive</div>
              <div className="fw-bold fs-6">
                {summary.activeCount ?? 0} /{" "}
                {(summary.noRecentActivityCount ?? 0) + (summary.declinedCount ?? 0)}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="border rounded p-2">
              <div className="text-muted">Total Solved (E/M/H)</div>
              <div className="fw-bold fs-6">
                {formatVal(summary.totalSolved)} (
                {summary.totalSolved !== null
                  ? `${summary.easySolved}/${summary.mediumSolved}/${summary.hardSolved}`
                  : "N/A"}
                )
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="border rounded p-2">
              <div className="text-muted">{periodTitle} Progress</div>
              <div className="fw-bold fs-6">
                {periodProgress.available
                  ? `${formatDelta(periodProgress.totalSolvedDelta)} solved`
                  : "Insufficient Data"}
              </div>
            </div>
          </div>
        </div>

        {/* Student Performance Table */}
        <h6 className="fw-bold mb-2">Student Performance Table</h6>
        <div className="table-responsive mb-3">
          <table className="table table-sm table-bordered align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>Student</th>
                <th>Username</th>
                <th>Total</th>
                <th>Easy</th>
                <th>Med</th>
                <th>Hard</th>
                <th>Streak</th>
                <th>Activity Status</th>
                <th>{periodTitle} Δ</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {(report.students || []).map((s, idx) => (
                <tr key={`${s.username}-${idx}`}>
                  <td>{idx + 1}</td>
                  <td>{s.usertitle}</td>
                  <td>/{s.username}</td>
                  <td>{formatVal(s.totalSolved)}</td>
                  <td>{formatVal(s.easySolved)}</td>
                  <td>{formatVal(s.mediumSolved)}</td>
                  <td>{formatVal(s.hardSolved)}</td>
                  <td>{formatVal(s.streak, "d")}</td>
                  <td>{s.activityLabel}</td>
                  <td>
                    {s.periodProgress?.available
                      ? formatDelta(s.periodProgress.totalSolvedDelta)
                      : "N/A"}
                  </td>
                  <td>{s.performanceScore ? s.performanceScore.score : "N/A"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Missing Data & Methodology Notes */}
        <div className="border-top pt-2 small text-muted">
          <strong>Notes:</strong> Metrics marked <code>N/A</code> indicate unavailable LeetCode
          profiles or insufficient historical snapshot dates; missing values are never replaced with
          zeros. Performance Score = (Easy×1 + Medium×2 + Hard×3) + max(0, Weekly Δ)×5 +
          round((Active Days / Window Days)×50).
        </div>
      </div>
    </div>
  );
}
