import {
  ChefHat,
  Croissant,
  Package,
  ShieldCheck,
  Sparkles,
  Users,
  UtensilsCrossed,
} from "lucide-react";

const DEFAULT_CATEGORY_ILLUSTRATION = "/images/hero-chef.png";

export const CATEGORIES = [
  {
    title: "Chef Jobs",
    icon: ChefHat,
    jobs: "Browse open roles",
    href: "/jobs/chef-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },
  {
    title: "Cook Jobs",
    icon: UtensilsCrossed,
    jobs: "Browse open roles",
    href: "/jobs/cook-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },
  {
    title: "Canteen Cook Jobs",
    icon: UtensilsCrossed,
    jobs: "Browse open roles",
    href: "/jobs/canteen-cook-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },
  {
    title: "Bakery Jobs",
    icon: Croissant,
    jobs: "Browse open roles",
    href: "/jobs/bakery-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },
  {
    title: "Kitchen Supervisor Jobs",
    icon: ShieldCheck,
    jobs: "Browse open roles",
    href: "/jobs/kitchen-supervisor-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },
  {
    title: "Food Packing Jobs",
    icon: Package,
    jobs: "Browse open roles",
    href: "/jobs/food-packing-staff-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },
  {
    title: "Kitchen Helper Jobs",
    icon: Users,
    jobs: "Browse open roles",
    href: "/jobs/kitchen-helper-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },
  {
    title: "Dishwasher Jobs",
    icon: Sparkles,
    jobs: "Browse open roles",
    href: "/jobs/dishwasher-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },
];
