import { cookies } from "next/headers";

const SERVER_API_TIMEOUT_MS = Number(process.env.SERVER_API_TIMEOUT_MS || 10000);

const getBackendBaseUrl = () => {
  const baseUrl = process.env.BACKEND_API_URL;

  if (!baseUrl) {
    throw new Error("BACKEND_API_URL is missing in .env.local");
  }

  return baseUrl.replace(/\/$/, "");
};

const buildCookieHeader = async () => {
  const cookieStore = await cookies();

  return cookieStore
    .getAll()
    .map((cookie) => `${cookie.name}=${encodeURIComponent(cookie.value)}`)
    .join("; ");
};

export const serverApiFetch = async (path, options = {}) => {
  const baseUrl = getBackendBaseUrl();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const cookieHeader = await buildCookieHeader();

  const response = await fetch(`${baseUrl}${cleanPath}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Cookie: cookieHeader,
    },
    cache: "no-store",
    signal: options.signal || AbortSignal.timeout(SERVER_API_TIMEOUT_MS),
  });

  return response;
};
