/**
 * Extract normalized Total/Easy/Medium/Hard solved counts from either
 * Phase 3 `solvedStats` or legacy `solved` array without inventing missing values.
 */
export function extractSolvedStats(userData) {
  if (userData?.solvedStats && typeof userData.solvedStats === "object") {
    return {
      total: userData.solvedStats.total ?? null,
      easy: userData.solvedStats.easy ?? null,
      medium: userData.solvedStats.medium ?? null,
      hard: userData.solvedStats.hard ?? null,
    };
  }

  const parsed = { total: null, easy: null, medium: null, hard: null };
  if (Array.isArray(userData?.solved)) {
    userData.solved.forEach((entry) => {
      const diff = String(entry?.difficulty || "").toLowerCase();
      const cnt = entry?.count;
      if (cnt === null || cnt === undefined || Number.isNaN(Number(cnt))) return;
      const num = Number(cnt);
      if (diff === "all") parsed.total = num;
      else if (diff === "easy") parsed.easy = num;
      else if (diff === "medium") parsed.medium = num;
      else if (diff === "hard") parsed.hard = num;
    });
  }
  return parsed;
}
