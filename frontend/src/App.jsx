import React, { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Navbar from "./pages/Navbar/Navbar";
import { ToastContainer, toast } from "react-toastify";
import { apiPost, clearCsrfToken, getApiErrorMessage, setCsrfToken } from "./api/client";

export default function App() {
  const [userData, setUserData] = useState(null);
  const [userViews, setUserViews] = useState([]);

  const navigator = useNavigate();
  const sidebar = useRef();
  const mainHolder = useRef();

  const sessionRefresh = useCallback(() => {
    // Clean up any legacy localStorage token from Phase 1
    if (localStorage.getItem("sessionID") !== null) {
      localStorage.removeItem("sessionID");
    }

    apiPost({ service: "userData" })
      .then((response) => {
        if (!response.data || response.data.success === false) {
          clearCsrfToken();
          setUserData(null);
          setUserViews([]);
          navigator("/login");
          return;
        }

        if (response.data.csrfToken) {
          setCsrfToken(response.data.csrfToken);
        }

        const rawMessage = response.data.message;
        if (!rawMessage) {
          clearCsrfToken();
          setUserData(null);
          setUserViews([]);
          navigator("/login");
          return;
        }

        const parsedUser =
          typeof rawMessage === "string" ? JSON.parse(rawMessage) : rawMessage;
        const parsedViews =
          typeof parsedUser.views === "string"
            ? JSON.parse(parsedUser.views)
            : parsedUser.views || [];

        setUserViews(Array.isArray(parsedViews) ? parsedViews : []);
        setUserData(parsedUser);
      })
      .catch((error) => {
        if (error?.response?.data?.message === "AUTH_ERROR") {
          clearCsrfToken();
          setUserData(null);
          setUserViews([]);
          navigator("/login");
          return;
        }
        toast.error(getApiErrorMessage(error), {
          position: "top-right",
          autoClose: 5000,
          closeOnClick: true,
          draggable: true,
          theme: "colored",
        });
      });
  }, [navigator]);

  useEffect(() => {
    sessionRefresh();
  }, [sessionRefresh]);

  return (
    <>
      {userData ? (
        <div className="main-holder" ref={mainHolder}>
          <div className="side-bar" ref={sidebar}>
            <div className="side-bar-content">
              <Navbar
                userData={userData}
                userViews={userViews}
                sessionRefresh={sessionRefresh}
              />
            </div>
          </div>
          <div className="main-body">
            <div className="main-body-content">
              <div className="w-100">
                <div className="m-4 text-end text-xl-start">
                  <i
                    className="fa-solid fa-bars-staggered pointer"
                    onClick={() => {
                      mainHolder.current.classList.toggle("main-holder-forced");
                      sidebar.current.classList.toggle("side-bar-forced");
                    }}
                  ></i>
                </div>
                <Outlet context={{ userData, userViews, sessionRefresh }} />
              </div>
            </div>
          </div>
        </div>
      ) : (
        ""
      )}
      <ToastContainer />
    </>
  );
}
