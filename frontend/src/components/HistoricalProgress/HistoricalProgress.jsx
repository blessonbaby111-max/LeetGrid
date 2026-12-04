import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { apiPost, getApiErrorMessage } from "../../api/client";
import TrendChart from "./TrendChart";
import "./styles.css";

function formatDelta(val, suffix = "") {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return "N/A";
  }
  const num = Number(val);
  const sign = num > 0 ? "+" : "";
  return `${sign}${new Intl.NumberFormat().format(num)}${suffix}`;
}

function deltaClass(val) {
  if (val === null || val === undefined) return "text-secondary";
  const num = Number(val);
  if (num > 0) return "text-success";
  if (num < 0) return "text-danger";
  return "text-light";
}

function GroupDeltaCard({ label, data }) {
  return (
    <div className="history-delta-card">
      <div className="history-delta-title">{label}</div>
      {!data || !data.available ? (
        <div className="small text-secondary mt-2">
          Insufficient snapshot history for this comparison window.
        </div>
      ) : (
        <>
          <div className={`history-delta-value ${deltaClass(data.totalSolvedDelta)}`}>
            {formatDelta(data.totalSolvedDelta, " solved")}
          </div>
          <div className="small mt-1">
            <span className="text-success">E:{formatDelta(data.easySolvedDelta)}</span>
            {" · "}
            <span className="text-warning">M:{formatDelta(data.mediumSolvedDelta)}</span>
            {" · "}
            <span className="text-danger">H:{formatDelta(data.hardSolvedDelta)}</span>
          </div>
          <div className="small text-secondary mt-1">
            {data.earliestFromDate} → {data.latestToDate} ({data.includedStudents} student
            {data.includedStudents === 1 ? "" : "s"})
          </div>
        </>
      )}
    </div>
  );
}

function StudentDeltaCard({ label, data }) {
  return (
    <div className="history-delta-card">
      <div className="history-delta-title">{label}</div>
      {!data || !data.available ? (
        <div className="small text-secondary mt-2">
          {data?.reason || "Insufficient historical data."}
        </div>
      ) : (
        <>
          <div className={`history-delta-value ${deltaClass(data.totalSolvedDelta)}`}>
            {formatDelta(data.totalSolvedDelta, " solved")}
          </div>
          <div className="small mt-1">
            <span className="text-success">E:{formatDelta(data.easySolvedDelta)}</span>
            {" · "}
            <span className="text-warning">M:{formatDelta(data.mediumSolvedDelta)}</span>
            {" · "}
            <span className="text-danger">H:{formatDelta(data.hardSolvedDelta)}</span>
          </div>
          <div className="small text-secondary mt-1">
            Active days: <strong>{formatDelta(data.activeDaysDelta)}</strong> · Streak Δ:{" "}
            <strong>{formatDelta(data.streakChange, "d")}</strong>
          </div>
          <div className="small text-secondary">
            {data.fromDate} → {data.toDate} ({data.daysBetween}d
            {data.exactMatch ? "" : " gap-adjusted"})
          </div>
        </>
      )}
    </div>
  );
}

export default function HistoricalProgress({ viewID, users, navigator, onSummaryLoaded }) {
  const [rangeDays, setRangeDays] = useState(30);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [summaryData, setSummaryData] = useState(null);
  const [summaryError, setSummaryError] = useState("");

  const [selectedUsername, setSelectedUsername] = useState("");
  const [loadingStudent, setLoadingStudent] = useState(false);
  const [studentHistory, setStudentHistory] = useState(null);
  const [studentError, setStudentError] = useState("");

  const [isSyncing, setIsSyncing] = useState(false);

  const loadSummary = useCallback(() => {
    setLoadingSummary(true);
    setSummaryError("");

    apiPost({
      service: "historySummary",
      viewID: viewID,
      days: String(rangeDays),
    })
      .then((response) => {
        if (response.data.success === false) {
          if (response.data.message === "AUTH_ERROR") {
            navigator("/login");
            return;
          }
          setSummaryError(response.data.message || "Unable to load historical summary.");
          return;
        }
        const payload = response.data.message;
        setSummaryData(payload);
        if (onSummaryLoaded) {
          onSummaryLoaded(payload);
        }

        const list = payload?.students || [];
        setSelectedUsername((prev) => {
          if (prev && list.some((s) => s.username === prev)) {
            return prev;
          }
          const withHistory = list.find((s) => s.snapshotCount > 0);
          return (withHistory || list[0])?.username || "";
        });
      })
      .catch((error) => {
        setSummaryError(getApiErrorMessage(error));
      })
      .finally(() => {
        setLoadingSummary(false);
      });
  }, [navigator, onSummaryLoaded, rangeDays, viewID]);

  const loadStudentHistory = useCallback(
    (username) => {
      if (!username) {
        setStudentHistory(null);
        return;
      }
      setLoadingStudent(true);
      setStudentError("");

      apiPost({
        service: "historyStudent",
        viewID: viewID,
        username: username,
        days: String(rangeDays),
      })
        .then((response) => {
          if (response.data.success === false) {
            if (response.data.message === "AUTH_ERROR") {
              navigator("/login");
              return;
            }
            setStudentError(response.data.message || "Unable to load student history.");
            return;
          }
          setStudentHistory(response.data.message);
        })
        .catch((error) => {
          setStudentError(getApiErrorMessage(error));
        })
        .finally(() => {
          setLoadingStudent(false);
        });
    },
    [navigator, rangeDays, viewID]
  );

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    if (selectedUsername && summaryData && !summaryData.migrationRequired) {
      loadStudentHistory(selectedUsername);
    }
  }, [selectedUsername, summaryData, loadStudentHistory]);

  function handleManualSync() {
    if (isSyncing) return;
    setIsSyncing(true);

    apiPost({
      service: "historySync",
      viewID: viewID,
      force: "true",
    })
      .then((response) => {
        if (response.data.success === false) {
          if (response.data.message === "AUTH_ERROR") {
            navigator("/login");
            return;
          }
          toast.error(response.data.message, {
            position: "top-right",
            autoClose: 5000,
            closeOnClick: true,
            draggable: true,
            theme: "colored",
          });
          return;
        }
        const res = response.data.message;
        toast.success(
          `Snapshot sync (${res.status}): ${res.syncedCount} synced, ${res.failedCount} failed.`,
          {
            position: "top-right",
            autoClose: 3500,
            closeOnClick: true,
            draggable: true,
            theme: "colored",
          }
        );
        loadSummary();
      })
      .catch((error) => {
        toast.error(getApiErrorMessage(error), {
          position: "top-right",
          autoClose: 5000,
          closeOnClick: true,
          draggable: true,
          theme: "colored",
        });
      })
      .finally(() => {
        setIsSyncing(false);
      });
  }

  const studentOptions =
    summaryData?.students?.length > 0
      ? summaryData.students
      : (users || []).map((u) => ({
          username: u.username,
          usertitle: u.usertitle || u.username,
          snapshotCount: 0,
        }));

  return (
    <div className="history-section shadow-sm">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h5 className="mb-0">
            <i className="fa-solid fa-chart-line text-info me-2"></i>
            Historical Progress
          </h5>
          {summaryData?.lastSync ? (
            <div className="small text-secondary mt-1">
              Last snapshot sync: {summaryData.lastSync.finishedAt || summaryData.lastSync.startedAt}{" "}
              UTC ·{" "}
              <span
                className={
                  summaryData.lastSync.status === "success"
                    ? "text-success"
                    : summaryData.lastSync.status === "partial"
                    ? "text-warning"
                    : "text-danger"
                }
              >
                {summaryData.lastSync.status}
              </span>{" "}
              ({summaryData.lastSync.syncedCount}/{summaryData.lastSync.totalStudents})
            </div>
          ) : null}
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <select
            className="form-select form-select-sm bg-dark text-light border-secondary w-auto"
            value={rangeDays}
            onChange={(e) => setRangeDays(Number(e.target.value))}
            aria-label="Historical date range"
          >
            <option value={7}>Last 7 Days</option>
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={90}>Last 90 Days</option>
          </select>

          <button
            type="button"
            className="btn btn-sm btn-outline-info"
            disabled={isSyncing}
            onClick={handleManualSync}
          >
            <i className={`fa-solid fa-camera me-1 ${isSyncing ? "fa-spin" : ""}`}></i>
            {isSyncing ? "Syncing..." : "Capture Today's Snapshot"}
          </button>
        </div>
      </div>

      {loadingSummary ? (
        <div className="history-empty-box">Loading historical progress data...</div>
      ) : summaryError ? (
        <div className="alert alert-danger d-flex justify-content-between align-items-center mb-0">
          <span>{summaryError}</span>
          <button type="button" className="btn btn-sm btn-outline-light" onClick={loadSummary}>
            Retry
          </button>
        </div>
      ) : summaryData?.migrationRequired ? (
        <div className="history-empty-box">
          Historical snapshot tables are not installed yet. Run{" "}
          <code>backend/database/migrations/001_phase4_historical_tracking.sql</code> to enable
          daily tracking.
        </div>
      ) : summaryData?.groupSummary?.totalSnapshots === 0 ? (
        <div className="history-empty-box">
          No historical snapshots have been recorded for this monitoring group yet. Click{" "}
          <strong>Capture Today&apos;s Snapshot</strong> above or configure the daily CLI sync
          scheduler (<code>php backend/cli/daily_sync.php</code>) to start collecting daily
          progress.
        </div>
      ) : (
        <>
          {/* Group-level Daily / Weekly / Monthly Progress */}
          <div className="history-delta-grid">
            <GroupDeltaCard
              label="Group Daily Progress"
              data={summaryData?.groupSummary?.daily}
            />
            <GroupDeltaCard
              label="Group Weekly Progress (7d+)"
              data={summaryData?.groupSummary?.weekly}
            />
            <GroupDeltaCard
              label="Group Monthly Progress (30d+)"
              data={summaryData?.groupSummary?.monthly}
            />
          </div>

          {/* Group Trend Chart */}
          <TrendChart
            title={`Group Aggregate Solved Problems Trend (Last ${rangeDays} Days)`}
            points={summaryData?.groupTimeline || []}
            emptyLabel="No group timeline points recorded in this date range."
          />

          {/* Individual Student Historical Progress */}
          <div className="mt-4 pt-3 border-top border-secondary">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h6 className="mb-0">
                <i className="fa-solid fa-user-clock text-primary me-2"></i>
                Individual Student History
              </h6>
              <select
                className="form-select form-select-sm bg-dark text-light border-secondary w-auto"
                value={selectedUsername}
                onChange={(e) => setSelectedUsername(e.target.value)}
                aria-label="Select student for historical progress"
              >
                {studentOptions.map((s) => (
                  <option key={s.username} value={s.username}>
                    {s.usertitle} (/{s.username}) — {s.snapshotCount || 0} snapshot
                    {s.snapshotCount === 1 ? "" : "s"}
                  </option>
                ))}
              </select>
            </div>

            {loadingStudent ? (
              <div className="history-empty-box">Loading student history...</div>
            ) : studentError ? (
              <div className="alert alert-warning mb-0 small">{studentError}</div>
            ) : !studentHistory || (studentHistory.snapshots || []).length === 0 ? (
              <div className="history-empty-box">
                No historical snapshots stored yet for <code>/{selectedUsername}</code>.
              </div>
            ) : (
              <>
                <div className="history-delta-grid">
                  <StudentDeltaCard
                    label="Daily Progress"
                    data={studentHistory.progress?.daily}
                  />
                  <StudentDeltaCard
                    label="Weekly Progress (7d+)"
                    data={studentHistory.progress?.weekly}
                  />
                  <StudentDeltaCard
                    label="Monthly Progress (30d+)"
                    data={studentHistory.progress?.monthly}
                  />
                </div>

                <TrendChart
                  title={`${studentHistory.usertitle} (/${studentHistory.username}) — Solved Progress`}
                  points={studentHistory.snapshots}
                />

                <div className="table-responsive" style={{ maxHeight: "240px", overflowY: "auto" }}>
                  <table className="table table-dark table-sm table-hover align-middle mb-0 small">
                    <thead>
                      <tr>
                        <th>Date (UTC)</th>
                        <th>Total</th>
                        <th className="text-success">Easy</th>
                        <th className="text-warning">Med</th>
                        <th className="text-danger">Hard</th>
                        <th>Active Days</th>
                        <th>Streak</th>
                        <th>Activity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...studentHistory.snapshots].reverse().map((snap) => (
                        <tr key={snap.snapshotDate}>
                          <td>{snap.snapshotDate}</td>
                          <td>
                            <strong>{snap.totalSolved ?? "N/A"}</strong>
                          </td>
                          <td className="text-success">{snap.easySolved ?? "N/A"}</td>
                          <td className="text-warning">{snap.mediumSolved ?? "N/A"}</td>
                          <td className="text-danger">{snap.hardSolved ?? "N/A"}</td>
                          <td>{snap.totalActiveDays ?? "N/A"}</td>
                          <td>
                            {snap.currentStreak !== null && snap.currentStreak !== undefined
                              ? `${snap.currentStreak}d`
                              : "N/A"}
                          </td>
                          <td>
                            {snap.activityStatus === null || snap.activityStatus === undefined ? (
                              <span className="badge text-bg-secondary">N/A</span>
                            ) : Number(snap.activityStatus) === 1 ? (
                              <span className="badge text-bg-success">Active</span>
                            ) : (
                              <span className="badge text-bg-secondary">Inactive</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
