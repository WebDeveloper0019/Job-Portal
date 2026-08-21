const siteBase = String(
  process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
).replace(/\/$/, "");

export const metadata = {
  title: "Kitchen Jobs in India | KitchenJobs",
  description:
    "Search verified chef, sous chef, commis chef, cook, baker, kitchen supervisor, packing, helper, cleaner and dishwasher jobs across India.",
  openGraph: {
    title: "Kitchen Jobs in India",
    description:
      "Find current kitchen jobs at restaurants, hotels, bakeries, canteens, catering businesses and cloud kitchens.",
    url: `${siteBase}/jobs`,
    type: "website",
  },
};

export default function JobsLayout({ children }) {
  return children;
}
