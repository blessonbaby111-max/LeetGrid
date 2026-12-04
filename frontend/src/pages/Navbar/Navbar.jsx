import { NavLink } from "react-router-dom";
import { toast } from "react-toastify";
import "./styles.css";
import { apiPost, clearCsrfToken, getApiErrorMessage } from "../../api/client";

export default function Navbar({ userViews, sessionRefresh }) {
  function logout() {
    apiPost({ service: "userLogout" })
      .then((response) => {
        if (response.data.success === false) {
          if (response.data.message === "AUTH_ERROR") {
            clearCsrfToken();
            localStorage.removeItem("sessionID");
            sessionRefresh();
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
          clearCsrfToken();
          localStorage.removeItem("sessionID");
          sessionRefresh();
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

  return (
    <div className="sidebar">
      <div className="nav-title">
        <div className="titleText">
          <i className="fa-solid fa-terminal"></i>Leetcode Monitor
        </div>
      </div>

      <div className="nav-menu">
        <ul className="nav-links">
          <li key="dashboard">
            <NavLink className="nav-link" to="/dashboard">
              <div className="nav-link-icon">
                <i className="fa-solid fa-house"></i>
              </div>
              <div className="w-75 nav-link-text">Dashboard</div>
            </NavLink>
          </li>

          <li key="logout">
            <div className="nav-link pointer" onClick={logout}>
              <div className="nav-link-icon">
                <i className="fa-solid fa-right-from-bracket"></i>
              </div>
              <div className="w-75 nav-link-text">Logout</div>
            </div>
          </li>

          <div className="navbreak"></div>

          {(userViews || []).map((view) => (
            <li key={view.viewID}>
              <NavLink className="nav-link" to={"/w/" + view.viewID}>
                <div className="nav-link-icon">
                  <i className="fa-solid fa-terminal"></i>
                </div>
                <div className="w-75 nav-link-text">{view.viewName}</div>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
