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

export const JOBS_MENU = {
  chefs: {
    icon: ChefHat,
    label: "Chef Jobs",
    featured: [
      {
        icon: ChefHat,
        label: "Executive Chef",
        href: "/jobs/executive-chef",
      },
      {
        icon: ChefHat,
        label: "Sous Chef",
        href: "/jobs/sous-chef",
      },
      {
        icon: ChefHat,
        label: "Head Chef",
        href: "/jobs/head-chef",
      },
      {
        icon: ChefHat,
        label: "Commis Chef",
        href: "/jobs/commis-chef",
      },
    ],
  },

  cooks: {
    icon: UtensilsCrossed,
    label: "Cook Jobs",
    featured: [
      {
        icon: UtensilsCrossed,
        label: "Line Cook",
        href: "/jobs/line-cook",
      },
      {
        icon: UtensilsCrossed,
        label: "Prep Cook",
        href: "/jobs/prep-cook",
      },
      {
        icon: UtensilsCrossed,
        label: "Indian Cook",
        href: "/jobs/indian-cook",
      },
      {
        icon: UtensilsCrossed,
        label: "Chinese Cook",
        href: "/jobs/chinese-cook",
      },
    ],
  },

  bakery: {
    icon: Croissant,
    label: "Bakery Jobs",
    featured: [
      {
        icon: Croissant,
        label: "Baker",
        href: "/jobs/baker",
      },
      {
        icon: Croissant,
        label: "Pastry Chef",
        href: "/jobs/pastry-chef",
      },
      {
        icon: Croissant,
        label: "Cake Decorator",
        href: "/jobs/cake-decorator",
      },
    ],
  },

  hotel: {
    icon: Hotel,
    label: "Hotel Jobs",
    featured: [
      {
        icon: Hotel,
        label: "Hotel Manager",
        href: "/jobs/hotel-manager",
      },
      {
        icon: Hotel,
        label: "F&B Manager",
        href: "/jobs/fb-manager",
      },
      {
        icon: Hotel,
        label: "Steward",
        href: "/jobs/steward",
      },
    ],
  },

  cafe: {
    icon: Coffee,
    label: "Cafe Jobs",
    featured: [
      {
        icon: Coffee,
        label: "Barista",
        href: "/jobs/barista",
      },
      {
        icon: Coffee,
        label: "Cafe Manager",
        href: "/jobs/cafe-manager",
      },
      {
        icon: Coffee,
        label: "Cafe Staff",
        href: "/jobs/cafe-staff",
      },
    ],
  },

  restaurant: {
    icon: Store,
    label: "Restaurant Jobs",
    featured: [
      {
        icon: Store,
        label: "Restaurant Manager",
        href: "/jobs/restaurant-manager",
      },
      {
        icon: Store,
        label: "Floor Supervisor",
        href: "/jobs/floor-supervisor",
      },
    ],
  },

  bartender: {
    icon: Wine,
    label: "Bartender Jobs",
    featured: [
      {
        icon: Wine,
        label: "Bartender",
        href: "/jobs/bartender",
      },
      {
        icon: Wine,
        label: "Mixologist",
        href: "/jobs/mixologist",
      },
    ],
  },

  helper: {
    icon: Users,
    label: "Kitchen Helper Jobs",
    featured: [
      {
        icon: Users,
        label: "Kitchen Helper",
        href: "/jobs/kitchen-helper",
      },
      {
        icon: Users,
        label: "Dishwasher",
        href: "/jobs/dishwasher",
      },
    ],
  },
};