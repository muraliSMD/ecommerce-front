import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "/api",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  if (token && token !== "null" && token !== "undefined") {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Prevent browser disk caching of API GET responses so fresh DB data is always returned
  if ((config.method || "get").toLowerCase() === "get") {
    config.headers["Cache-Control"] = "no-cache, no-store, must-revalidate";
    config.headers["Pragma"] = "no-cache";
  }

  return config;
});

let revalidateTimer = null;

api.interceptors.response.use(
  (response) => {
    if (typeof window !== "undefined") {
      const method = (response.config?.method || "get").toLowerCase();
      const url = String(response.config?.url || "");
      const isMutation = ["post", "put", "patch", "delete"].includes(method);
      const isAdminRoute = window.location.pathname.startsWith("/admin");
      const isExcluded =
        url.includes("/admin/revalidate") ||
        url.includes("/upload") ||
        url.includes("/users/login");

      if (isMutation && isAdminRoute && !isExcluded) {
        // Clear any browser Cache Storage entries and trigger debounced server + router revalidation
        if ("caches" in window) {
          window.caches
            .keys()
            .then((names) => Promise.all(names.map((n) => window.caches.delete(n))))
            .catch(() => {});
        }

        if (revalidateTimer) clearTimeout(revalidateTimer);
        revalidateTimer = setTimeout(() => {
          api.post("/admin/revalidate").catch(() => {});
          window.dispatchEvent(new CustomEvent("admin-data-mutated"));
        }, 150);
      }
    }

    return response;
  },
  (error) => Promise.reject(error)
);
