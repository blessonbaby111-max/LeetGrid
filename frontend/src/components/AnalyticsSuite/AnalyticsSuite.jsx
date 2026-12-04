import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiPost, getApiErrorMessage } from "../../api/client";
import {
  buildLeaderboardRows,
  classifyStudentActivity,
  escapeCsvCellSafe,
} from "../../utils/analytics";
import TrendChart from "../HistoricalProgress/TrendChart";
import PrintableReportModal from "./PrintableReportModal";
import "./styles.css";

function formatStat(val, suffix = "") {
  if (val === null || val === undefined || val === "") return "N/A";
  const num = Number(val);
  if (Number.isNaN(num)) return "N/A";
  return `${new Intl.NumberFormat().format(num)}${suffix}`;
}

function formatDelta(val, suffix = "") {
  if (val === null || val === undefined) return "N/A";
  const num = Number(val);
  if (Number.isNaN(num)) return "N/A";
  const sign = num > 0 ? "+" : "";
  return `${sign}${new Intl.NumberFormat().format(num)}${suffix}`;
}

function StatusBadge({ status, label }) {
  const cls =
    status === "active"
      ? "text-bg-success"
      : status === "no_recent_activity"
      ? "text-bg-warning"
      : status === "declined"
      ? "text-bg-danger"
      : "text-bg-secondary";
  return <span className={`badge ${cls}`}>{label}</span>;
}

export default function AnalyticsSuite({
  viewID,
  viewName,
  users,
  historyStudents,
  navigator,
}) {
  const [activeTab, setActiveTab] = useState("leaderboard");

  // Leaderboard & Activity Monitoring state
  const [sortBy, setSortBy] = useState("totalSolved");
  const [activityWindow, setActivityWindow] = useState(7);
  const [activityFilter, setActivityFilter] = useState("all");
  const [inspectedRow, setInspectedRow] = useState(null);

  // Weekly / Monthly Report state
  const [reportPeriod, setReportPeriod] = useState("weekly");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [reportError, setReportError] = useState("");
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Group Comparison state
  const [compLoading, setCompLoading] = useState(false);
  const [compData, setCompData] = useState(null);
  const [compError, setCompError] = useState("");

  const leaderboardRows = useMemo(
    () => buildLeaderboardRows(users || [], historyStudents || [], sortBy, activityWindow),
    [users, historyStudents, sortBy, activityWindow]
  );

  const activityRows = useMemo(() => {
    const histMap = new Map();
    (historyStudents || []).forEach((s) => {
      if (s?.username) histMap.set(String(s.username).toLowerCase(), s);
    });
    return (users || []).map((u) => {
      const uname = String(u?.username || "");
      const hist = histMap.get(uname.toLowerCase()) || null;
      const classification = classifyStudentActivity(u, hist, activityWindow);
      return {
        username: uname,
        usertitle: u?.usertitle || uname,
        classification,
        rawUser: u,
        historyEntry: hist,
      };
    });
  }, [users, historyStudents, activityWindow]);

  const activityCounts = useMemo(() => {
    const counts = {
      all: activityRows.length,
      active: 0,
      no_recent_activity: 0,
      declined: 0,
      insufficient_data: 0,
    };
    activityRows.forEach((r) => {
      if (counts[r.classification.status] !== undefined) {
        counts[r.classification.status]++;
      }
    });
    return counts;
  }, [activityRows]);

  const filteredActivityRows = useMemo(() => {
    if (activityFilter === "all") return activityRows;
    return activityRows.filter((r) => r.classification.status === activityFilter);
  }, [activityRows, activityFilter]);

  const loadReport = useCallback(() => {
    setReportLoading(true);
    setReportError("");

    apiPost({
      service: "analyticsReport",
      viewID: viewID,
      period: reportPeriod,
      activityDays: String(activityWindow),
    })
      .then((response) => {
        if (response.data.success === false) {
          if (response.data.message === "AUTH_ERROR") {
            navigator("/login");
            return;
          }
          setReportError(response.data.message || "Unable to generate report.");
          return;
        }
        setReportData(response.data.message);
      })
      .catch((error) => {
        setReportError(getApiErrorMessage(error));
      })
      .finally(() => {
        setReportLoading(false);
      });
  }, [activityWindow, navigator, reportPeriod, viewID]);

  const loadGroupComparison = useCallback(() => {
    setCompLoading(true);
    setCompError("");

    apiPost({
      service: "groupComparison",
      activityDays: String(activityWindow),
    })
      .then((response) => {
        if (response.data.success === false) {
          if (response.data.message === "AUTH_ERROR") {
            navigator("/login");
            return;
          }
          setCompError(response.data.message || "Unable to load group comparison.");
          return;
        }
        setCompData(response.data.message);
      })
      .catch((error) => {
        setCompError(getApiErrorMessage(error));
      })
      .finally(() => {
        setCompLoading(false);
      });
  }, [activityWindow, navigator]);

  useEffect(() => {
    if (activeTab === "reports") {
      loadReport();
    } else if (activeTab === "comparison") {
      loadGroupComparison();
    }
  }, [activeTab, loadReport, loadGroupComparison]);

  function exportReportCsv() {
    if (!reportData || !Array.isArray(reportData.students)) return;

    const pProg = reportData.summary?.periodProgress;
    const dateRangeLabel = pProg?.available
      ? `${pProg.earliestFromDate} to ${pProg.latestToDate}`
      : `Last ${reportData.activityDays} UTC Days`;

    const headers = [
      "Group Name",
      "Report Period",
      "Report Date Range",
      "Student Name",
      "LeetCode Username",
      "Total Solved",
      "Easy",
      "Medium",
      "Hard",
      "Activity Status",
      "Current Streak",
      "Total Active Days",
      "Period Progress",
      "Performance Score",
    ].map((h) => escapeCsvCellSafe(h));

    const lines = [headers.join(",")];
    reportData.students.forEach((s) => {
      const row = [
        escapeCsvCellSafe(reportData.viewName),
        escapeCsvCellSafe(reportData.period),
        escapeCsvCellSafe(dateRangeLabel),
        escapeCsvCellSafe(s.usertitle),
        escapeCsvCellSafe(s.username),
        escapeCsvCellSafe(s.totalSolved ?? "N/A", true),
        escapeCsvCellSafe(s.easySolved ?? "N/A", true),
        escapeCsvCellSafe(s.mediumSolved ?? "N/A", true),
        escapeCsvCellSafe(s.hardSolved ?? "N/A", true),
        escapeCsvCellSafe(s.activityLabel),
        escapeCsvCellSafe(s.streak ?? "N/A", true),
        escapeCsvCellSafe(s.totalActiveDays ?? "N/A", true),
        escapeCsvCellSafe(
          s.periodProgress?.available ? s.periodProgress.totalSolvedDelta : "N/A",
          true
        ),
        escapeCsvCellSafe(s.performanceScore ? s.performanceScore.score : "N/A", true),
      ];
      lines.push(row.join(","));
    });

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeGroup = String(viewName || `group_${viewID}`)
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .toLowerCase();
    link.href = url;
    link.download = `${safeGroup}_${reportData.period}_report.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="analytics-suite shadow-sm">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h5 className="mb-0">
          <i className="fa-solid fa-ranking-star text-warning me-2"></i>
          Faculty Analytics &amp; Reports
        </h5>

        <div className="d-flex align-items-center gap-2 small">
          <span className="text-secondary">Activity Window:</span>
          <select
            className="form-select form-select-sm bg-dark text-light border-secondary w-auto"
            value={activityWindow}
            onChange={(e) => setActivityWindow(Number(e.target.value))}
            aria-label="Analytics activity window"
          >
            <option value={7}>Last 7 Days (UTC)</option>
            <option value={14}>Last 14 Days (UTC)</option>
            <option value={30}>Last 30 Days (UTC)</option>
          </select>
        </div>
      </div>

      <div className="analytics-tabs">
        {[
          { id: "leaderboard", label: "Student Leaderboard", icon: "fa-trophy" },
          { id: "activity", label: "Activity Monitoring", icon: "fa-user-check" },
          { id: "reports", label: "Weekly / Monthly Reports", icon: "fa-file-lines" },
          { id: "comparison", label: "Group Comparison", icon: "fa-scale-balanced" },
          { id: "topics", label: "Topic Analytics", icon: "fa-tags" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`analytics-tab-btn ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <i className={`fa-solid ${tab.icon} me-1`}></i>
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: STUDENT LEADERBOARD & TRANSPARENT PERFORMANCE SCORING */}
      {activeTab === "leaderboard" ? (
        <div>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div className="small text-secondary">
              Ranking metric:{" "}
              <strong className="text-light">
                {sortBy === "totalSolved"
                  ? "Total Problems Solved"
                  : sortBy === "recentProgress"
                  ? "Recent Historical Progress"
                  : sortBy === "activity"
                  ? `Active Days (Last ${activityWindow}d UTC)`
                  : "Transparent Performance Score"}
              </strong>{" "}
              (Ties share rank; unavailable values are unranked).
            </div>

            <div className="d-flex align-items-center gap-2 small">
              <label htmlFor="leaderboardSort" className="text-secondary mb-0">
                Sort by:
              </label>
              <select
                id="leaderboardSort"
                className="form-select form-select-sm bg-dark text-light border-secondary w-auto"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="totalSolved">Total Solved</option>
                <option value="recentProgress">Recent Progress</option>
                <option value="activity">Recent Activity ({activityWindow}d)</option>
                <option value="performanceScore">Performance Score</option>
              </select>
            </div>
          </div>

          <div className="analytics-info-banner">
            <strong>Transparent Performance Score Formula:</strong>{" "}
            <code>(Easy×1 + Medium×2 + Hard×3)</code> +{" "}
            <code>max(0, Weekly Solved Δ)×5</code> +{" "}
            <code>round((Active Days in {activityWindow}d / {activityWindow})×50)</code>. Unavailable
            profiles yield <code>N/A</code> (never penalized as 0); missing weekly history defaults
            progress bonus to 0 without penalty.
          </div>

          {leaderboardRows.length === 0 ? (
            <div className="analytics-empty-box">
              No students in this group to rank.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-dark table-sm table-hover align-middle small mb-0">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Student</th>
                    <th>Total</th>
                    <th className="text-success">E</th>
                    <th className="text-warning">M</th>
                    <th className="text-danger">H</th>
                    <th>Streak</th>
                    <th>Status</th>
                    <th>Period Δ</th>
                    <th>Perf. Score</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboardRows.map((row) => (
                    <tr key={row.username}>
                      <td>
                        {row.rank !== null ? (
                          <span className="badge text-bg-primary">#{row.rank}</span>
                        ) : (
                          <span className="text-secondary">—</span>
                        )}
                      </td>
                      <td>
                        <div className="fw-semibold">{row.usertitle}</div>
                        <div className="text-secondary">/{row.username}</div>
                      </td>
                      <td>
                        <strong>{formatStat(row.totalSolved)}</strong>
                      </td>
                      <td className="text-success">{formatStat(row.easySolved)}</td>
                      <td className="text-warning">{formatStat(row.mediumSolved)}</td>
                      <td className="text-danger">{formatStat(row.hardSolved)}</td>
                      <td>{formatStat(row.streak, "d")}</td>
                      <td>
                        <StatusBadge
                          status={row.activity.status}
                          label={row.activity.label}
                        />
                      </td>
                      <td>
                        {row.periodProgress ? (
                          <span
                            title={`${row.periodProgress.fromDate} → ${row.periodProgress.toDate}`}
                          >
                            {formatDelta(row.progressDelta)}
                          </span>
                        ) : (
                          <span className="text-secondary">N/A</span>
                        )}
                      </td>
                      <td>
                        {row.performanceScore ? (
                          <span
                            title={`Weighted: ${row.performanceScore.components.weightedSolved} + Progress: ${row.performanceScore.components.progressPoints} + Consistency: ${row.performanceScore.components.consistencyPoints}`}
                          >
                            <strong>{row.performanceScore.score}</strong>
                          </span>
                        ) : (
                          <span className="text-secondary">N/A</span>
                        )}
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-info py-0 px-2"
                          onClick={() => setInspectedRow(row)}
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {inspectedRow ? (
            <div className="student-inspector-card">
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <h6 className="mb-0">
                    {inspectedRow.usertitle} (/{inspectedRow.username})
                  </h6>
                  <div className="small text-secondary">{inspectedRow.activity.reason}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setInspectedRow(null)}
                >
                  Close
                </button>
              </div>
              <div className="row g-2 small">
                <div className="col-md-4">
                  <div className="border border-secondary rounded p-2">
                    <div className="text-secondary">Solved Breakdown</div>
                    <div>
                      Total: <strong>{formatStat(inspectedRow.totalSolved)}</strong> (E:
                      {formatStat(inspectedRow.easySolved)} / M:
                      {formatStat(inspectedRow.mediumSolved)} / H:
                      {formatStat(inspectedRow.hardSolved)})
                    </div>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="border border-secondary rounded p-2">
                    <div className="text-secondary">Score Breakdown</div>
                    {inspectedRow.performanceScore ? (
                      <div>
                        <strong>{inspectedRow.performanceScore.score}</strong> ={" "}
                        {inspectedRow.performanceScore.components.weightedSolved} (diff) +{" "}
                        {inspectedRow.performanceScore.components.progressPoints} (prog) +{" "}
                        {inspectedRow.performanceScore.components.consistencyPoints} (cons)
                      </div>
                    ) : (
                      <div>Unavailable (missing solved stats)</div>
                    )}
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="border border-secondary rounded p-2">
                    <div className="text-secondary">LeetCode Profile</div>
                    <a
                      href={`https://leetcode.com/u/${inspectedRow.username}/`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-info"
                    >
                      Open /u/{inspectedRow.username}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* TAB 2: INACTIVE STUDENT IDENTIFICATION */}
      {activeTab === "activity" ? (
        <div>
          <div className="analytics-info-banner">
            <strong>Classification Rules (UTC):</strong> <em>Active</em> = ≥1 submission day in
            last {activityWindow} UTC days; <em>No Recent Activity</em> = verified profile with 0
            active days; <em>Declined</em> = snapshot solved-count drop or sharp activity drop vs
            prior {activityWindow}d; <em>Insufficient Data</em> = unavailable profile or missing
            calendar/history (never labeled inactive).
          </div>

          <div className="d-flex flex-wrap gap-2 mb-3">
            {[
              { id: "all", label: `All (${activityCounts.all})` },
              { id: "active", label: `Active (${activityCounts.active})` },
              {
                id: "no_recent_activity",
                label: `No Recent Activity (${activityCounts.no_recent_activity})`,
              },
              { id: "declined", label: `Declined (${activityCounts.declined})` },
              {
                id: "insufficient_data",
                label: `Insufficient Data (${activityCounts.insufficient_data})`,
              },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                className={`btn btn-sm ${
                  activityFilter === pill.id ? "btn-primary" : "btn-outline-secondary"
                }`}
                onClick={() => setActivityFilter(pill.id)}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {filteredActivityRows.length === 0 ? (
            <div className="analytics-empty-box">
              No students match the selected activity filter for the last {activityWindow} UTC days.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-dark table-sm table-hover align-middle small mb-0">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Status</th>
                    <th>Active Days ({activityWindow}d)</th>
                    <th>Last Active (UTC)</th>
                    <th>Classification Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredActivityRows.map((row) => (
                    <tr key={row.username}>
                      <td>
                        <div className="fw-semibold">{row.usertitle}</div>
                        <div className="text-secondary">/{row.username}</div>
                      </td>
                      <td>
                        <StatusBadge
                          status={row.classification.status}
                          label={row.classification.label}
                        />
                      </td>
                      <td>{formatStat(row.classification.activeDaysInWindow)}</td>
                      <td>{row.classification.lastActiveDate || "N/A"}</td>
                      <td className="text-secondary">{row.classification.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 3: WEEKLY & MONTHLY PERFORMANCE REPORTS + EXPORT */}
      {activeTab === "reports" ? (
        <div>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div className="btn-group btn-group-sm" role="group" aria-label="Report Period">
              <button
                type="button"
                className={`btn ${
                  reportPeriod === "weekly" ? "btn-primary" : "btn-outline-secondary"
                }`}
                onClick={() => setReportPeriod("weekly")}
              >
                Weekly Report
              </button>
              <button
                type="button"
                className={`btn ${
                  reportPeriod === "monthly" ? "btn-primary" : "btn-outline-secondary"
                }`}
                onClick={() => setReportPeriod("monthly")}
              >
                Monthly Report
              </button>
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-success"
                disabled={!reportData || reportLoading}
                onClick={exportReportCsv}
              >
                <i className="fa-solid fa-file-csv me-1"></i> Export Report CSV
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-info"
                disabled={!reportData || reportLoading}
                onClick={() => setShowPrintModal(true)}
              >
                <i className="fa-solid fa-file-pdf me-1"></i> Print / Save PDF
              </button>
            </div>
          </div>

          {reportLoading ? (
            <div className="analytics-empty-box">Generating {reportPeriod} report...</div>
          ) : reportError ? (
            <div className="alert alert-danger d-flex justify-content-between align-items-center">
              <span>{reportError}</span>
              <button type="button" className="btn btn-sm btn-outline-light" onClick={loadReport}>
                Retry
              </button>
            </div>
          ) : reportData ? (
            <>
              <div className="analytics-info-banner">
                <strong>
                  {reportData.period === "monthly" ? "Monthly" : "Weekly"} Report —{" "}
                  {reportData.viewName}
                </strong>{" "}
                · Generated: {reportData.generatedAt} ·{" "}
                {reportData.summary?.periodProgress?.available
                  ? `Comparison: ${reportData.summary.periodProgress.earliestFromDate} → ${reportData.summary.periodProgress.latestToDate} (${reportData.summary.periodProgress.includedStudents} student(s))`
                  : "Insufficient historical snapshots for full period delta comparison."}
              </div>

              <div className="row g-2 mb-3 small">
                <div className="col-6 col-md-3">
                  <div className="border border-secondary rounded p-2">
                    <div className="text-secondary">Monitored / Active</div>
                    <div className="fw-bold fs-6">
                      {reportData.summary.totalStudents} /{" "}
                      <span className="text-success">{reportData.summary.activeCount}</span>
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="border border-secondary rounded p-2">
                    <div className="text-secondary">Inactive / Insufficient</div>
                    <div className="fw-bold fs-6">
                      <span className="text-warning">
                        {reportData.summary.noRecentActivityCount +
                          reportData.summary.declinedCount}
                      </span>{" "}
                      / <span className="text-secondary">{reportData.summary.insufficientDataCount}</span>
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="border border-secondary rounded p-2">
                    <div className="text-secondary">Solved (E / M / H)</div>
                    <div className="fw-bold fs-6">
                      {formatStat(reportData.summary.totalSolved)}
                    </div>
                    <div className="text-secondary">
                      {reportData.summary.totalSolved !== null
                        ? `${reportData.summary.easySolved} / ${reportData.summary.mediumSolved} / ${reportData.summary.hardSolved}`
                        : "N/A"}
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="border border-secondary rounded p-2">
                    <div className="text-secondary">
                      {reportPeriod === "monthly" ? "Monthly" : "Weekly"} Progress
                    </div>
                    <div className="fw-bold fs-6">
                      {reportData.summary.periodProgress?.available
                        ? formatDelta(reportData.summary.periodProgress.totalSolvedDelta, " solved")
                        : "Insufficient Data"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="row g-3 mb-3 small">
                <div className="col-md-4">
                  <div className="border border-secondary rounded p-2 h-100">
                    <div className="fw-semibold text-success mb-1">
                      Top Verified Progress ({reportData.topImprovers.length})
                    </div>
                    {reportData.topImprovers.length === 0 ? (
                      <div className="text-secondary">No verified positive deltas yet.</div>
                    ) : (
                      reportData.topImprovers.slice(0, 5).map((s) => (
                        <div key={s.username} className="d-flex justify-content-between">
                          <span>{s.usertitle}</span>
                          <strong className="text-success">
                            {formatDelta(s.periodProgress?.totalSolvedDelta)}
                          </strong>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="col-md-4">
                  <div className="border border-secondary rounded p-2 h-100">
                    <div className="fw-semibold text-warning mb-1">
                      No Recent Activity / Declined (
                      {reportData.inactiveStudents.length + reportData.declinedStudents.length})
                    </div>
                    {reportData.inactiveStudents.length + reportData.declinedStudents.length === 0 ? (
                      <div className="text-secondary">None in this period.</div>
                    ) : (
                      [...reportData.declinedStudents, ...reportData.inactiveStudents]
                        .slice(0, 5)
                        .map((s) => (
                          <div key={s.username} className="d-flex justify-content-between">
                            <span>{s.usertitle}</span>
                            <span className="text-secondary">{s.activityLabel}</span>
                          </div>
                        ))
                    )}
                  </div>
                </div>

                <div className="col-md-4">
                  <div className="border border-secondary rounded p-2 h-100">
                    <div className="fw-semibold text-secondary mb-1">
                      Insufficient Data ({reportData.insufficientDataStudents.length})
                    </div>
                    {reportData.insufficientDataStudents.length === 0 ? (
                      <div className="text-secondary">All students have verifiable data.</div>
                    ) : (
                      reportData.insufficientDataStudents.slice(0, 5).map((s) => (
                        <div key={s.username}>{s.usertitle}</div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <TrendChart
                title={`Group Timeline (${reportPeriod === "monthly" ? "60d Lookback" : "21d Lookback"})`}
                points={reportData.timeline || []}
                emptyLabel="No historical snapshot timeline points available for this report window."
              />
            </>
          ) : null}
        </div>
      ) : null}

      {/* TAB 4: GROUP COMPARISON */}
      {activeTab === "comparison" ? (
        <div>
          {compLoading ? (
            <div className="analytics-empty-box">Loading group comparison...</div>
          ) : compError ? (
            <div className="alert alert-danger d-flex justify-content-between align-items-center">
              <span>{compError}</span>
              <button
                type="button"
                className="btn btn-sm btn-outline-light"
                onClick={loadGroupComparison}
              >
                Retry
              </button>
            </div>
          ) : compData ? (
            <>
              <div className="analytics-info-banner">
                <strong>Comparison Methodology:</strong> {compData.methodology}
              </div>

              {(compData.groups || []).length === 0 ? (
                <div className="analytics-empty-box">No monitoring groups found for comparison.</div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-dark table-sm table-hover align-middle small mb-0">
                    <thead>
                      <tr>
                        <th>Group</th>
                        <th>Students</th>
                        <th>Active</th>
                        <th>Inactive</th>
                        <th>Unavail.</th>
                        <th>Total Solved</th>
                        <th>Avg / Student</th>
                        <th>E / M / H</th>
                        <th>Weekly Δ</th>
                        <th>Monthly Δ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {compData.groups.map((g) => (
                        <tr key={g.viewID}>
                          <td>
                            <Link to={`/w/${g.viewID}`} className="text-info text-decoration-none">
                              {g.viewName}
                            </Link>
                          </td>
                          <td>{g.studentCount}</td>
                          <td className="text-success">{g.activeCount}</td>
                          <td className="text-warning">{g.inactiveCount}</td>
                          <td className="text-secondary">{g.unavailableCount}</td>
                          <td>
                            <strong>{formatStat(g.totalSolved)}</strong>
                          </td>
                          <td>
                            {g.avgSolvedPerStudent !== null
                              ? `${g.avgSolvedPerStudent} (n=${g.statsAvailableCount})`
                              : "N/A"}
                          </td>
                          <td>
                            {g.totalSolved !== null
                              ? `${g.easySolved}/${g.mediumSolved}/${g.hardSolved}`
                              : "N/A"}
                          </td>
                          <td>
                            {g.weeklyProgress?.available
                              ? formatDelta(g.weeklyProgress.totalSolvedDelta)
                              : "N/A"}
                          </td>
                          <td>
                            {g.monthlyProgress?.available
                              ? formatDelta(g.monthlyProgress.totalSolvedDelta)
                              : "N/A"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : null}
        </div>
      ) : null}

      {/* TAB 5: TOPIC-WISE ANALYTICS (VERIFIED UNAVAILABLE STATE) */}
      {activeTab === "topics" ? (
        <div className="analytics-empty-box">
          <h6 className="text-light mb-2">
            <i className="fa-solid fa-circle-info text-info me-2"></i>
            Topic-Wise Analytics Currently Unavailable
          </h6>
          <p className="mb-2">
            The current LeetCode integration (<code>userProfileCalendar</code>) retrieves aggregate
            solved counts (<code>All</code>, <code>Easy</code>, <code>Medium</code>,{" "}
            <code>Hard</code>) and daily submission timestamps only. It does not retrieve
            problem-level topic tags (such as Arrays, Dynamic Programming, Graphs, Trees, or SQL).
          </p>
          <p className="mb-0 text-secondary">
            To preserve strict data accuracy, topic distributions are not inferred from aggregate
            difficulty totals. Future support requires verifying LeetCode&apos;s{" "}
            <code>tagProblemCounts</code> GraphQL query in a live PHP staging environment and adding
            topic snapshot storage.
          </p>
        </div>
      ) : null}

      {showPrintModal ? (
        <PrintableReportModal
          report={reportData}
          onClose={() => setShowPrintModal(false)}
        />
      ) : null}
    </div>
  );
}
