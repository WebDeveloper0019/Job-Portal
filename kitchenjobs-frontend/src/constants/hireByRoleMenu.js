// src/constants/hiringSolutionsMenu.js

import {
  BriefcaseBusiness,
  Search,
  FileText,
  CalendarDays,
  Building2,
  Users,
} from "lucide-react";

export const HIRING_SOLUTIONS_MENU = {
  hiring: {
    label: "Hiring Solutions",

    items: [
      {
        icon: BriefcaseBusiness,
        label: "Post Jobs",
        description: "Create and publish hospitality jobs",
        href: "/recruiter/post-job",
      },
      {
        icon: Search,
        label: "Candidate Search",
        description: "Find chefs and hospitality professionals",
        href: "/recruiter/search-candidates",
      },
      {
        icon: FileText,
        label: "Application Tracking",
        description: "Manage and review applications",
        href: "/recruiter/dashboard",
      },
      {
        icon: CalendarDays,
        label: "Interview Scheduling",
        description: "Coordinate hiring workflows",
        href: "/recruiter/dashboard",
      },
      {
        icon: Building2,
        label: "Employer Branding",
        description: "Build your company profile",
        href: "/recruiters",
      },
      {
        icon: Users,
        label: "Bulk Hiring",
        description: "Hire hospitality teams at scale",
        href: "/contact",
      },
    ],

    featured: [
      {
        label: "Hotels",
        href: "/recruiters",
      },
      {
        label: "Restaurants",
        href: "/recruiters",
      },
      {
        label: "Cafes",
        href: "/recruiters",
      },
      {
        label: "Cloud Kitchens",
        href: "/recruiters",
      },
      {
        label: "Bakeries",
        href: "/recruiters",
      },
      {
        label: "Catering Companies",
        href: "/recruiters",
      },
    ],
  },
};