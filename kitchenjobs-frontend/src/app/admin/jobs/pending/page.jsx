import AdminJobsClient from "../_components/AdminJobsClient";

export default function AdminPendingJobsPage() {
  return (
    <AdminJobsClient
      title="Pending / Draft Jobs"
      eyebrow="Jobs Moderation"
      description="Review jobs that are not live yet and activate only valid listings."
      defaultStatus="draft"
    />
  );
}
