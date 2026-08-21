import {
  ChefHat,
  Croissant,
  Package,
  ShieldCheck,
  Store,
  Users,
  UtensilsCrossed,
} from "lucide-react";

const role = (icon, label, slug) => ({
  icon,
  label,
  href: `/jobs/${slug}`,
});

export const JOBS_MENU = {
  chefs: {
    icon: ChefHat,
    label: "Professional Chefs",
    featured: [
      role(ChefHat, "Executive Chef", "executive-chef"),
      role(ChefHat, "Head Chef", "head-chef"),
      role(ChefHat, "Sous Chef", "sous-chef"),
      role(ChefHat, "Chef de Partie", "chef-de-partie"),
      role(ChefHat, "Commis Chef", "commis-chef"),
      role(ChefHat, "Pastry Chef", "pastry-chef"),
    ],
  },

  cooks: {
    icon: UtensilsCrossed,
    label: "Cooks & Food Makers",
    featured: [
      role(UtensilsCrossed, "Cook", "cook"),
      role(UtensilsCrossed, "Prep Cook", "prep-cook"),
      role(UtensilsCrossed, "Roti Maker", "roti-maker"),
      role(UtensilsCrossed, "Biryani Cook", "biryani-cook"),
      role(Store, "Momos Maker", "momos-maker"),
      role(Store, "Dosa Maker", "dosa-maker"),
    ],
  },

  operations: {
    icon: ShieldCheck,
    label: "Kitchen Operations",
    featured: [
      role(ShieldCheck, "Kitchen Manager", "kitchen-manager"),
      role(ShieldCheck, "Kitchen Supervisor", "kitchen-supervisor"),
      role(ShieldCheck, "Food Safety Executive", "food-safety-executive"),
      role(ShieldCheck, "Store Keeper", "store-keeper"),
      role(ShieldCheck, "Stewarding Supervisor", "stewarding-supervisor"),
      role(ShieldCheck, "Kitchen Captain", "kitchen-captain"),
    ],
  },

  bakery: {
    icon: Croissant,
    label: "Bakery & Sweets",
    featured: [
      role(Croissant, "Baker", "baker"),
      role(Croissant, "Bakery Helper", "bakery-helper"),
      role(Croissant, "Pastry Chef", "pastry-chef"),
      role(Croissant, "Halwai", "halwai"),
      role(Croissant, "Cake Decorator", "cake-decorator"),
      role(Croissant, "Sweet Maker", "sweet-maker"),
    ],
  },

  preparation: {
    icon: Package,
    label: "Prep & Packing",
    featured: [
      role(Package, "Vegetable Cutter", "vegetable-cutter"),
      role(Package, "Food Prep Assistant", "food-prep-assistant"),
      role(Package, "Food Packing Staff", "food-packing-staff"),
      role(Package, "Kitchen Porter", "kitchen-porter"),
      role(Package, "Meal Packing Staff", "meal-packing-staff"),
      role(Package, "Food Assembly Staff", "food-assembly-staff"),
    ],
  },

  production: {
    icon: UtensilsCrossed,
    label: "Production Kitchens",
    featured: [
      role(UtensilsCrossed, "Bulk Cook", "bulk-cook"),
      role(UtensilsCrossed, "Canteen Cook", "canteen-cook"),
      role(UtensilsCrossed, "Cloud Kitchen Cook", "cloud-kitchen-cook"),
      role(UtensilsCrossed, "Catering Cook", "catering-cook"),
      role(UtensilsCrossed, "Production Cook", "production-cook"),
      role(UtensilsCrossed, "Commissary Cook", "commissary-cook"),
    ],
  },

  helpers: {
    icon: Users,
    label: "Helpers & Cleaning",
    featured: [
      role(Users, "Kitchen Helper", "kitchen-helper"),
      role(Users, "Dishwasher", "dishwasher"),
      role(Users, "Kitchen Cleaner", "kitchen-cleaner"),
      role(Users, "Utility Staff", "utility-staff"),
      role(Users, "Kitchen Porter", "kitchen-porter"),
      role(Users, "Food Prep Assistant", "food-prep-assistant"),
    ],
  },
};
