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
        href: "/recruiter/jobs/new",
      },
      {
        icon: Search,
        label: "Job Talent Pools",
        description: "Choose a job to find matching professionals",
        href: "/recruiter/dashboard",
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
        href: "/recruiter/company",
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
        href: "/recruiter",
      },
      {
        label: "Restaurants",
        href: "/recruiter",
      },
      {
        label: "Cafes",
        href: "/recruiter",
      },
      {
        label: "Cloud Kitchens",
        href: "/recruiter",
      },
      {
        label: "Bakeries",
        href: "/recruiter",
      },
      {
        label: "Catering Companies",
        href: "/recruiter",
      },
    ],
  },
};
