import React, { useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./styles.css";
import { ToastContainer, toast } from "react-toastify";
import { apiPost, getApiErrorMessage, setCsrfToken } from "../../api/client";

export default function Login() {
  const usernameInput = useRef();
  const passwordInput = useRef();

  const location = useLocation();
  const navigator = useNavigate();

  useEffect(() => {
    document.title = `${import.meta.env.VITE_APP_TITLE}: Login`;
  }, []);

  useEffect(() => {
    if (location.state?.justSignUp) {
      setTimeout(() => {
        toast.success("Account created!... Please Login!", {
          position: "top-right",
          autoClose: 4000,
          closeOnClick: true,
          draggable: true,
          theme: "colored",
        });
      }, 200);

      navigator(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigator]);

  function loginCall(event) {
    event.preventDefault();
    const formEl = event.target;
    formEl.querySelectorAll("input, button").forEach((el) => (el.disabled = true));

    apiPost({
      service: "userLogin",
      username: usernameInput.current.value,
      password: passwordInput.current.value,
    })
      .then((response) => {
        if (response.data.success === false) {
          toast.error(response.data.message, {
            position: "top-right",
            autoClose: 5000,
            closeOnClick: true,
            draggable: true,
            theme: "colored",
          });
          setTimeout(() => {
            formEl.querySelectorAll("input, button").forEach((el) => (el.disabled = false));
          }, 1000);
        } else {
          if (response.data.csrfToken) {
            setCsrfToken(response.data.csrfToken);
          }
          if (localStorage.getItem("sessionID") !== null) {
            localStorage.removeItem("sessionID");
          }
          navigator("/dashboard", { state: { justLoggedIn: true } });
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
        setTimeout(() => {
          formEl.querySelectorAll("input, button").forEach((el) => (el.disabled = false));
        }, 1000);
      });
  }

  return (
    <>
      <div className="container">
        <div className="section">
          <div className="section-card shadow">
            <div className="section-title">
              <i className="fa-solid fa-terminal"></i>Login
            </div>

            <div className="section-body">
              <form action="#" onSubmit={loginCall} className="fs-6">
                <div className="mb-3">
                  <label htmlFor="username">Username</label>
                  <input
                    ref={usernameInput}
                    className="form-control mb-3"
                    type="text"
                    name="username"
                    id="username"
                    placeholder="Enter your username"
                    spellCheck="false"
                    autoComplete="off"
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="password">Password</label>
                  <input
                    ref={passwordInput}
                    className="form-control mb-3"
                    type="password"
                    name="password"
                    id="password"
                    placeholder="Enter your password"
                    spellCheck="false"
                    autoComplete="off"
                    required
                  />
                </div>
                <div className="mb-3 text-end">
                  <button className="btn btn-primary">Login</button>
                </div>
              </form>

              <div className="mt-5 text-center small">
                New here? <Link to="/signup">Create an account</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ToastContainer />
    </>
  );
}
