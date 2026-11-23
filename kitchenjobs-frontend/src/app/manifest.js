export default function manifest() {
  return {
    name: "KitchenJobs.in — Kitchen Jobs & Hiring",
    short_name: "KitchenJobs",
    description: "Find kitchen and hospitality jobs or hire verified candidates across India.",
    start_url: "/en",
    scope: "/",
    display: "standalone",
    background_color: "#fffaf5",
    theme_color: "#f97316",
    orientation: "portrait-primary",
    icons: [
      { src: "/images/logo/logo-icon-192.png?v=3", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/images/logo/logo-icon-512.png?v=3", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
