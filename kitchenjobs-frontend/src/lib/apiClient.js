import { getFriendlyErrorMessage } from "@/lib/apiErrors";

import { getCandidateLocaleFromPathname } from "@/lib/candidateLocale";

const API_PROXY_BASE = "/api/proxy";
// The backend proxy has its own 10-second upstream deadline. Keep the browser
// deadline slightly longer so it receives the proxy's structured 504 response
// instead of racing it and reporting a generic client-side abort.
const DEFAULT_REQUEST_TIMEOUT_MS = 12000;
const DEFAULT_UPLOAD_REQUEST_TIMEOUT_MS = 45000;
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
  if (typeof window !== "undefined" && !headers.has("X-KJ-Locale")) {
    headers.set("X-KJ-Locale", getCandidateLocaleFromPathname(window.location.pathname) || "en");
  }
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
    timeoutMs:
      options.timeoutMs ||
      (hasFormData ? DEFAULT_UPLOAD_REQUEST_TIMEOUT_MS : DEFAULT_REQUEST_TIMEOUT_MS),
  };

  let response = await fetchWithTimeout(apiPath(path), requestOptions);

  if (await shouldRefreshSession(path, response)) {
    const refreshed = await refreshSession();

    if (refreshed) {
      response = await fetchWithTimeout(apiPath(path), requestOptions);
    } else if (refreshed === null) {
      throw new Error(
        "We could not renew your session because the connection was interrupted. Please try again."
      );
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

        for (const delay of [300, 600, 900]) {
          if (response.status !== 409 || result.code !== "REFRESH_IN_PROGRESS") break;
          // Another tab owns refresh-token rotation. Wait for the shared cookie
          // jar to receive the rotated token, then try again without logging out.
          await wait(delay);
          response = await makeRefreshRequest();
          result = await response.clone().json().catch(() => ({}));
        }

        if (response.status === 409 && result.code === "REFRESH_IN_PROGRESS") {
          return null;
        }

        if (!response.ok || !result.success) {
          if (
            response.status === 401 &&
            invalidSessionCodes.has(result.code)
          ) {
            await clearInvalidClientSession(response);
            return false;
          }
          return null;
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
        // Network timeouts and temporary backend failures are not proof that the
        // refresh session is invalid. Preserve the signed-in UI and let retry win.
        return null;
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




