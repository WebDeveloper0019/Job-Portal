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
    jobs: "2,450 Jobs",
    href: "/jobs/chef",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Cook Jobs",
    icon: UtensilsCrossed,
    jobs: "1,850 Jobs",
    href: "/jobs/cook",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Bakery Jobs",
    icon: Croissant,
    jobs: "950 Jobs",
    href: "/jobs/bakery",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Hotel Jobs",
    icon: Hotel,
    jobs: "3,100 Jobs",
    href: "/jobs/hotel",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Cafe Jobs",
    icon: Coffee,
    jobs: "1,250 Jobs",
    href: "/jobs/cafe",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Restaurant Jobs",
    icon: Store,
    jobs: "2,800 Jobs",
    href: "/jobs/restaurant",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Bartender Jobs",
    icon: Wine,
    jobs: "620 Jobs",
    href: "/jobs/bartender",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },

  {
    title: "Kitchen Helper",
    icon: Users,
    jobs: "1,100 Jobs",
    href: "/jobs/kitchen-helper",
    illustration: DEFAULT_CATEGORY_ILLUSTRATION,
  },
];
