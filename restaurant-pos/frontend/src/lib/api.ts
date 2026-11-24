import axios from "axios";

// Vite's dev server proxies "/api" to the local gateway. A static production
// build has no proxy, so it talks to the deployed Render API directly.
const DEFAULT_API_BASE = import.meta.env.DEV
  ? "/api"
  : "https://skyview-all-api.onrender.com/api";
const API_BASE = (import.meta.env.VITE_API_BASE || DEFAULT_API_BASE).replace(/\/$/, "");

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    if (err.response?.status === 401) {
      // try refresh
      const rt = localStorage.getItem("refreshToken");
      if (rt) {
        try {
          const res = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken: rt });
          localStorage.setItem("accessToken", res.data.accessToken);
          localStorage.setItem("refreshToken", res.data.refreshToken);
          err.config.headers.Authorization = `Bearer ${res.data.accessToken}`;
          return axios(err.config);
        } catch {}
      }
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default api;