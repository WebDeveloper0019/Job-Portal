"use client";

import NotificationsHistoryPage from "@/components/common/NotificationsHistoryPage";
import { useLanguage } from "@/i18n/useLanguage";

export default function CandidateNotificationsPage() {
  const { t, localeHref } = useLanguage();

  return (
    <NotificationsHistoryPage
      title={t("myNotifications")}
      subtitle={t("notificationsDescription")}
      backHref={localeHref("/candidate/dashboard")}
      backLabel={t("backToDashboard")}
    />
  );
}
