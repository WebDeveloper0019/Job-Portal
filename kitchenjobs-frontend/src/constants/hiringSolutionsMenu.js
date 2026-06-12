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
        label: "Job Posting",
        description: "Create and publish hospitality jobs",
        href: "/recruiter/register",
      },
      {
        icon: Search,
        label: "Candidate Search",
        description: "Find chefs and hospitality professionals",
        href: "/recruiter/register",
      },
      {
        icon: FileText,
        label: "Application Tracking",
        description: "Manage and review applications",
        href: "/recruiter/register",
      },
      {
        icon: CalendarDays,
        label: "Interview Scheduling",
        description: "Coordinate hiring workflows",
        href: "/recruiter/register",
      },
      {
        icon: Building2,
        label: "Employer Branding",
        description: "Build your company profile",
        href: "/recruiter/register",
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
        label: "Cloud Kitchens",
        href: "/recruiters",
      },
      {
        label: "Cafes & Bakeries",
        href: "/recruiters",
      },
      {
        label: "Catering Companies",
        href: "/recruiters",
      },
    ],
  },
};