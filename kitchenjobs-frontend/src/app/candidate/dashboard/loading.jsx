"use client";

import { SimpleLoader } from "@/components/ui/kitchen";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

export default function CandidateDashboardLoading() {
  const { t } = useCandidateLanguage();
  return <SimpleLoader label={t("loadingDashboard")} fullHeight />;
}
