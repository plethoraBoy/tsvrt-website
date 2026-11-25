import axios from "axios";

// Both Vite dev and the Vercel deployment proxy "/api" to the backend
// (localhost:4000 locally, the Render API in production). Keeping the browser
// on a same-origin path avoids CORS preflight entirely.
const API_BASE = (import.meta.env.VITE_API_BASE || "/api").replace(/\/$/, "");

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