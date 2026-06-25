import { getFriendlyErrorMessage } from "@/lib/apiErrors";

const API_PROXY_BASE = "/api/proxy";
const mutatingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const invalidSessionCodes = new Set([
  "SESSION_EXPIRED",
  "SESSION_INVALID",
  "SESSION_REVOKED",
  "SESSION_ACCOUNT_NOT_FOUND",
]);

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
    const retryResponse = await fetch(apiPath(path), requestOptions);
    await clearInvalidClientSession(retryResponse);
    return retryResponse;
  }

  await clearInvalidClientSession(response);
  return response;
};

const clearInvalidClientSession = async (response) => {
  if (response.status !== 401 || typeof window === "undefined") return;

  const payload = await response.clone().json().catch(() => ({}));
  if (!invalidSessionCodes.has(payload.code)) return;

  localStorage.removeItem("kitchenjobs_user");
  localStorage.removeItem("kitchenjobs_access_token");
  window.dispatchEvent(
    new CustomEvent("kitchenjobs:session-ended", {
      detail: { code: payload.code, message: payload.message },
    })
  );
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
          throw new Error(
            getFriendlyErrorMessage(
              result,
              "We could not secure this request. Refresh the page and try again."
            )
          );
        }

        return result.data.csrfToken;
      })
      .catch((error) => {
        csrfTokenPromise = null;
        throw new Error(
          getFriendlyErrorMessage(
            error,
            "We could not secure this request. Refresh the page and try again."
          )
        );
      });
  }

  return csrfTokenPromise;
};

export const authHeader = (token) =>
  token ? { Authorization: `Bearer ${token}` } : {};
