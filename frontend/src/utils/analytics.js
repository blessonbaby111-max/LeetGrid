import { extractSolvedStats } from "./leetcodeStats.js";

/**
 * Transparent Performance Score Formula:
 *   score = (easy * 1 + medium * 2 + hard * 3) + max(0, weeklyDelta) * 5 + round((activeDays / windowDays) * 50)
 * Returns null if Easy/Medium/Hard counts are unavailable (never penalizes missing data as 0).
 */
export function computePerformanceScore({
  easy,
  medium,
  hard,
  weeklyDelta = null,
  activeDaysInWindow = null,
  windowDays = 7,
}) {
  if (
    easy === null ||
    easy === undefined ||
    medium === null ||
    medium === undefined ||
    hard === null ||
    hard === undefined
  ) {
    return null;
  }

  const e = Number(easy);
  const m = Number(medium);
  const h = Number(hard);
  if ([e, m, h].some((n) => Number.isNaN(n))) {
    return null;
  }

  const weightedSolved = e * 1 + m * 2 + h * 3;
  const wDelta =
    weeklyDelta !== null && weeklyDelta !== undefined && !Number.isNaN(Number(weeklyDelta))
      ? Number(weeklyDelta)
      : 0;
  const progressPoints = wDelta > 0 ? wDelta * 5 : 0;

  let consistencyPoints = 0;
  if (
    activeDaysInWindow !== null &&
    activeDaysInWindow !== undefined &&
    !Number.isNaN(Number(activeDaysInWindow)) &&
    windowDays > 0
  ) {
    const ratio = Math.min(1, Math.max(0, Number(activeDaysInWindow) / windowDays));
    consistencyPoints = Math.round(ratio * 50);
  }

  return {
    score: weightedSolved + progressPoints + consistencyPoints,
    components: {
      weightedSolved,
      progressPoints,
      consistencyPoints,
    },
  };
}

/**
 * Retrieve UTC active days in trailing window (7, 14, or 30 days).
 * Uses backend `recentActivity` when present, falling back to `activedays[]` on older caches.
 */
export function getActiveDaysInWindow(user, windowDays) {
  if (!user || user.success !== true) {
    return { activeDays: null, priorDays: null, lastActiveDate: null };
  }

  const ra = user.recentActivity;
  if (ra && typeof ra === "object") {
    const key = windowDays === 7 ? "last7Days" : windowDays === 14 ? "last14Days" : "last30Days";
    const priorKey =
      windowDays === 7 ? "prior7Days" : windowDays === 14 ? "prior14Days" : "prior30Days";
    return {
      activeDays: typeof ra[key] === "number" ? ra[key] : null,
      priorDays: typeof ra[priorKey] === "number" ? ra[priorKey] : null,
      lastActiveDate: ra.lastActiveDate || null,
    };
  }

  // Fallback using activedays[] array from older cache entries
  const months = [...(user.activedays || [])].reverse();
  if (months.length === 0) {
    return { activeDays: null, priorDays: null, lastActiveDate: null };
  }

  let activeCount = 0;
  let priorCount = 0;
  let remaining = windowDays * 2;
  let collected = 0;

  for (const month of months) {
    const totalDays = parseInt(month.monthDays, 10) || 0;
    const activeSet = new Set(month.activeDays || []);
    for (let day = totalDays; day >= 1 && remaining > 0; day--) {
      if (collected < windowDays) {
        if (activeSet.has(day)) activeCount++;
      } else {
        if (activeSet.has(day)) priorCount++;
      }
      collected++;
      remaining--;
    }
    if (remaining === 0) break;
  }

  return { activeDays: activeCount, priorDays: priorCount, lastActiveDate: null };
}

/**
 * Classify student activity status strictly distinguishing verified 0 activity from missing data.
 */
export function classifyStudentActivity(user, historyEntry, windowDays) {
  const hasLive = Boolean(user && user.success === true);
  const snapCount = historyEntry?.snapshotCount || 0;

  if (!hasLive && snapCount === 0) {
    return {
      status: "insufficient_data",
      label: "Insufficient Data",
      reason: "LeetCode profile unavailable and no historical snapshots stored.",
      activeDaysInWindow: null,
      lastActiveDate: null,
    };
  }

  const { activeDays, priorDays, lastActiveDate } = getActiveDaysInWindow(user, windowDays);
  const weeklyDelta = historyEntry?.weekly?.available
    ? historyEntry.weekly.totalSolvedDelta
    : null;
  const dailyDelta = historyEntry?.daily?.available
    ? historyEntry.daily.totalSolvedDelta
    : null;

  if (
    (weeklyDelta !== null && weeklyDelta !== undefined && weeklyDelta < 0) ||
    (dailyDelta !== null && dailyDelta !== undefined && dailyDelta < 0)
  ) {
    return {
      status: "declined",
      label: "Declined",
      reason: "Historical snapshots show a decrease in solved count.",
      activeDaysInWindow: activeDays,
      lastActiveDate,
    };
  }

  if (activeDays !== null) {
    if (priorDays !== null && priorDays > 0 && activeDays === 0) {
      return {
        status: "declined",
        label: "Declined",
        reason: `0 active days in last ${windowDays}d vs ${priorDays} active day(s) in prior ${windowDays}d.`,
        activeDaysInWindow: activeDays,
        lastActiveDate,
      };
    }
    if (activeDays === 0) {
      return {
        status: "no_recent_activity",
        label: "No Recent Activity",
        reason: `Verified profile has 0 active days in the last ${windowDays} UTC days.`,
        activeDaysInWindow: 0,
        lastActiveDate,
      };
    }
    if (priorDays !== null && priorDays >= 3 && activeDays <= Math.floor(priorDays / 2)) {
      return {
        status: "declined",
        label: "Declined",
        reason: `Active days dropped from ${priorDays} to ${activeDays} vs prior ${windowDays} UTC days.`,
        activeDaysInWindow: activeDays,
        lastActiveDate,
      };
    }
    return {
      status: "active",
      label: "Active",
      reason: `${activeDays} active day(s) in the last ${windowDays} UTC days.`,
      activeDaysInWindow: activeDays,
      lastActiveDate,
    };
  }

  return {
    status: "insufficient_data",
    label: "Insufficient Data",
    reason: "Profile calendar unavailable; refresh monitor to check recent activity.",
    activeDaysInWindow: null,
    lastActiveDate: null,
  };
}

/**
 * Build leaderboard rows with standard competition ranking (1, 1, 3) and null-last sorting.
 */
export function buildLeaderboardRows(users, historyStudents, sortBy = "totalSolved", windowDays = 7) {
  const historyMap = new Map();
  (historyStudents || []).forEach((s) => {
    if (s?.username) {
      historyMap.set(String(s.username).toLowerCase(), s);
    }
  });

  const rows = (users || []).map((user) => {
    const uname = String(user?.username || "");
    const hist = historyMap.get(uname.toLowerCase()) || null;
    const stats = extractSolvedStats(user);
    const activity = classifyStudentActivity(user, hist, windowDays);

    const periodProgress =
      windowDays >= 30 && hist?.monthly?.available
        ? hist.monthly
        : hist?.weekly?.available
        ? hist.weekly
        : hist?.daily?.available
        ? hist.daily
        : null;

    const progressDelta =
      periodProgress && periodProgress.totalSolvedDelta !== null
        ? Number(periodProgress.totalSolvedDelta)
        : null;

    const weeklyDelta = hist?.weekly?.available ? hist.weekly.totalSolvedDelta : null;
    const scoreObj = computePerformanceScore({
      easy: stats.easy,
      medium: stats.medium,
      hard: stats.hard,
      weeklyDelta,
      activeDaysInWindow: activity.activeDaysInWindow,
      windowDays,
    });

    const streak =
      user?.streak !== null && user?.streak !== undefined && !Number.isNaN(Number(user.streak))
        ? Number(user.streak)
        : null;

    let sortMetric = null;
    if (sortBy === "totalSolved") {
      sortMetric = stats.total;
    } else if (sortBy === "recentProgress") {
      sortMetric = progressDelta;
    } else if (sortBy === "activity") {
      sortMetric = activity.activeDaysInWindow;
    } else if (sortBy === "performanceScore") {
      sortMetric = scoreObj ? scoreObj.score : null;
    }

    return {
      username: uname,
      usertitle: user?.usertitle || uname,
      profileimg: user?.profileimg || "",
      success: user?.success === true,
      totalSolved: stats.total,
      easySolved: stats.easy,
      mediumSolved: stats.medium,
      hardSolved: stats.hard,
      streak,
      totalActiveDays: user?.totalActiveDays ?? null,
      activity,
      periodProgress,
      progressDelta,
      performanceScore: scoreObj,
      sortMetric,
      rawUser: user,
      historyEntry: hist,
    };
  });

  rows.sort((a, b) => {
    const aHas = a.sortMetric !== null && a.sortMetric !== undefined;
    const bHas = b.sortMetric !== null && b.sortMetric !== undefined;
    if (aHas && !bHas) return -1;
    if (!aHas && bHas) return 1;
    if (aHas && bHas && b.sortMetric !== a.sortMetric) {
      return b.sortMetric - a.sortMetric;
    }
    // Secondary tie-breakers for deterministic ordering
    const aTotal = a.totalSolved ?? -1;
    const bTotal = b.totalSolved ?? -1;
    if (bTotal !== aTotal) return bTotal - aTotal;
    return a.username.localeCompare(b.username);
  });

  // Standard competition ranking (1, 1, 3) on primary sort metric; null metrics get rank null ("—")
  let lastMetric = null;
  let lastRank = 0;
  rows.forEach((row, index) => {
    if (row.sortMetric === null || row.sortMetric === undefined) {
      row.rank = null;
      return;
    }
    if (lastMetric !== null && row.sortMetric === lastMetric) {
      row.rank = lastRank;
    } else {
      row.rank = index + 1;
      lastRank = row.rank;
      lastMetric = row.sortMetric;
    }
  });

  return rows;
}

/**
 * Prevent CSV formula injection (=, +, -, @, tab, CR) and quote per RFC 4180.
 */
export function escapeCsvCellSafe(value, allowSignedNumber = false) {
  let str = String(value ?? "");
  const isPureNumber = allowSignedNumber && /^-?\d+(\.\d+)?$/.test(str.trim());
  if (!isPureNumber && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
