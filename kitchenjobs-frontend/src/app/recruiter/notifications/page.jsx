import NotificationsHistoryPage from "@/components/common/NotificationsHistoryPage";

export default function RecruiterNotificationsPage() {
  return (
    <NotificationsHistoryPage
      title="Recruiter Notifications"
      subtitle="Review candidate activity, interview reminders, verification updates, and hiring alerts."
      backHref="/recruiter/dashboard"
      backLabel="Back to Dashboard"
    />
  );
}
