"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/apiClient";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

const CandidateDashboardContext = createContext(null);

export function CandidateDashboardProvider({ children }) {
  const { language, t } = useCandidateLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestKey, setRequestKey] = useState(0);

  useEffect(() => {
    let active = true;

    apiFetch(`/candidate/dashboard?language=${encodeURIComponent(language)}`)
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) {
          throw new Error(result.message || t("dashboardLoadError"));
        }
        return result.data || {};
      })
      .then((nextData) => {
        if (!active) return;
        setData(nextData);
        setError("");
      })
      .catch((requestError) => {
        if (!active) return;
        setData(null);
        setError(requestError.message || t("dashboardLoadError"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [language, requestKey, t]);

  const retry = useCallback(() => {
    setLoading(true);
    setError("");
    setRequestKey((current) => current + 1);
  }, []);

  const value = useMemo(
    () => ({ data, loading, error, retry }),
    [data, loading, error, retry]
  );

  return (
    <CandidateDashboardContext.Provider value={value}>
      {children}
    </CandidateDashboardContext.Provider>
  );
}

export function useCandidateDashboard() {
  const context = useContext(CandidateDashboardContext);
  if (!context) {
    throw new Error("useCandidateDashboard must be used inside CandidateDashboardProvider.");
  }
  return context;
}
