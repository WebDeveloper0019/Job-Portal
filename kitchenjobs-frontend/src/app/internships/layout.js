const siteBase = String(
  process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
).replace(/\/$/, "");

export const metadata = {
  title: "Kitchen Training and Internships in India | KitchenJobs",
  description:
    "Find kitchen helper, cook, cuisine, bakery, production, hygiene and food operations training with clear duration and stipend details.",
  openGraph: {
    title: "Kitchen Training and Internships in India",
    description:
      "Explore current kitchen training and internship opportunities on KitchenJobs.",
    url: `${siteBase}/internships`,
    type: "website",
  },
};

export default function InternshipsLayout({ children }) {
  return children;
}
