import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

export const verifyLoginSession = async () => {
  const response = await apiFetch("/auth/me");
  const result = await readApiJson(
    response,
    "We could not complete sign-in securely. Please try again."
  );

  if (!result.data?.user) {
    throw new Error("We could not complete sign-in securely. Please try again.");
  }

  return result.data.user;
};

export const completeLoginNavigation = ({ user, destination }) => {
  localStorage.setItem("kitchenjobs_user", JSON.stringify(user));
  localStorage.removeItem("kitchenjobs_access_token");

  const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (destination === currentPath) {
    return;
  }

  window.location.assign(destination);
};
