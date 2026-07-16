import AdminJobsClient from "../_components/AdminJobsClient";

export default function AdminPendingJobsPage() {
  return (
    <AdminJobsClient
      title="Pending Job Reviews"
      eyebrow="Jobs Moderation"
      description="Review submitted jobs and internships, then approve them or request changes."
      defaultModerationStatus="pending"
    />
  );
}
