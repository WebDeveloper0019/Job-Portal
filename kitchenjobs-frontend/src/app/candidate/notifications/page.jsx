"use client";

import NotificationsHistoryPage from "@/components/common/NotificationsHistoryPage";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

export default function CandidateNotificationsPage() {
  const { t, localeHref } = useCandidateLanguage();

  return (
    <NotificationsHistoryPage
      title={t("myNotifications")}
      subtitle={t("notificationsDescription")}
      backHref={localeHref("/candidate/dashboard")}
      backLabel={t("backToDashboard")}
    />
  );
}
