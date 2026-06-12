import {
  BriefcaseBusiness,
  Search,
  FileCheck,
  CalendarDays,
  Building2,
  Users,
} from "lucide-react";

export const EMPLOYER_SOLUTIONS_MENU = {
  posting: {
    title: "Job Posting",
    icon: BriefcaseBusiness,
    featured: [
      { label: "Post Hospitality Jobs", href: "/recruiter/register" },
      { label: "Post Chef Jobs", href: "/recruiter/register" },
      { label: "Post Hotel Jobs", href: "/recruiter/register" },
      { label: "Post Restaurant Jobs", href: "/recruiter/register" },
    ],
  },

  candidates: {
    title: "Candidate Search",
    icon: Search,
    featured: [
      { label: "Search Chefs", href: "/recruiter/register" },
      { label: "Search Cooks", href: "/recruiter/register" },
      { label: "Search Hotel Staff", href: "/recruiter/register" },
      { label: "Search Freshers", href: "/recruiter/register" },
    ],
  },

  applications: {
    title: "Applications",
    icon: FileCheck,
    featured: [
      { label: "Review Applications", href: "/recruiter/register" },
      { label: "Shortlist Candidates", href: "/recruiter/register" },
      { label: "Download Resumes", href: "/recruiter/register" },
      { label: "Manage Pipeline", href: "/recruiter/register" },
    ],
  },

  interviews: {
    title: "Interviews",
    icon: CalendarDays,
    featured: [
      { label: "Schedule Interviews", href: "/recruiter/register" },
      { label: "Track Interview Status", href: "/recruiter/register" },
      { label: "Candidate Follow-ups", href: "/recruiter/register" },
      { label: "Hiring Notes", href: "/recruiter/register" },
    ],
  },

  branding: {
    title: "Employer Branding",
    icon: Building2,
    featured: [
      { label: "Company Profile", href: "/recruiter/register" },
      { label: "Brand Visibility", href: "/recruiter/register" },
      { label: "Verified Employer Badge", href: "/recruiter/register" },
      { label: "Hiring Page", href: "/recruiter/register" },
    ],
  },

  bulk: {
    title: "Bulk Hiring",
    icon: Users,
    featured: [
      { label: "Hotel Team Hiring", href: "/recruiter/register" },
      { label: "Restaurant Team Hiring", href: "/recruiter/register" },
      { label: "Cloud Kitchen Hiring", href: "/recruiter/register" },
      { label: "Multi-location Hiring", href: "/recruiter/register" },
    ],
  },
};