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
import Image from "next/image";

export const CATEGORIES = [
  {
    title: "Chef Jobs",
    icon: ChefHat,
    jobs: "2,450 Jobs",
    href: "/jobs/chef",
    illustration: "/images/chef-jobs-illustration.png",
  },

  {
    title: "Cook Jobs",
    icon: UtensilsCrossed,
    jobs: "1,850 Jobs",
    href: "/jobs/cook",
    illustration: "/images/chef-jobs-illustration.png",
  },

  {
    title: "Bakery Jobs",
    icon: Croissant,
    jobs: "950 Jobs",
    href: "/jobs/bakery",
    illustration: "/images/chef-jobs-illustration.png",
  },

  {
    title: "Hotel Jobs",
    icon: Hotel,
    jobs: "3,100 Jobs",
    href: "/jobs/hotel",
    illustration: "/images/chef-jobs-illustration.png",
  },

  {
    title: "Cafe Jobs",
    icon: Coffee,
    jobs: "1,250 Jobs",
    href: "/jobs/cafe",
    illustration: "/images/chef-jobs-illustration.png",
  },

  {
    title: "Restaurant Jobs",
    icon: Store,
    jobs: "2,800 Jobs",
    href: "/jobs/restaurant",
    illustration: "/images/chef-jobs-illustration.png",
  },

  {
    title: "Bartender Jobs",
    icon: Wine,
    jobs: "620 Jobs",
    href: "/jobs/bartender",
    illustration: "/images/chef-jobs-illustration.png",
  },

  {
    title: "Kitchen Helper",
    icon: Users,
    jobs: "1,100 Jobs",
    href: "/jobs/kitchen-helper",
    illustration: "/images/chef-jobs-illustration.png",
  },
];