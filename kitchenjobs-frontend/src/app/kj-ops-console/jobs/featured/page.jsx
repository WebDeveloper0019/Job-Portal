import AdminJobsClient from "../_components/AdminJobsClient";

export default function AdminFeaturedJobsPage() {
  return (
    <AdminJobsClient
      title="Featured Jobs"
      eyebrow="Jobs Promotion"
      description="Manage jobs currently marked as featured and remove promotion if needed."
      featuredOnly
    />
  );
}
