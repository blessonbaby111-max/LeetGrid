import React from "react";
import "./styles.css";
import avatar from "../../assets/avatar.png";
import { extractSolvedStats } from "../../utils/leetcodeStats";

function formatStatValue(val, suffix = "") {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return "N/A";
  }
  return `${new Intl.NumberFormat().format(Number(val))}${suffix}`;
}

export default function ViewCard({
  userData,
  onRefreshUser,
  isRefreshingUser = false,
}) {
  function openProfile(profileID) {
    window.open(
      "https://leetcode.com/u/" + profileID + "/",
      "_blank",
      "noopener,noreferrer"
    );
  }

  function generateMonths(activedays) {
    return (
      <>
        {(activedays || []).map((month) => {
          const days = [];
          for (let i = 1; i <= month.monthDays; i++) {
            let activeClass = "day";
            const currentMonth = month.activeDays;
            if (currentMonth && currentMonth.includes(i)) {
              activeClass = activeClass + " activeDay";
            }

            days.push(
              <div key={i} className={activeClass}>
                {i}
              </div>
            );
          }

          return (
            <div key={month.monthName} className="col-auto">
              <div className="month">
                <div className="monthTitle">{month.monthName}</div>
                <div className="monthsGrid">{days}</div>
                {month.missedDays > 0 ? (
                  <div className="missedDays text-danger">
                    <i className="fa-solid fa-xmark"></i> {month.missedDays} days
                  </div>
                ) : (
                  <div className="missedDays noned text-success">
                    <i className="fa-solid fa-check"></i> onTrack
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </>
    );
  }

  const formattedRanking =
    userData.ranking !== "" &&
    userData.ranking !== null &&
    userData.ranking !== undefined &&
    !Number.isNaN(Number(userData.ranking))
      ? new Intl.NumberFormat().format(Number(userData.ranking))
      : "N/A";

  const solvedStats = extractSolvedStats(userData);
  const streak =
    userData.streak !== null &&
    userData.streak !== undefined &&
    !Number.isNaN(Number(userData.streak))
      ? Number(userData.streak)
      : null;
  const totalActiveDays =
    userData.totalActiveDays !== null &&
    userData.totalActiveDays !== undefined &&
    !Number.isNaN(Number(userData.totalActiveDays))
      ? Number(userData.totalActiveDays)
      : null;

  return (
    <div className="row g-0">
      <div className="col-12 col-xl-4">
        <div className="userInfo">
          <div className="userCardTopBar">
            {userData.success !== true ? (
              <span className="badge text-bg-secondary">Unavailable</span>
            ) : userData.ontrack ? (
              <span className="badge text-bg-success">On Track</span>
            ) : (
              <span className="badge text-bg-danger">Out of Track</span>
            )}
            {onRefreshUser ? (
              <button
                type="button"
                className="userRefreshBtn"
                disabled={isRefreshingUser}
                onClick={() => onRefreshUser(userData.username)}
                title="Refresh this student's LeetCode profile"
              >
                <i
                  className={`fa-solid fa-rotate-right ${
                    isRefreshingUser ? "fa-spin" : ""
                  }`}
                ></i>
              </button>
            ) : null}
          </div>

          <div className="userImg">
            {userData.profileimg ? (
              <img
                src={userData.profileimg}
                alt={userData.usertitle || userData.username}
              />
            ) : (
              <img src={avatar} alt="Default avatar" />
            )}
          </div>

          <div className="userDisplay">
            <div className="userName" title={userData.usertitle || userData.username}>
              <div>
                <i className="fa-solid fa-user text-secondary"></i>
              </div>
              <div className="usernameDisplay">
                {userData.usertitle || userData.username}
              </div>
            </div>
            <div className="userRanking">
              <div>
                <i className="fa-solid fa-ranking-star text-warning"></i>
              </div>
              <div>{formattedRanking}</div>
            </div>
            <div
              className="userID"
              onClick={() => {
                openProfile(userData.username);
              }}
            >
              <div>
                <i className="fa-solid fa-arrow-up-right-from-square text-primary"></i>
              </div>
              <div>/{userData.username}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="col-12 col-xl-8">
        <div className="monthInfo">
          {userData.success === true ? (
            <>
              <div className="statsSummaryRow">
                <div className="statsGroup">
                  <div className="statsGroupLabel">Problems Solved</div>
                  <div className="statsBadges">
                    <span className="statChip">
                      All: <strong>{formatStatValue(solvedStats.total)}</strong>
                    </span>
                    <span className="statChip text-success">
                      Easy: <strong>{formatStatValue(solvedStats.easy)}</strong>
                    </span>
                    <span className="statChip text-warning">
                      Med: <strong>{formatStatValue(solvedStats.medium)}</strong>
                    </span>
                    <span className="statChip text-danger">
                      Hard: <strong>{formatStatValue(solvedStats.hard)}</strong>
                    </span>
                  </div>
                </div>

                <div className="statsGroup">
                  <div className="statsGroupLabel">Activity Metrics</div>
                  <div className="statsBadges">
                    <span className="statChip">
                      <i className="fa-solid fa-fire text-warning me-1"></i>
                      Streak: <strong>{formatStatValue(streak, "d")}</strong>
                    </span>
                    <span className="statChip">
                      <i className="fa-solid fa-calendar-check text-info me-1"></i>
                      Active Days:{" "}
                      <strong>{formatStatValue(totalActiveDays)}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="row justify-content-evenly align-items-center align-content-center g-3 w-100 m-0">
                {generateMonths(userData.activedays)}
              </div>
            </>
          ) : (
            <div className="text-danger">
              <div>An error occurred while loading this user.</div>
              <div>
                {userData.message ? (
                  <>
                    <b>Server reply</b>
                    <br /> {userData.message}
                  </>
                ) : (
                  ""
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
