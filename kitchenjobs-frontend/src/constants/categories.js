import {
  ChefHat,
  UtensilsCrossed,
  Croissant,
  Hotel,
  Coffee,
  Store,
  Wine,
  Users,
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
    title: "Bakery Jobs",
    icon: Croissant,
    jobs: "Browse open roles",
    href: "/jobs/bakery-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Hotel Jobs",
    icon: Hotel,
    jobs: "Browse open roles",
    href: "/jobs/hotel-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Cafe Jobs",
    icon: Coffee,
    jobs: "Browse open roles",
    href: "/jobs/cafe-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Restaurant Jobs",
    icon: Store,
    jobs: "Browse open roles",
    href: "/jobs/restaurant-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Bartender Jobs",
    icon: Wine,
    jobs: "Browse open roles",
    href: "/jobs/bartender-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Kitchen Helper",
    icon: Users,
    jobs: "Browse open roles",
    href: "/jobs/kitchen-helper-jobs",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },
];
