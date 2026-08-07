const siteBase = String(
  process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
).replace(/\/$/, "");

export const metadata = {
  title: "Culinary and Hospitality Internships in India | KitchenJobs",
  description:
    "Find culinary, hotel management, food service and hospitality internships with clear duration and stipend details.",
  openGraph: {
    title: "Culinary and Hospitality Internships in India",
    description:
      "Explore current culinary and hospitality internships on KitchenJobs.",
    url: `${siteBase}/internships`,
    type: "website",
  },
};

export default function InternshipsLayout({ children }) {
  return children;
}
