"use client";

import { SimpleLoader } from "@/components/ui/kitchen";
import { useLanguage } from "@/i18n/useLanguage";

export default function CandidateDashboardLoading() {
  const { t } = useLanguage();
  return <SimpleLoader label={t("loadingDashboard")} fullHeight />;
}
