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
      { src: "/images/logo/logo-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" },
      { src: "/images/favicon.ico", sizes: "48x48", type: "image/x-icon" },
    ],
  };
}
