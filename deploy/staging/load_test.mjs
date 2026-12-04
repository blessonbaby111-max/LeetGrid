/**
 * Controlled Staging Concurrency & Performance Load Test
 * Usage:
 *   node deploy/staging/load_test.mjs --api=http://127.0.0.1:8000/api.php --origin=http://localhost:5173 --concurrency=10
 *   node deploy/staging/load_test.mjs --api=http://127.0.0.1:8000/api.php --concurrency=25 --requests=100
 *   node deploy/staging/load_test.mjs --api=http://127.0.0.1:8000/api.php --concurrency=50 --requests=200
 *
 * Uses existing cached/snapshot endpoints (userData, historySummary, analyticsReport, groupComparison)
 * so LeetCode's external endpoint is NOT hammered during load testing.
 */

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [k, v] = arg.replace(/^--/, "").split("=");
    return [k, v ?? "true"];
  })
);

if (args["dry-run"] === "true") {
  console.log("LOAD_TEST_SCRIPT_READY");
  process.exit(0);
}

const apiUrl = args.api || "http://127.0.0.1:8000/api.php";
const origin = args.origin || "http://localhost:5173";
const concurrency = Math.max(1, parseInt(args.concurrency || "10", 10));
const totalRequests = Math.max(concurrency, parseInt(args.requests || String(concurrency * 4), 10));
const username = args.username || "";
const password = args.password || "";
const viewId = args.viewId || "";

if (!username || !password || !viewId) {
  console.error("Provide --username=... --password=... --viewId=... for authenticated staging benchmark.");
  process.exit(1);
}

async function loginSession() {
  const res = await fetch(apiUrl, {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ service: "userLogin", username, password }),
  });
  const setCookie = res.headers.get("set-cookie") || "";
  const cookiePair = setCookie.split(";")[0];
  const json = await res.json();
  if (!json.success || !cookiePair) {
    throw new Error(`Login failed for ${username}: ${json.message || res.status}`);
  }
  return { cookie: cookiePair, csrfToken: json.csrfToken || "" };
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

async function main() {
  const sessions = [];
  for (let i = 0; i < concurrency; i++) {
    sessions.push(await loginSession());
  }

  const endpoints = [
    { service: "userData" },
    { service: "historySummary", viewID: viewId, days: "30" },
    { service: "analyticsReport", viewID: viewId, period: "weekly" },
    { service: "groupComparison", activityDays: "7" },
  ];

  const latencies = [];
  let errors = 0;
  let nextIdx = 0;
  const startAll = performance.now();

  async function worker(session) {
    while (true) {
      const i = nextIdx++;
      if (i >= totalRequests) break;
      const payload = endpoints[i % endpoints.length];
      const t0 = performance.now();
      try {
        const res = await fetch(apiUrl, {
          method: "POST",
          headers: {
            Origin: origin,
            Cookie: session.cookie,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams(payload),
        });
        const json = await res.json();
        if (!res.ok || json.success === false) {
          errors++;
        }
      } catch {
        errors++;
      } finally {
        latencies.push(performance.now() - t0);
      }
    }
  }

  await Promise.all(sessions.map((s) => worker(s)));
  const totalMs = performance.now() - startAll;

  // Clean up test sessions
  await Promise.all(
    sessions.map((s) =>
      fetch(apiUrl, {
        method: "POST",
        headers: {
          Origin: origin,
          Cookie: s.cookie,
          "X-CSRF-Token": s.csrfToken,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ service: "userLogout" }),
      }).catch(() => {})
    )
  );

  latencies.sort((a, b) => a - b);
  const avg = latencies.reduce((a, b) => a + b, 0) / Math.max(1, latencies.length);
  const rps = (totalRequests / (totalMs / 1000)).toFixed(2);

  console.log(
    JSON.stringify(
      {
        concurrency,
        totalRequests,
        errors,
        errorRatePct: Number(((errors / totalRequests) * 100).toFixed(2)),
        totalDurationMs: Math.round(totalMs),
        rps: Number(rps),
        latencyMs: {
          min: Number((latencies[0] || 0).toFixed(2)),
          avg: Number(avg.toFixed(2)),
          p95: Number(percentile(latencies, 95).toFixed(2)),
          max: Number((latencies[latencies.length - 1] || 0).toFixed(2)),
        },
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
