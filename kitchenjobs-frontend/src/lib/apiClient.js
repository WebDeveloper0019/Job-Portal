const API_PROXY_BASE = "/api/proxy";
const mutatingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

let csrfTokenPromise = null;

export const apiPath = (path = "") => {
  const cleanPath = String(path).replace(/^\/+/, "");
  return cleanPath ? `${API_PROXY_BASE}/${cleanPath}` : API_PROXY_BASE;
};

export const apiFetch = async (path, options = {}) => {
  const headers = new Headers(options.headers);
  const hasFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  const method = (options.method || "GET").toUpperCase();

  if (options.body && !hasFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (mutatingMethods.has(method) && !headers.has("X-CSRF-Token")) {
    headers.set("X-CSRF-Token", await getCsrfToken());
  }

  const requestOptions = {
    ...options,
    headers,
    cache: "no-store",
    credentials: "include",
  };

  const response = await fetch(apiPath(path), requestOptions);

  if (mutatingMethods.has(method) && response.status === 403) {
    csrfTokenPromise = null;
    headers.set("X-CSRF-Token", await getCsrfToken());
    return fetch(apiPath(path), requestOptions);
  }

  return response;
};

export const getCsrfToken = async () => {
  if (!csrfTokenPromise) {
    csrfTokenPromise = fetch(apiPath("/auth/csrf"), {
      cache: "no-store",
      credentials: "include",
    })
      .then(async (response) => {
        const result = await response.json();

        if (!response.ok || !result.success || !result.data?.csrfToken) {
          throw new Error("Unable to initialize security token.");
        }

        return result.data.csrfToken;
      })
      .catch((error) => {
        csrfTokenPromise = null;
        throw error;
      });
  }

  return csrfTokenPromise;
};

export const authHeader = (token) =>
  token ? { Authorization: `Bearer ${token}` } : {};
