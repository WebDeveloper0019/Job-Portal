export const JOB_TYPE_OPTIONS = [
  { label: "Full Time", value: "full_time" },
  { label: "Part Time", value: "part_time" },
  { label: "Contract", value: "contract" },
  { label: "Internship", value: "internship" },
];

export const EXPERIENCE_OPTIONS = [
  { label: "Fresher", value: "fresher" },
  { label: "0-1 Years", value: "0-1" },
  { label: "1-2 Years", value: "1-2" },
  { label: "2-4 Years", value: "2-4" },
  { label: "3-5 Years", value: "3-5" },
  { label: "5+ Years", value: "5-plus" },
];

export const LOCATION_OPTIONS = [
  "Delhi",
  "Gurgaon",
  "Noida",
  "Mumbai",
  "Bengaluru",
  "Goa",
  "Pune",
  "Hyderabad",
  "Chennai",
  "Kolkata",
].map((value) => ({ label: value, value }));

export const CATEGORY_OPTIONS = [
  { label: "Kitchen Operations", value: "kitchen_operations" },
  { label: "Bakery & Pastry", value: "bakery_pastry" },
  { label: "F&B Service", value: "fb_service" },
  { label: "Housekeeping", value: "housekeeping" },
  { label: "Front Office", value: "front_office" },
  { label: "Restaurant Management", value: "restaurant_management" },
  { label: "Hotel Operations", value: "hotel_operations" },
];

export const JOB_PROFILE_OPTIONS = [
  "Commis Chef",
  "Demi Chef",
  "Chef de Partie",
  "Sous Chef",
  "Executive Chef",
  "Pastry Chef",
  "Bakery Chef",
  "Kitchen Helper",
  "Steward",
  "Bartender",
  "Waiter",
  "Restaurant Manager",
  "Hotel Manager",
  "Housekeeping Staff",
  "Front Office Executive",
].map((value) => ({ label: value, value }));

export const POSTED_DATE_OPTIONS = [
  { label: "Any Time", value: "any" },
  { label: "Last 24 Hours", value: "1d" },
  { label: "Last 3 Days", value: "3d" },
  { label: "Last 7 Days", value: "7d" },
  { label: "Last 30 Days", value: "30d" },
];

export const DEFAULT_JOB_FILTERS = {
  jobType: [],
  experience: [],
  salaryMinLpa: 0,
  salaryMaxLpa: 50,
  locations: [],
  categories: [],
  jobProfiles: [],
  postedDate: "any",
};

export const optionLabels = (options) =>
  Object.fromEntries(options.map((option) => [option.value, option.label]));
