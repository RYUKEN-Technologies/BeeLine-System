
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL?.trim(),
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach token only to requests that require authentication.
api.interceptors.request.use((config) => {
  const isLoginRequest = config.url?.includes("/login");

  if (!isLoginRequest) {
    const token = localStorage.getItem("beelineToken");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

export default api;
