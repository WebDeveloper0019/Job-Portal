import AdminJobsClient from "../_components/AdminJobsClient";

export default function AdminReportedJobsPage() {
  return (
    <AdminJobsClient
      title="Job Moderation Queue"
      eyebrow="Jobs Moderation"
      description="Review paused or manually moderated jobs. A dedicated user-report/abuse model can be added when report submission is introduced."
      defaultStatus="paused"
    />
  );
}
