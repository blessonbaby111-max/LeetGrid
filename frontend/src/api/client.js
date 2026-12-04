import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;
let inMemoryCsrfToken = "";

export function setCsrfToken(token) {
  inMemoryCsrfToken = typeof token === "string" ? token : "";
}

export function clearCsrfToken() {
  inMemoryCsrfToken = "";
}

export function apiPost(payload) {
  const headers = {
    Accept: "application/json",
    "Content-Type": "application/x-www-form-urlencoded",
  };
  if (inMemoryCsrfToken) {
    headers["X-CSRF-Token"] = inMemoryCsrfToken;
  }

  return axios.post(API_URL, payload, {
    withCredentials: true,
    headers,
  });
}

export function getApiErrorMessage(error) {
  const serverMsg = error?.response?.data?.message;
  if (typeof serverMsg === "string" && serverMsg.trim() !== "") {
    return serverMsg;
  }
  return error?.message || "Unable to reach the server. Please try again.";
}
