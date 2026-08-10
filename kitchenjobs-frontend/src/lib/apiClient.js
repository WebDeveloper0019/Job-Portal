import { getFriendlyErrorMessage } from "@/lib/apiErrors";

const API_PROXY_BASE = "/api/proxy";
const DEFAULT_REQUEST_TIMEOUT_MS = 10000;
const mutatingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const invalidSessionCodes = new Set([
  "SESSION_EXPIRED",
  "SESSION_INVALID",
  "SESSION_REVOKED",
  "SESSION_ACCOUNT_NOT_FOUND",
  "AUTH_REQUIRED",
  "REFRESH_REQUIRED",
  "REFRESH_INVALID",
  "REFRESH_EXPIRED",
  "REFRESH_REUSED",
  "REFRESH_REVOKED",
  "REFRESH_ACCOUNT_UNAVAILABLE",
]);

const refreshableSessionCodes = new Set([
  "SESSION_EXPIRED",
  "AUTH_REQUIRED",
]);

let csrfTokenPromise = null;
let refreshSessionPromise = null;

export const clearClientSession = (detail = {}) => {
  if (typeof window === "undefined") return;
  // Remove legacy client-side auth caches. User profile data now lives only in
  // memory and is rehydrated from the authenticated server session.
  localStorage.removeItem("kitchenjobs_user");
  localStorage.removeItem("kitchenjobs_access_token");
  refreshSessionPromise = null;
  window.dispatchEvent(
    new CustomEvent("kitchenjobs:session-ended", {
      detail,
    })
  );
};
export const apiPath = (path = "") => {
  const cleanPath = String(path).replace(/^\/+/, "");
  return cleanPath ? `${API_PROXY_BASE}/${cleanPath}` : API_PROXY_BASE;
};

const fetchWithTimeout = async (url, options = {}) => {
  const timeoutMs = Number(options.timeoutMs || DEFAULT_REQUEST_TIMEOUT_MS);
  const { timeoutMs: _timeoutMs, ...fetchOptions } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    options.signal.addEventListener("abort", () => controller.abort(), {
      once: true,
    });
  }

  try {
    return await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error(
        "KitchenJobs is taking longer than expected to respond. Please try again."
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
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
    cache: options.cache || "no-store",
    credentials: "include",
  };

  let response = await fetchWithTimeout(apiPath(path), requestOptions);

  if (await shouldRefreshSession(path, response)) {
    const refreshed = await refreshSession();

    if (refreshed) {
      response = await fetchWithTimeout(apiPath(path), requestOptions);
    }
  }

  if (
    mutatingMethods.has(method) &&
    response.status === 403 &&
    (await hasResponseCode(response, "SECURITY_TOKEN_INVALID"))
  ) {
    csrfTokenPromise = null;
    headers.set("X-CSRF-Token", await getCsrfToken());
    const retryResponse = await fetchWithTimeout(apiPath(path), requestOptions);
    await clearInvalidClientSession(retryResponse);
    return retryResponse;
  }

  await clearInvalidClientSession(response);
  return response;
};

const shouldRefreshSession = async (path, response) => {
  if (response.status !== 401 || typeof window === "undefined") return false;
  if (String(path).startsWith("/auth/refresh")) return false;

  const payload = await response.clone().json().catch(() => ({}));
  return refreshableSessionCodes.has(payload.code);
};

const hasResponseCode = async (response, expectedCode) => {
  const payload = await response.clone().json().catch(() => ({}));
  return payload.code === expectedCode;
};

const wait = (durationMs) =>
  new Promise((resolve) => window.setTimeout(resolve, durationMs));

const refreshSession = async () => {
  if (!refreshSessionPromise) {
    refreshSessionPromise = (async () => {
      try {
        const headers = new Headers({
          "Content-Type": "application/json",
          "X-CSRF-Token": await getCsrfToken(),
        });

        const makeRefreshRequest = () =>
          fetchWithTimeout(apiPath("/auth/refresh"), {
            method: "POST",
            headers,
            credentials: "include",
            cache: "no-store",
          });

        let response = await makeRefreshRequest();
        let result = await response.clone().json().catch(() => ({}));

        if (response.status === 409 && result.code === "REFRESH_IN_PROGRESS") {
          // Another tab owns refresh-token rotation. Give it time to publish the
          // new HttpOnly cookies, then retry once instead of ending this session.
          await wait(400);
          response = await makeRefreshRequest();
          result = await response.clone().json().catch(() => ({}));

          if (response.status === 409 && result.code === "REFRESH_IN_PROGRESS") {
            await wait(400);
            return true;
          }
        }

        if (!response.ok || !result.success) {
          await clearInvalidClientSession(response);
          return false;
        }

        if (result.data?.user) {
          window.dispatchEvent(
            new CustomEvent("kitchenjobs:session-refreshed", {
              detail: { user: result.data.user },
            })
          );
        }

        return true;
      } catch {
        clearClientSession({ code: "SESSION_REFRESH_FAILED" });
        return false;
      } finally {
        refreshSessionPromise = null;
      }
    })();
  }

  return refreshSessionPromise;
};

const clearInvalidClientSession = async (response) => {
  if (response.status !== 401 || typeof window === "undefined") return;

  const payload = await response.clone().json().catch(() => ({}));
  if (!invalidSessionCodes.has(payload.code)) return;

  clearClientSession({ code: payload.code, message: payload.message });
};

export const getCsrfToken = async () => {
  if (!csrfTokenPromise) {
    csrfTokenPromise = fetchWithTimeout(apiPath("/auth/csrf"), {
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




