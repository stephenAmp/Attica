import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",

  withCredentials: true,

  xsrfCookieName: "default_attica_csrf",
  xsrfHeaderName: "X-CSRF-Token",

  headers: {
    "Content-Type": "application/json",
  },
});