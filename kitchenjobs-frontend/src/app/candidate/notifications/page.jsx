import NotificationsHistoryPage from "@/components/common/NotificationsHistoryPage";

export default function CandidateNotificationsPage() {
  return (
    <NotificationsHistoryPage
      title="My Notifications"
      subtitle="See interview reminders, application updates, and important account alerts."
      backHref="/candidate/dashboard"
      backLabel="Back to Dashboard"
    />
  );
}
