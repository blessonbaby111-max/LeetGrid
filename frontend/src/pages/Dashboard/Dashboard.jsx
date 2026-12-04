import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import ViewCard from "../../components/ViewCard/ViewCard";
import { extractSolvedStats } from "../../utils/leetcodeStats";
import CsvImportPreview from "../../components/CsvImportPreview/CsvImportPreview";
import HistoricalProgress from "../../components/HistoricalProgress/HistoricalProgress";
import AnalyticsSuite from "../../components/AnalyticsSuite/AnalyticsSuite";
import { buildCsvPreview, extractLeetCodeHandle, formatStudentLine } from "../../utils/csvImport";
import { escapeCsvCellSafe } from "../../utils/analytics";
import "./styles.css";
import { toast } from "react-toastify";
import { apiPost, getApiErrorMessage } from "../../api/client";

const USERNAME_REGEX = /^[A-Za-z0-9_-]{3,20}$/;

function formatUtcTimestamp(isoString) {
  if (!isoString) return "";
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleString();
}

export default function Dashboard() {
  const { viewID } = useParams();
  const { sessionRefresh } = useOutletContext();

  const [users, setUsers] = useState(null);
  const [viewName, setViewName] = useState("");
  const [storedUsers, setStoredUsers] = useState([]);
  const [cachedAt, setCachedAt] = useState("");
  const [selectedDays, setSelectedDays] = useState(3);

  const [currentState, setCurrentState] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [isRefreshingGroup, setIsRefreshingGroup] = useState(false);
  const [refreshingUsers, setRefreshingUsers] = useState({});
  const [historyStudents, setHistoryStudents] = useState([]);

  const handleHistorySummaryLoaded = useCallback((payload) => {
    setHistoryStudents(Array.isArray(payload?.students) ? payload.students : []);
  }, []);

  // Group Editor state
  const [isEditing, setIsEditing] = useState(false);
  const [editViewName, setEditViewName] = useState("");
  const [editStudents, setEditStudents] = useState([]);
  const [addStudentsText, setAddStudentsText] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // CSV preview inside Group Editor
  const [csvRawText, setCsvRawText] = useState("");
  const [csvFileName, setCsvFileName] = useState("");
  const [csvPreview, setCsvPreview] = useState(null);

  const daysSort = useRef(null);
  const navigator = useNavigate();

  const computeOnTrackList = useCallback((data, lastNDays) => {
    const newData = JSON.parse(JSON.stringify(data || []));
    const requestedDays = parseInt(lastNDays, 10) || 3;

    newData.forEach((user) => {
      const recentDays = [];
      const months = [...(user.activedays || [])].reverse();

      let daysNeeded = requestedDays;
      let skipToday = true;

      for (const month of months) {
        const totalDays = parseInt(month.monthDays, 10);
        const activeSet = new Set(month.activeDays);

        let startDay = totalDays;
        if (skipToday) {
          startDay = totalDays - 1;
          skipToday = false;
        }

        for (let day = startDay; day > 0 && daysNeeded > 0; day--) {
          recentDays.push({ day, activeSet });
          daysNeeded--;
        }

        if (daysNeeded === 0) break;
      }

      const missedAny = recentDays.some(({ day, activeSet }) => !activeSet.has(day));
      user.ontrack = user.success === true && !missedAny;
    });

    return newData;
  }, []);

  const applyViewPayload = useCallback(
    (payload, daysToApply) => {
      const resolvedName = payload?.viewName || "";
      const rawUsers = Array.isArray(payload?.data) ? payload.data : [];
      const rawStored = Array.isArray(payload?.storedUsers)
        ? payload.storedUsers
        : rawUsers.map((u) => [u.username, u.usertitle || ""]);

      setViewName(resolvedName);
      setStoredUsers(rawStored);
      setCachedAt(payload?.cachedAt || "");
      setUsers(computeOnTrackList(rawUsers, daysToApply));
    },
    [computeOnTrackList]
  );

  const displayView = useCallback(
    (event) => {
      event?.preventDefault();
      setCurrentState("loading");
      setErrorMessage("");
      setIsEditing(false);
      setHistoryStudents([]);

      apiPost({
        service: "viewDisplay",
        viewID: viewID,
      })
        .then((response) => {
          if (response.data.success === false) {
            const msg = response.data.message || "Failed to load monitor.";
            if (msg === "AUTH_ERROR") {
              navigator("/login");
              return;
            }
            toast.error(msg, {
              position: "top-right",
              autoClose: 5000,
              closeOnClick: true,
              draggable: true,
              theme: "colored",
            });
            setErrorMessage(msg);
            setCurrentState("error");
          } else {
            setCurrentState("loaded");
            setSelectedDays(3);
            if (daysSort.current) {
              daysSort.current.value = "3";
            }
            applyViewPayload(response.data.message, 3);
          }
        })
        .catch((error) => {
          const msg = getApiErrorMessage(error);
          toast.error(msg, {
            position: "top-right",
            autoClose: 5000,
            closeOnClick: true,
            draggable: true,
            theme: "colored",
          });
          setErrorMessage(msg);
          setCurrentState("error");
        });
    },
    [applyViewPayload, navigator, viewID]
  );

  useEffect(() => {
    document.title = `${import.meta.env.VITE_APP_TITLE}: Dashboard`;
    displayView();
  }, [displayView]);

  function handleDaysFilterChange(newDays) {
    const parsedDays = parseInt(newDays, 10) || 3;
    setSelectedDays(parsedDays);
    if (Array.isArray(users)) {
      setUsers(computeOnTrackList(users, parsedDays));
    }
  }

  function refreshGroup() {
    if (isRefreshingGroup) return;
    setIsRefreshingGroup(true);

    apiPost({
      service: "viewRefresh",
      viewID: viewID,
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
        } else {
          applyViewPayload(response.data.message, selectedDays);
          toast.success("Monitor refreshed with latest LeetCode data.", {
            position: "top-right",
            autoClose: 2500,
            closeOnClick: true,
            draggable: true,
            theme: "colored",
          });
        }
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
        setIsRefreshingGroup(false);
      });
  }

  function refreshSingleUser(username) {
    if (!username || refreshingUsers[username]) return;
    setRefreshingUsers((prev) => ({ ...prev, [username]: true }));

    apiPost({
      service: "viewRefresh",
      viewID: viewID,
      username: username,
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

        const payload = response.data.message;
        if (payload?.cachedAt) {
          setCachedAt(payload.cachedAt);
        }
        if (payload?.refreshedUser) {
          setUsers((prevUsers) => {
            if (!Array.isArray(prevUsers)) return prevUsers;
            const updated = prevUsers.map((entry) =>
              entry.username?.toLowerCase() === username.toLowerCase()
                ? payload.refreshedUser
                : entry
            );
            return computeOnTrackList(updated, selectedDays);
          });
          toast.success(`Refreshed ${username}.`, {
            position: "top-right",
            autoClose: 2000,
            closeOnClick: true,
            draggable: true,
            theme: "colored",
          });
        }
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
        setRefreshingUsers((prev) => ({ ...prev, [username]: false }));
      });
  }

  function openGroupEditor() {
    setEditViewName(viewName || "");
    setEditStudents(
      (storedUsers || []).map((pair, idx) => ({
        id: `${pair[0]}-${idx}`,
        username: String(pair[0] || ""),
        title: String(pair[1] || ""),
      }))
    );
    setAddStudentsText("");
    setCsvPreview(null);
    setCsvRawText("");
    setCsvFileName("");
    setIsEditing(true);
  }

  function removeStudentFromEditor(id) {
    setEditStudents((prev) => prev.filter((item) => item.id !== id));
  }

  function handleAddManualStudents() {
    const lines = addStudentsText
      .split(/\r\n|\n|\r/)
      .map((l) => l.trim())
      .filter((l) => l !== "");

    if (lines.length === 0) return;

    const newItems = [];
    const invalidLines = [];

    lines.forEach((line, idx) => {
      const commaIdx = line.indexOf(",");
      const rawUser = commaIdx >= 0 ? line.slice(0, commaIdx).trim() : line;
      const rawTitle = commaIdx >= 0 ? line.slice(commaIdx + 1).trim().slice(0, 50) : "";
      const extracted = extractLeetCodeHandle(rawUser);

      if (!USERNAME_REGEX.test(extracted)) {
        invalidLines.push(rawUser || line);
      } else {
        newItems.push({
          id: `${extracted}-${Date.now()}-${idx}`,
          username: extracted,
          title: rawTitle,
        });
      }
    });

    if (invalidLines.length > 0) {
      toast.error(
        `Invalid LeetCode username(s): ${invalidLines.slice(0, 3).join(", ")}${
          invalidLines.length > 3 ? "..." : ""
        }`,
        {
          position: "top-right",
          autoClose: 5000,
          closeOnClick: true,
          draggable: true,
          theme: "colored",
        }
      );
      return;
    }

    if (editStudents.length + newItems.length > 50) {
      toast.error("Max users per monitoring group is 50.", {
        position: "top-right",
        autoClose: 5000,
        closeOnClick: true,
        draggable: true,
        theme: "colored",
      });
      return;
    }

    setEditStudents((prev) => [...prev, ...newItems]);
    setAddStudentsText("");
  }

  function handleEditorCsvSelection(event) {
    const input = event.target;
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
      const text = String(e.target.result || "");
      setCsvFileName(file.name);
      setCsvRawText(text);
      setCsvPreview(buildCsvPreview(text));
      input.value = "";
    };
    reader.readAsText(file);
  }

  function handleApplyEditorCsv(validEntries, mode) {
    const mapped = validEntries.map((entry, idx) => ({
      id: `${entry.username}-${Date.now()}-${idx}`,
      username: entry.username,
      title: entry.title,
    }));

    if (mode === "append") {
      setEditStudents((prev) => [...prev, ...mapped]);
    } else {
      setEditStudents(mapped);
    }
    setCsvPreview(null);
    setCsvRawText("");
    setCsvFileName("");
  }

  function saveGroupEdits(event) {
    event.preventDefault();
    const trimmedName = editViewName.trim();
    if (!trimmedName) {
      toast.error("Monitor name cannot be empty.", {
        position: "top-right",
        autoClose: 4000,
        closeOnClick: true,
        draggable: true,
        theme: "colored",
      });
      return;
    }
    if (editStudents.length === 0) {
      toast.error("A monitoring group must contain at least 1 student.", {
        position: "top-right",
        autoClose: 4000,
        closeOnClick: true,
        draggable: true,
        theme: "colored",
      });
      return;
    }
    if (editStudents.length > 50) {
      toast.error("Max users per monitoring group is 50.", {
        position: "top-right",
        autoClose: 4000,
        closeOnClick: true,
        draggable: true,
        theme: "colored",
      });
      return;
    }

    const serializedUsers = editStudents
      .map((item) => formatStudentLine(item.username, item.title))
      .join("{:}");

    setIsSavingEdit(true);
    apiPost({
      service: "viewUpdate",
      viewID: viewID,
      viewName: trimmedName,
      usersList: serializedUsers,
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
        } else {
          toast.success("Monitoring group updated.", {
            position: "top-right",
            autoClose: 2500,
            closeOnClick: true,
            draggable: true,
            theme: "colored",
          });
          setIsEditing(false);
          sessionRefresh();
          displayView();
        }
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
        setIsSavingEdit(false);
      });
  }

  function deleteView() {
    if (!confirm("Are you sure you want to delete this monitor? there is no going back!")) {
      return;
    }

    apiPost({
      service: "viewDelete",
      viewID: viewID,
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
        } else {
          sessionRefresh();
          navigator("/dashboard");
        }
      })
      .catch((error) => {
        toast.error(getApiErrorMessage(error), {
          position: "top-right",
          autoClose: 5000,
          closeOnClick: true,
          draggable: true,
          theme: "colored",
        });
      });
  }

  function exportCSV(currentUsers) {
    if (!Array.isArray(currentUsers)) {
      return;
    }
    const offtrackUsers = currentUsers.filter((user) => !user.ontrack);
    const ontrackUsers = currentUsers.filter((user) => user.ontrack);

    const csvRows = [];
    const header = [
      escapeCsvCellSafe("Status"),
      escapeCsvCellSafe("Name"),
      escapeCsvCellSafe("Leetcode Profile"),
      escapeCsvCellSafe("Total Solved"),
      escapeCsvCellSafe("Easy"),
      escapeCsvCellSafe("Medium"),
      escapeCsvCellSafe("Hard"),
      escapeCsvCellSafe("Current Streak"),
      escapeCsvCellSafe("Total Active Days"),
      escapeCsvCellSafe("Global Ranking"),
    ].join(",");

    const toRow = (statusLabel, user) => {
      const stats = extractSolvedStats(user);
      return [
        escapeCsvCellSafe(statusLabel),
        escapeCsvCellSafe(user.usertitle || user.username),
        escapeCsvCellSafe(user.username),
        escapeCsvCellSafe(stats.total ?? "N/A", true),
        escapeCsvCellSafe(stats.easy ?? "N/A", true),
        escapeCsvCellSafe(stats.medium ?? "N/A", true),
        escapeCsvCellSafe(stats.hard ?? "N/A", true),
        escapeCsvCellSafe(user.streak ?? "N/A", true),
        escapeCsvCellSafe(user.totalActiveDays ?? "N/A", true),
        escapeCsvCellSafe(user.ranking || "N/A", true),
      ].join(",");
    };

    csvRows.push(header);
    offtrackUsers.forEach((user) => {
      csvRows.push(toRow("OFF-TRACK", user));
    });

    csvRows.push("");
    csvRows.push(header);
    ontrackUsers.forEach((user) => {
      csvRows.push(toRow("ON-TRACK", user));
    });

    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const objectUrl = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "leetcode_export.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1000);
  }

  const summary = useMemo(() => {
    if (!Array.isArray(users)) {
      return {
        totalStudents: 0,
        activeCount: 0,
        inactiveCount: 0,
        unavailableCount: 0,
        loadedWithStats: 0,
        totalSolved: 0,
        easySolved: 0,
        mediumSolved: 0,
        hardSolved: 0,
      };
    }

    let activeCount = 0;
    let inactiveCount = 0;
    let unavailableCount = 0;
    let loadedWithStats = 0;
    let totalSolved = 0;
    let easySolved = 0;
    let mediumSolved = 0;
    let hardSolved = 0;

    users.forEach((u) => {
      if (u.success !== true) {
        unavailableCount++;
      }
      if (u.ontrack) {
        activeCount++;
      } else {
        inactiveCount++;
      }

      const stats = extractSolvedStats(u);
      if (u.success === true && stats.total !== null) {
        loadedWithStats++;
        totalSolved += stats.total;
        easySolved += stats.easy ?? 0;
        mediumSolved += stats.medium ?? 0;
        hardSolved += stats.hard ?? 0;
      }
    });

    return {
      totalStudents: users.length,
      activeCount,
      inactiveCount,
      unavailableCount,
      loadedWithStats,
      totalSolved,
      easySolved,
      mediumSolved,
      hardSolved,
    };
  }, [users]);

  const offtrackUsers = useMemo(
    () => (Array.isArray(users) ? users.filter((u) => !u.ontrack) : []),
    [users]
  );
  const ontrackUsers = useMemo(
    () => (Array.isArray(users) ? users.filter((u) => u.ontrack) : []),
    [users]
  );

  return (
    <div className="dashboard-card">
      {currentState === "loading" ? (
        <>
          <div className="content-placeholder mb-3 w-25">
            <div className="content-placeholder-loader"></div>
          </div>
          <div className="row g-4">
            <div className="col-12 col-xl-6">
              <div className="content-placeholder">
                <div className="content-placeholder-loader p-5"></div>
              </div>
            </div>
            <div className="col-12 col-xl-6">
              <div className="content-placeholder">
                <div className="content-placeholder-loader p-5"></div>
              </div>
            </div>
          </div>

          <div className="content-placeholder mt-5 mb-3 w-25">
            <div className="content-placeholder-loader"></div>
          </div>
          <div className="row g-4">
            <div className="col-12 col-xl-6">
              <div className="content-placeholder">
                <div className="content-placeholder-loader p-5"></div>
              </div>
            </div>
            <div className="col-12 col-xl-6">
              <div className="content-placeholder">
                <div className="content-placeholder-loader p-5"></div>
              </div>
            </div>
          </div>
        </>
      ) : (
        ""
      )}

      {currentState === "error" ? (
        <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
          <span>{errorMessage || "Unable to load monitor data."}</span>
          <button type="button" className="btn btn-sm btn-outline-light" onClick={displayView}>
            Retry
          </button>
        </div>
      ) : (
        ""
      )}

      {currentState === "loaded" && Array.isArray(users) ? (
        <>
          {/* Monitor Header & Actions */}
          <div className="dashboard-header">
            <div className="track">
              <div>
                <div className="fw-bold fs-5">
                  <i className="fa-solid fa-terminal text-secondary me-2"></i>
                  {viewName || `Monitor #${viewID}`}
                </div>
                {cachedAt ? (
                  <div className="small text-secondary">
                    Last synced: {formatUtcTimestamp(cachedAt)}
                  </div>
                ) : null}
              </div>

              <div className="ontrack-actions">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-info"
                  disabled={isRefreshingGroup}
                  onClick={refreshGroup}
                >
                  <i
                    className={`fa-solid fa-rotate-right me-1 ${
                      isRefreshingGroup ? "fa-spin" : ""
                    }`}
                  ></i>
                  {isRefreshingGroup ? "Refreshing..." : "Refresh"}
                </button>

                <button
                  type="button"
                  className="btn btn-sm btn-outline-light"
                  onClick={() => (isEditing ? setIsEditing(false) : openGroupEditor())}
                >
                  <i className="fa-solid fa-pen-to-square me-1"></i>
                  {isEditing ? "Close Editor" : "Edit Group"}
                </button>

                <span
                  onClick={() => {
                    exportCSV(users);
                  }}
                  className="pointer"
                >
                  <i className="fa-solid fa-download text-success"></i> Export
                </span>

                <span>
                  <i className="fa-solid fa-sort text-primary"></i> Based on the last
                  <select
                    ref={daysSort}
                    name="byDays"
                    id="byDays"
                    className="mx-2"
                    value={String(selectedDays)}
                    onChange={(e) => handleDaysFilterChange(e.target.value)}
                  >
                    <option value="30">30</option>
                    <option value="14">14</option>
                    <option value="7">7</option>
                    <option value="3">3</option>
                    <option value="2">2</option>
                    <option value="1">1</option>
                  </select>
                  Days
                </span>

                <span onClick={deleteView} className="pointer">
                  <i className="fa-solid fa-trash text-danger"></i> Delete
                </span>
              </div>
            </div>
          </div>

          {/* Group Editor Panel */}
          {isEditing ? (
            <div className="group-editor-card shadow-sm">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="mb-0">
                  <i className="fa-solid fa-pen-to-square me-2 text-info"></i>
                  Edit Monitoring Group
                </h6>
                <span
                  className={`badge ${
                    editStudents.length > 50 ? "text-bg-danger" : "text-bg-secondary"
                  }`}
                >
                  {editStudents.length} / 50 students
                </span>
              </div>

              <form onSubmit={saveGroupEdits}>
                <div className="mb-3">
                  <label htmlFor="editViewName" className="form-label small text-secondary">
                    Monitor Name (max 20 characters displayed)
                  </label>
                  <input
                    id="editViewName"
                    type="text"
                    className="form-control"
                    value={editViewName}
                    onChange={(e) => setEditViewName(e.target.value)}
                    required
                  />
                </div>

                <div className="mb-3">
                  <div className="small text-secondary mb-2">
                    Current Students ({editStudents.length})
                  </div>
                  {editStudents.length === 0 ? (
                    <div className="text-warning small">
                      No students currently in the group. Add at least 1 student below before saving.
                    </div>
                  ) : (
                    <div className="student-chip-list">
                      {editStudents.map((student) => (
                        <div key={student.id} className="student-chip">
                          <span>
                            <strong>{student.username}</strong>
                            {student.title ? ` (${student.title})` : ""}
                          </span>
                          <button
                            type="button"
                            className="btn btn-sm btn-link text-danger p-0"
                            onClick={() => removeStudentFromEditor(student.id)}
                            title={`Remove ${student.username}`}
                          >
                            <i className="fa-solid fa-xmark"></i>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="addStudentsBox" className="form-label small text-secondary">
                    Add Students (one per line: <code>username</code>,{" "}
                    <code>username,Display Name</code>, or{" "}
                    <code>https://leetcode.com/u/username</code>)
                  </label>
                  <div className="d-flex flex-column gap-2">
                    <textarea
                      id="addStudentsBox"
                      rows="3"
                      className="form-control"
                      value={addStudentsText}
                      onChange={(e) => setAddStudentsText(e.target.value)}
                      placeholder="neal_wu,Neal Wu"
                    />
                    <div className="d-flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-success"
                        disabled={addStudentsText.trim() === ""}
                        onClick={handleAddManualStudents}
                      >
                        <i className="fa-solid fa-user-plus me-1"></i> Add Entries
                      </button>
                      <input
                        type="file"
                        id="editCsvFile"
                        className="d-none"
                        accept=".csv,text/csv"
                        onChange={handleEditorCsvSelection}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => document.getElementById("editCsvFile").click()}
                      >
                        <i className="fa-solid fa-file-import me-1"></i> Import CSV
                      </button>
                    </div>
                  </div>
                </div>

                <CsvImportPreview
                  fileName={csvFileName}
                  preview={csvPreview}
                  existingCount={editStudents.length}
                  maxUsers={50}
                  onToggleSkipHeader={(skip) =>
                    csvRawText && setCsvPreview(buildCsvPreview(csvRawText, skip))
                  }
                  onApply={handleApplyEditorCsv}
                  onCancel={() => {
                    setCsvPreview(null);
                    setCsvRawText("");
                    setCsvFileName("");
                  }}
                />

                <div className="d-flex justify-content-end gap-2 mt-3">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    disabled={isSavingEdit}
                    onClick={() => setIsEditing(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-success"
                    disabled={isSavingEdit || editStudents.length === 0 || editStudents.length > 50}
                  >
                    {isSavingEdit ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          ) : null}

          {/* Faculty Summary KPI Row */}
          <div className="summary-kpi-grid">
            <div className="summary-kpi-card">
              <div className="summary-kpi-label">Monitored Students</div>
              <div className="summary-kpi-value">{summary.totalStudents}</div>
              <div className="summary-kpi-sub">
                {summary.unavailableCount > 0
                  ? `${summary.unavailableCount} unavailable`
                  : "All profiles loaded"}
              </div>
            </div>

            <div className="summary-kpi-card">
              <div className="summary-kpi-label">On Track (Active)</div>
              <div className="summary-kpi-value text-success">{summary.activeCount}</div>
              <div className="summary-kpi-sub">
                Last {selectedDays} day{selectedDays > 1 ? "s" : ""} active
              </div>
            </div>

            <div className="summary-kpi-card">
              <div className="summary-kpi-label">Out of Track (Inactive)</div>
              <div className="summary-kpi-value text-danger">{summary.inactiveCount}</div>
              <div className="summary-kpi-sub">
                Missed ≥1 of last {selectedDays} day{selectedDays > 1 ? "s" : ""}
              </div>
            </div>

            <div className="summary-kpi-card">
              <div className="summary-kpi-label">Group Problems Solved</div>
              <div className="summary-kpi-value">
                {summary.loadedWithStats > 0
                  ? new Intl.NumberFormat().format(summary.totalSolved)
                  : "N/A"}
              </div>
              <div className="summary-kpi-sub">
                {summary.loadedWithStats > 0 ? (
                  <>
                    <span className="text-success">E:{summary.easySolved}</span>{" · "}
                    <span className="text-warning">M:{summary.mediumSolved}</span>{" · "}
                    <span className="text-danger">H:{summary.hardSolved}</span>
                  </>
                ) : (
                  "No valid stats available"
                )}
              </div>
            </div>
          </div>

          {users.length === 0 ? (
            <div className="empty-section-box mb-4">
              No students are currently configured in this monitoring group. Click{" "}
              <strong>Edit Group</strong> to add students.
            </div>
          ) : (
            <>
              <div className="track mb-2">
                <div className="text-danger track-title mb-2">
                  <i className="fa-solid fa-triangle-exclamation"></i> Out of track Users (
                  {offtrackUsers.length})
                </div>
              </div>

              {offtrackUsers.length === 0 ? (
                <div className="empty-section-box mb-5">
                  All monitored students are currently on track for the selected{" "}
                  {selectedDays}-day window.
                </div>
              ) : (
                <div className="row g-4 mb-5">
                  {offtrackUsers.map((user, index) => {
                    const uDisplay =
                      user.display && user.display === "none"
                        ? "d-none"
                        : "col-12 col-xl-6";
                    return (
                      <div key={user.username || index} className={uDisplay}>
                        <div className="userView shadow-sm">
                          <ViewCard
                            userData={user}
                            onRefreshUser={refreshSingleUser}
                            isRefreshingUser={Boolean(refreshingUsers[user.username])}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="text-success mb-2 track-title">
                <i className="fa-solid fa-check"></i> On Track Users ({ontrackUsers.length})
              </div>

              {ontrackUsers.length === 0 ? (
                <div className="empty-section-box mb-5">
                  No students meet the consecutive {selectedDays}-day activity filter yet.
                </div>
              ) : (
                <div className="row g-4 mb-5">
                  {ontrackUsers.map((user, index) => {
                    const uDisplay =
                      user.display && user.display === "none"
                        ? "d-none"
                        : "col-12 col-xl-6";
                    return (
                      <div key={user.username || index} className={uDisplay}>
                        <div className="userView shadow-sm">
                          <ViewCard
                            userData={user}
                            onRefreshUser={refreshSingleUser}
                            isRefreshingUser={Boolean(refreshingUsers[user.username])}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* Phase 4 Historical Progress & Trends */}
          <HistoricalProgress
            key={`hist-${viewID}`}
            viewID={viewID}
            users={users}
            navigator={navigator}
            onSummaryLoaded={handleHistorySummaryLoaded}
          />

          {/* Phase 5 Analytics, Leaderboard, Reports & Group Comparison */}
          <AnalyticsSuite
            key={`analytics-${viewID}`}
            viewID={viewID}
            viewName={viewName}
            users={users}
            historyStudents={historyStudents}
            navigator={navigator}
          />
        </>
      ) : (
        ""
      )}
    </div>
  );
}
