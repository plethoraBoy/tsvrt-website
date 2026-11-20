import axios from "axios";

const api = axios.create({ baseURL: "/api" });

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
          const res = await axios.post("/api/auth/refresh", { refreshToken: rt });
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