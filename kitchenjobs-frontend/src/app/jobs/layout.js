const siteBase = String(
  process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
).replace(/\/$/, "");

export const metadata = {
  title: "Restaurant and Hospitality Jobs in India | KitchenJobs",
  description:
    "Search verified chef, cook, waiter, kitchen helper, restaurant and hospitality jobs across India.",
  openGraph: {
    title: "Restaurant and Hospitality Jobs in India",
    description:
      "Find current restaurant, hotel and cloud-kitchen jobs on KitchenJobs.",
    url: `${siteBase}/jobs`,
    type: "website",
  },
};

export default function JobsLayout({ children }) {
  return children;
}
