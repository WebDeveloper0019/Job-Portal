"use client";

import { translateMessage } from "@/i18n/translateMessage";
import { translateEasyProfileOption } from "@/lib/easyProfileOptionTranslation";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  FileText,
  GraduationCap,
  Languages,
  Loader2,
  MapPin,
  Mic,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  Volume2,
  X,
} from "lucide-react";
import { apiFetch, apiPath, clearClientSession } from "@/lib/apiClient";
import { getUserSafeErrorMessage } from "@/lib/apiErrors";
import { SimpleLoader } from "@/components/ui/kitchen";
import { useLanguage } from "@/i18n/useLanguage";
import { getLocaleConfig } from "@/i18n/localeRegistry";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { logout, updateAuthUser } from "@/redux/slices/authSlice";
import EmailVerificationControl from "@/components/auth/EmailVerificationControl";
import AccessibleEasyProfileSetup from "@/components/candidate/AccessibleEasyProfileSetup";
import { buildJobFilterPath } from "@/lib/jobFilterUrl";
import { MASTER_JOB_ROLES } from "@/data/masterJobRoles";
import {
  describeCandidateVoicePatch,
  parseCandidateVoice,
} from "@/lib/candidateVoiceParser";
import {
  HOSPITALITY_JOB_TITLES,
  sortChefRolesFirst,
} from "@/constants/hospitalityRoles";

const roleSuggestions = sortChefRolesFirst([
  "Kitchen Helper",
  "Kitchen Cleaner",
  "Dishwasher",
  "Utility Staff",
  "Commis Chef",
  "Tandoor Chef",
  "Continental Chef",
  "Bakery Chef",
  "Steward",
  "QSR Crew",
  "Food Packing Staff",
  "Kitchen Supervisor",
  "Kitchen Manager",
  "Sous Chef",
  "Executive Chef",
  "Restaurant Manager",
  "Cloud Kitchen Manager",
  "Food Safety Executive",
  "Operations Manager",
  "Pot Washer",
  "Utensil Washer",
  "Utility Boy",
  "Scullery Staff",
  "Kitchen Staff",
  "Kitchen Assistant",
  "Cook Helper",
  "Prep Cook",
  "Vegetable Cutter",
  "Kitchen Trainee",
  "Commis 1",
  "Commis 2",
  "Commis 3",
  "Demi Chef",
  "Chef de Partie",
  "Senior Chef de Partie",
  "Junior Sous Chef",
  "Executive Sous Chef",
  "Head Chef",
  "Corporate Chef",
  "Indian Curry Chef",
  "South Indian Chef",
  "Chinese Chef",
  "Multi Cuisine Chef",
  "Pantry Chef",
  "Cold Kitchen Chef",
  "Grill Chef",
  "Pizza Chef",
  "Biryani Cook",
  "Breakfast Chef",
  "Banquet Chef",
  "Production Chef",
  "Central Kitchen Chef",
  "Cloud Kitchen Chef",
  "Pastry Chef",
  "Baker",
  "Cake Decorator",
  "Halwai",
  "Butcher",
  "Fast Food Crew",
  "Food Production Associate",
  "Food Dispatch Executive",
  "Counter Staff",
  "Catering Staff",
  "Canteen Cook",
  "Mess Cook",
  "Cook",
  "Line Cook",
  "Kitchen Captain",
  "Central Kitchen Manager",
  "Food Production Manager",
  "Stewarding Supervisor",
  "Chief Steward",
  "Store Keeper",
  "Purchase Executive",
  "Inventory Executive",
  "Cost Controller",
  "Hygiene Officer",
  "Quality Controller",
  "F&B Associate",
  "Waiter",
  "Captain",
  "Restaurant Supervisor",
  "Barista",
  "Bartender",
  "Housekeeping Staff",
  "Front Office Executive",
  "Hotel Manager",
  "F&B Manager",
  "General Manager - Restaurant",
  "Momos Maker",
  "Chinese Fast Food Cook",
  "Chowmein Maker",
  "Chaat Maker",
  "Pani Puri Maker",
  "Dosa Maker",
  "South Indian Cook",
  "Paratha Maker",
  "Roll Maker",
  "Shawarma Maker",
  "Burger Maker",
  "Sandwich Maker",
  "Pizza Maker",
  "Tea Maker",
  "Juice Maker",
  "Street Food Cook",
  "Food Cart Cook",
  "Dhaba Cook",
  "Sweet Maker",
]);

const countryOptions = ["India", "United Arab Emirates", "Qatar", "Saudi Arabia", "Kuwait", "Oman", "Bahrain"];
const cityByCountry = {
  India: ["Delhi", "Gurgaon", "Noida", "Mumbai", "Bengaluru", "Goa", "Pune", "Hyderabad", "Chennai", "Kolkata", "Jaipur", "Ahmedabad", "Lucknow", "Chandigarh"],
  "United Arab Emirates": ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah"],
  Qatar: ["Doha", "Al Wakrah", "Al Rayyan"],
  "Saudi Arabia": ["Riyadh", "Jeddah", "Dammam", "Mecca", "Medina"],
  Kuwait: ["Kuwait City", "Hawally", "Salmiya"],
  Oman: ["Muscat", "Salalah", "Sohar"],
  Bahrain: ["Manama", "Riffa", "Muharraq"],
};

const yearOptions = Array.from({ length: 60 }, (_, index) => String(new Date().getFullYear() - index));
const skillSuggestions = ["Kitchen Cleaning", "Dishwashing", "Pot Washing", "Utensil Washing", "Scullery Operations", "Stewarding", "Garbage Handling", "Floor Cleaning", "Surface Sanitization", "Vegetable Washing", "Vegetable Cutting", "Food Preparation", "Kitchen Hygiene", "Tandoor", "Indian Cuisine", "Continental", "Bakery", "Food Packing", "Order Dispatch", "Inventory", "Store Management", "Guest Service", "Food Safety", "FSSAI"];
const languageSuggestions = ["Hindi", "English", "Bengali", "Marathi", "Telugu", "Tamil", "Gujarati", "Urdu", "Kannada", "Malayalam", "Punjabi", "Odia", "Assamese", "Nepali", "Arabic"];

const simpleRoleOptions = sortChefRolesFirst([
  "Kitchen Helper",
  "Dishwasher",
  "Kitchen Cleaner",
  "Utility Staff",
  "Cook",
  "Commis Chef",
  "Tandoor Chef",
  "Bakery Chef",
  "Steward",
  "Waiter",
  "Packing Staff",
  "Kitchen Supervisor",
  "Sous Chef",
  "Executive Chef",
  "Momos Maker",
  "Chinese Fast Food Cook",
  "Chaat Maker",
  "Dosa Maker",
  "Roll Maker",
  "Tea Maker",
  "Juice Maker",
  "Street Food Cook",
]);

const simpleSkillOptions = [
  "Cleaning",
  "Dishwashing",
  "Vegetable Cutting",
  "Food Preparation",
  "Tandoor",
  "Indian Cooking",
  "Bakery",
  "Packing",
  "Stewarding",
  "Hygiene",
  "Inventory",
  "Guest Service",
  "Momos Making",
  "Chinese Fast Food",
  "Chaat Preparation",
  "Dosa Making",
  "Tea Preparation",
  "Juice Preparation",
  "Street Food Preparation",
];

const getSimpleOptionLabel = (value, language) => {
  return translateEasyProfileOption(value, language);
};

const salaryPeriodOptions = [
  { label: "Monthly", value: "monthly" },
  { label: "Yearly / LPA", value: "yearly" },
];

const currencySymbol = "\u20B9";

const formatSalaryAmount = (amount = 0, period = "monthly") => {
  const value = Number(amount) || 0;
  if (!value) return "Not Added";
  if (period === "yearly") {
    const lpa = value / 100000;
    return `${currencySymbol}${Number.isInteger(lpa) ? lpa : lpa.toFixed(1)} LPA`;
  }
  return `${currencySymbol}${value.toLocaleString("en-IN")}/month`;
};

const formatSalaryRange = (min = 0, max = 0, period = "monthly") => {
  const start = Number(min) || 0;
  const end = Number(max) || 0;
  if (!start && !end) return "Not Added";
  if (!start || !end || start === end) return formatSalaryAmount(start || end, period);
  if (period === "yearly") {
    const startLpa = start / 100000;
    const endLpa = end / 100000;
    const formatLpa = (value) => (Number.isInteger(value) ? value : value.toFixed(1));
    return `${currencySymbol}${formatLpa(startLpa)} - ${currencySymbol}${formatLpa(endLpa)} LPA`;
  }
  return `${currencySymbol}${start.toLocaleString("en-IN")} - ${currencySymbol}${end.toLocaleString("en-IN")}/month`;
};

const profileQuickLinks = [
  { label: "Preferences", id: "preferences" },
  { label: "Education", id: "education" },
  { label: "Skills", id: "skills" },
  { label: "Work Experience", id: "work-experience" },
  { label: "Languages", id: "languages" },
  { label: "Summary", id: "summary" },
  { label: "Resume", id: "resume" },
];

const defaultProfile = {
  name: "",
  email: "",
  phone: "",
  country: "India",
  city: "",
  gender: "",
  dateOfBirth: "",
  avatar: "",
  avatarReview: { status: "none", hasPendingAvatar: false, rejectionReason: "" },
  preferredRole: "",
  preferredLocation: "",
  expectedSalaryMin: "",
  expectedSalaryMax: "",
  salaryPeriod: "monthly",
  jobType: "",
  jobTypes: [],
  availabilityStatus: "actively_looking",
  noticePeriod: "",
  availableFrom: "",
  preferredShift: "",
  currentSalary: "",
  currentSalaryPeriod: "monthly",
  openToRelocate: false,
  openToLiveIn: false,
  languageEntries: [],
  hospitalityDepartments: [],
  cuisineSpecializations: [],
  certificatesText: "",
  currentRole: "",
  currentCompany: "",
  experienceCity: "",
  experienceStartDate: "",
  experienceEndDate: "",
  experienceDescription: "",
  reportingTo: "",
  experience: "Fresher",
  bio: "",
  educationEntries: [],
  skills: [],
  profileCompletion: 0,
  resume: null,
};

const splitList = (value = "") =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const joinList = (items = []) => (Array.isArray(items) ? items.join(", ") : "");
const formatDateInput = (value) => (value ? String(value).slice(0, 10) : "");

const normalizeJobType = (jobType = "") => {
  const normalized = String(jobType).toLowerCase().replace(/[\s-]+/g, "_");
  return ["full_time", "part_time", "internship", "contract", "freelance", "temporary"].includes(normalized)
    ? normalized
    : "full_time";
};

const parseExperienceMonths = (experience = "") => {
  const raw = String(experience || "").toLowerCase();
  if (!raw || raw.includes("fresh")) return 0;
  const value = raw.match(/\d+(?:\.\d+)?/)?.[0];
  return value ? Math.round(Number(value) * 12) : 0;
};

const formatExperienceMonths = (months = 0) => {
  const totalMonths = Number(months) || 0;
  if (totalMonths <= 0) return "Fresher";
  const years = Number((totalMonths / 12).toFixed(1));
  return `${years} ${years === 1 ? "Year" : "Years"}`;
};

const experienceYearsValue = (experience = "") => {
  const months = parseExperienceMonths(experience);
  return months ? String(Number((months / 12).toFixed(1))) : "";
};

const noticePeriodDaysValue = (noticePeriod = "") => {
  const value = String(noticePeriod || "").match(/\d+/)?.[0];
  return value || "";
};

const normalizeAvatarUrl = (value = "") => {
  const avatar = String(value || "").trim();
  if (!avatar || /googleusercontent\.com/i.test(avatar)) return "";
  if (avatar.startsWith("blob:") || avatar.startsWith("data:") || avatar.startsWith("http")) return avatar;
  if (avatar.startsWith("/api/v1/")) return apiPath(avatar.replace(/^\/api\/v1\/?/, ""));
  if (avatar.startsWith("/candidate/avatar")) return apiPath(avatar);
  return avatar;
};

const createEducationEntry = () => ({
  id: `education-${Date.now()}-${Math.random().toString(16).slice(2)}`,
  level: "certification",
  course: "",
  board: "",
  university: "",
  institute: "",
  city: "",
  startYear: "",
  endYear: "",
});

const createLanguageEntry = () => ({
  id: `language-${Date.now()}-${Math.random().toString(16).slice(2)}`,
  name: "",
  level: "conversational",
});

const formatSalaryPreference = (preferences = {}) =>
  formatSalaryRange(preferences.expectedSalaryMin, preferences.expectedSalaryMax, preferences.salaryPeriod || "monthly");

const normalizeSalaryValue = (value = "") => {
  const amount = Number(value) || 0;
  if (!amount) return undefined;
  return amount;
};

const normalizeEducationEntries = (entries = []) =>
  entries
    .filter((entry) => entry.course || entry.institute || entry.board || entry.university)
    .map((entry) => ({
      level: entry.level || "other",
      course: entry.course || "",
      board: entry.board || "",
      university: entry.university || "",
      institute: entry.institute || "",
      city: entry.city || "",
      startYear: entry.startYear ? Number(entry.startYear) : undefined,
      endYear: entry.endYear ? Number(entry.endYear) : undefined,
    }));

const mapCandidateToForm = (candidate, authUser) => {
  const account = candidate?.user || authUser || {};
  const preferences = candidate?.jobPreferences || {};
  const educationEntries =
    Array.isArray(candidate?.education) && candidate.education.length
      ? candidate.education.map((item, index) => ({
          id: item._id || `education-${index}`,
          level: item.level || "other",
          course: item.course || "",
          board: item.board || "",
          university: item.university || "",
          institute: item.institute || "",
          city: item.city || "",
          startYear: item.startYear ? String(item.startYear) : "",
          endYear: item.endYear ? String(item.endYear) : "",
        }))
      : [];
  const languageEntries = Array.isArray(candidate?.languageProficiencies) && candidate.languageProficiencies.length
    ? candidate.languageProficiencies.map((item, index) => ({
        id: item._id || `language-${index}`,
        name: item.name || "",
        level: item.level || "conversational",
      }))
    : (candidate?.languages || []).map((name, index) => ({
        id: `language-${index}`,
        name,
        level: String(name).toLowerCase() === "english"
          ? ({ basic: "basic", good: "professional", fluent: "fluent" }[candidate?.englishLevel] || "conversational")
          : "conversational",
      }));
  const firstExperience = Array.isArray(candidate?.experience) ? candidate.experience[0] || {} : {};
  return {
    ...defaultProfile,
    name: account.name || authUser?.name || "",
    email: account.email || authUser?.email || "",
    phone: account.phone || authUser?.phone || "",
    country: candidate?.country || authUser?.country || "India",
    city: candidate?.currentCity || authUser?.city || authUser?.location || "",
    gender: candidate?.gender || "",
    dateOfBirth: formatDateInput(candidate?.dateOfBirth),
    avatar: normalizeAvatarUrl(account.avatar || authUser?.avatar || ""),
    avatarReview: candidate?.avatarReview || { status: "none", hasPendingAvatar: false, rejectionReason: "" },
    preferredRole: preferences.preferredRoles?.[0] || "",
    preferredLocation: preferences.preferredLocations?.[0] || "",
    expectedSalaryMin: preferences.expectedSalaryMin ? String(preferences.expectedSalaryMin) : "",
    expectedSalaryMax: preferences.expectedSalaryMax ? String(preferences.expectedSalaryMax) : "",
    salaryPeriod: preferences.salaryPeriod || "monthly",
    jobType: preferences.jobTypes?.[0] || defaultProfile.jobType,
    jobTypes: preferences.jobTypes?.length ? preferences.jobTypes : defaultProfile.jobTypes,
    availabilityStatus: preferences.availabilityStatus || defaultProfile.availabilityStatus,
    noticePeriod: preferences.noticePeriod || "",
    availableFrom: formatDateInput(preferences.availableFrom),
    preferredShift: preferences.shiftTypes?.[0] || "",
    currentSalary: preferences.currentSalary ? String(preferences.currentSalary) : "",
    currentSalaryPeriod: preferences.currentSalaryPeriod || "monthly",
    openToRelocate: Boolean(preferences.willingToRelocate),
    openToLiveIn: Boolean(preferences.openToLiveIn),
    languageEntries,
    hospitalityDepartments: Array.isArray(candidate?.hospitalityDepartments) ? candidate.hospitalityDepartments : [],
    cuisineSpecializations: Array.isArray(candidate?.cuisineSpecializations) ? candidate.cuisineSpecializations : [],
    certificatesText: joinList(candidate?.certificates),
    currentRole: candidate?.headline || firstExperience.title || "",
    currentCompany: firstExperience.company || "",
    experienceCity: firstExperience.city || "",
    experienceStartDate: formatDateInput(firstExperience.startDate),
    experienceEndDate: formatDateInput(firstExperience.endDate),
    experienceDescription: firstExperience.description || "",
    reportingTo: firstExperience.reportingTo || "",
    experience: formatExperienceMonths(candidate?.totalExperienceMonths),
    bio: candidate?.bio || "",
    educationEntries,
    skills: Array.isArray(candidate?.skills) ? candidate.skills : [],
    profileCompletion: Number(candidate?.profileCompletion) || 0,
    resume: candidate?.resume || null,
  };
};

const buildChecklist = (data) => [
  { label: "Add name", points: 5, target: "basic", done: Boolean(data.name) },
  { label: "Add current city", points: 8, target: "basic", done: Boolean(data.city) },
  { label: "Add job title", points: 8, target: "experience", done: Boolean(data.currentRole) },
  { label: "Add preferred role", points: 8, target: "preferences", done: Boolean(data.preferredRole) },
  { label: "Add preferred location", points: 8, target: "preferences", done: Boolean(data.preferredLocation) },
  { label: "Choose what you are looking for", points: 5, target: "preferences", done: Boolean(data.jobTypes?.length) },
  { label: "Add expected salary", points: 6, target: "preferences", done: Boolean(data.expectedSalaryMin || data.expectedSalaryMax) },
  { label: "Add notice period or availability date", points: 6, target: "preferences", done: Boolean(data.noticePeriod || data.availableFrom) },
  { label: "Add preferred shift", points: 4, target: "preferences", done: Boolean(data.preferredShift) },
  { label: "Add relocation/live-in preference", points: 4, target: "preferences", done: Boolean(data.openToRelocate || data.openToLiveIn) },
  { label: "Add key skills", points: 10, target: "skills", done: Boolean(data.skills?.length) },
  { label: "Add work experience", points: 8, target: "experience", done: Boolean(data.currentCompany || data.experienceDescription || data.experienceStartDate || parseExperienceMonths(data.experience)) },
  { label: "Add education", points: 6, target: "education", done: Boolean(data.educationEntries?.some((entry) => entry.course || entry.institute)) },
  { label: "Add language and fluency", points: 4, target: "languages", done: Boolean(data.languageEntries?.some((entry) => entry.name)) },
  { label: "Add certificates", points: 3, target: "languages", done: Boolean(data.certificatesText) },
  { label: "Upload resume", points: 15, target: "resume", done: Boolean(data.resume?.originalName || data.resume?.url || data.resume?.signedUrl) },
];

const getChecklistTotalWeight = (items) => items.reduce((total, item) => total + item.points, 0);

const normalizeChecklistScores = (items) => {
  const totalWeight = getChecklistTotalWeight(items) || 1;

  return items.map((item) => ({
    ...item,
    displayPoints: (item.points / totalWeight) * 100,
  }));
};

const calculateChecklistCompletion = (items) => {
  const totalWeight = getChecklistTotalWeight(items) || 1;
  const earnedWeight = items.reduce((total, item) => total + (item.done ? item.points : 0), 0);

  return Math.min(100, Math.round((earnedWeight / totalWeight) * 100));
};

const formatChecklistPercent = (value = 0) => {
  const percent = Number(value) || 0;
  if (!percent) return "0";
  return Number.isInteger(percent) ? String(percent) : percent.toFixed(1).replace(/\.0$/, "");
};

const hasData = (section, data) => {
  switch (section) {
    case "preferences":
      return Boolean(data.preferredRole || data.preferredLocation || data.expectedSalaryMin || data.expectedSalaryMax || data.jobType);
    case "skills":
      return Boolean(data.skills?.length);
    case "experience":
      return Boolean(data.currentRole || data.currentCompany || parseExperienceMonths(data.experience));
    case "education":
      return Boolean(data.educationEntries?.some((entry) => entry.course || entry.institute));
    case "summary":
      return Boolean(data.bio);
    case "languages":
      return Boolean(data.languageEntries?.some((entry) => entry.name) || data.certificatesText);
    case "resume":
      return Boolean(data.resume?.originalName);
    default:
      return false;
  }
};

export default function CandidateProfilePage() {
  const { t, language, setLanguage } = useLanguage();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { hasHydrated, user } = useAppSelector((state) => state.auth);
  const [activeModal, setActiveModal] = useState("");
  const [activeSection, setActiveSection] = useState(profileQuickLinks[0].id);
  const [avatarError, setAvatarError] = useState("");
  const [avatarMessage, setAvatarMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [isSimpleModeOpen, setIsSimpleModeOpen] = useState(false);
  const [simpleStep, setSimpleStep] = useState(0);
  const [simpleModeMessage, setSimpleModeMessage] = useState("");
  const [formData, setFormData] = useState(defaultProfile);
  const [masterData, setMasterData] = useState({
    countries: countryOptions,
    cities: cityByCountry.India,
    skills: skillSuggestions,
    institutes: [],
    companies: [],
  });
  const SimpleModeComponent =
    process.env.NEXT_PUBLIC_LEGACY_SIMPLE_MODE === "true"
      ? EasyProfileSetup
      : AccessibleEasyProfileSetup;
  const avatarInputRef = useRef(null);
  const resumeInputRef = useRef(null);
  const cachedProfileAppliedRef = useRef(false);
  const suggestionTimersRef = useRef({});
  const suggestionRequestsRef = useRef({});

  const normalizeSuggestionNames = (items = []) =>
    [...new Map(items
      .map((item) => (typeof item === "string" ? item : item?.name))
      .map((name) => String(name || "").normalize("NFKC").replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .map((name) => [name.toLocaleLowerCase(), name])).values()];

  const cityOptions = normalizeSuggestionNames(masterData.cities).length
    ? normalizeSuggestionNames(masterData.cities)
    : cityByCountry[formData.country] || cityByCountry.India;
  const countrySelectOptions = normalizeSuggestionNames(masterData.countries).length
    ? normalizeSuggestionNames(masterData.countries)
    : countryOptions;
  const roleOptions = MASTER_JOB_ROLES;
  const allRoleOptions = MASTER_JOB_ROLES;
  const skillOptions = normalizeSuggestionNames(masterData.skills).length ? normalizeSuggestionNames(masterData.skills) : skillSuggestions;
  const instituteOptions = normalizeSuggestionNames(masterData.institutes);
  const companyOptions = normalizeSuggestionNames(masterData.companies);
  const candidateAvatar = hasHydrated ? normalizeAvatarUrl(formData.avatar || user?.avatar) : null;
  const avatarReview = formData.avatarReview || {};
  const isAvatarPending = avatarReview.status === "pending" || avatarReview.hasPendingAvatar;
  const isAvatarRejected = avatarReview.status === "rejected";
  const displayName = formData.name || user?.name || "Candidate";
  const displayRole = formData.currentRole || formData.preferredRole || "Job seeker";
  const displayLocation = formData.city || formData.preferredLocation || "Location not added";
  const checklist = useMemo(() => normalizeChecklistScores(buildChecklist(formData)), [formData]);
  const completion = Math.min(100, Math.max(0, Number(formData.profileCompletion) || 0));
  const missingItems = useMemo(() => checklist.filter((item) => !item.done), [checklist]);
  const visibleChecklist = useMemo(() => {
    const completed = checklist.filter((item) => item.done);
    return [...missingItems.slice(0, 3), ...completed.slice(0, Math.max(0, 3 - missingItems.length))];
  }, [checklist, missingItems]);
  const firstMissingItem = missingItems[0];
  const missingCount = missingItems.length;
  const openMissingDetails = () => {
    if (!firstMissingItem) return;
    if (firstMissingItem.target === "resume") {
      resumeInputRef.current?.click();
      return;
    }
    setActiveModal(firstMissingItem.target || "basic");
  };
  const openChecklistItem = (item) => {
    if (item.done) return;
    if (item.target === "resume") {
      resumeInputRef.current?.click();
      return;
    }
    setActiveModal(item.target || "basic");
  };
  const initials = useMemo(
    () => displayName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
    [displayName]
  );
  const mobileProfileSections = [
    { key: "personal", label: t("personalDetails"), icon: UserRound, complete: Boolean(formData.name && formData.city && formData.phone), action: () => setActiveModal("basic") },
    { key: "preferences", label: t("careerPreferences"), icon: BriefcaseBusiness, complete: hasData("preferences", formData), action: () => setActiveModal("preferences") },
    { key: "experience", label: t("workExperience"), icon: BriefcaseBusiness, complete: hasData("experience", formData), action: () => setActiveModal("experience") },
    { key: "education", label: t("education"), icon: GraduationCap, complete: hasData("education", formData), action: () => setActiveModal("education") },
    { key: "skills", label: t("keySkills"), icon: Sparkles, complete: hasData("skills", formData), action: () => setActiveModal("skills") },
    { key: "languages", label: t("languagesCertifications"), icon: Languages, complete: hasData("languages", formData), action: () => setActiveModal("languages") },
    { key: "summary", label: t("profileSummary"), icon: FileText, complete: hasData("summary", formData), action: () => setActiveModal("summary") },
    { key: "resume", label: t("resume"), icon: Upload, complete: hasData("resume", formData) },
  ];

  useEffect(() => {
    const sectionIds = profileQuickLinks.map((section) => section.id);

    const updateActiveSection = () => {
      const readingLine = Math.min(window.innerHeight * 0.38, 320);
      const sections = sectionIds
        .map((id) => {
          const section = document.getElementById(id);
          if (!section) return null;
          return { id, rect: section.getBoundingClientRect() };
        })
        .filter(Boolean);

      const sectionAtReadingLine = sections.find(({ rect }) => rect.top <= readingLine && rect.bottom >= readingLine);
      const nearestSection = sections.reduce((nearest, section) => {
        if (!nearest) return section;
        return Math.abs(section.rect.top - readingLine) < Math.abs(nearest.rect.top - readingLine) ? section : nearest;
      }, null);
      const nextActiveSection = sectionAtReadingLine?.id || nearestSection?.id || sectionIds[0];

      setActiveSection((current) => (current === nextActiveSection ? current : nextActiveSection));
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);

    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, []);

  const searchMasterData = useCallback(async (type, q = "", extra = {}) => {
    try {
      const query = new URLSearchParams({ type, limit: "12" });
      if (q) query.set("q", q);
      if (extra.country) query.set("country", extra.country);
      if (extra.city) query.set("city", extra.city);
      const response = await apiFetch(`/master-data/search?${query.toString()}`);
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) return [];
      return result.data?.suggestions || [];
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadMasterData = async () => {
      try {
        const response = await apiFetch("/master-data/countries");
        const result = await response.json().catch(() => ({}));
        if (active && response.ok && result.success) {
          setMasterData((current) => ({ ...current, countries: result.data?.countries || current.countries }));
        }
      } catch {
        // Keep local fallback data.
      }

      const [cities, skills] = await Promise.all([
        searchMasterData("city", "", { country: formData.country || "India" }),
        searchMasterData("skill", ""),
      ]);
      if (!active) return;
      setMasterData((current) => ({
        ...current,
        cities: cities.length ? cities : current.cities,
        skills: skills.length ? skills : current.skills,
      }));
    };
    loadMasterData();
    return () => {
      active = false;
    };
  }, [formData.country, searchMasterData]);

  const updateSuggestions = useCallback(
    (type, q, extra = {}) => {
      if (type === "job_role") return;
      window.clearTimeout(suggestionTimersRef.current[type]);
      const requestId = (suggestionRequestsRef.current[type] || 0) + 1;
      suggestionRequestsRef.current[type] = requestId;

      suggestionTimersRef.current[type] = window.setTimeout(async () => {
        const suggestions = await searchMasterData(type, q, extra);
        if (
          suggestionRequestsRef.current[type] !== requestId ||
          !suggestions.length
        ) {
          return;
        }
        const keyMap = {
          city: "cities",
          institute: "institutes",
          company: "companies",
          skill: "skills",
        };
        const key = keyMap[type];
        if (key) {
          setMasterData((current) => ({ ...current, [key]: suggestions }));
        }
      }, 300);
    },
    [searchMasterData]
  );

  useEffect(
    () => () => {
      Object.values(suggestionTimersRef.current).forEach((timer) =>
        window.clearTimeout(timer)
      );
    },
    []
  );

  useEffect(() => {
    if (!hasHydrated) return;
    let active = true;
    const hasCachedUser = Boolean(user?.id || user?._id || user?.email || user?.name);
    if (hasCachedUser && !cachedProfileAppliedRef.current) {
      cachedProfileAppliedRef.current = true;
      setFormData(mapCandidateToForm(null, user));
    }
    const loadCandidateProfile = async () => {
      setIsLoadingProfile(true);
      setProfileError("");
      try {
        const [profileResponse, resumeResponse] = await Promise.all([
          apiFetch("/candidate/me"),
          apiFetch("/candidate/resume"),
        ]);
        const profileResult = await profileResponse.json().catch(() => ({}));
        const resumeResult = await resumeResponse.json().catch(() => ({}));
        if (!profileResponse.ok || !profileResult.success) throw new Error(profileResult.message || t("candidateProfileLoadError"));
        const resume = resumeResponse.ok ? resumeResult.data?.resume || null : null;
        const nextData = mapCandidateToForm({ ...(profileResult.data?.candidate || {}), resume }, user);
        if (!active) return;
        setFormData(nextData);
        const nextUser = {
          ...(user || {}),
          name: nextData.name,
          email: nextData.email,
          phone: nextData.phone,
          avatar: nextData.avatar,
          country: nextData.country,
          city: nextData.city,
          location: nextData.city,
          headline: nextData.currentRole,
          skills: nextData.skills,
          profileCompletion: nextData.profileCompletion,
        };
        dispatch(updateAuthUser(nextUser));
      } catch (error) {
        if (active) setProfileError(hasCachedUser ? "Could not refresh profile. Showing the last in-memory profile state." : getUserSafeErrorMessage(error));
      } finally {
        if (active) setIsLoadingProfile(false);
      }
    };
    loadCandidateProfile();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasHydrated]);

  const updateField = (field, value) => setFormData((current) => ({ ...current, [field]: value }));

  const updateSimpleProfile = (patch) => {
    setSimpleModeMessage("");
    setFormData((current) => ({ ...current, ...patch }));
  };

  const toggleSimpleSkill = (skill) => {
    setSimpleModeMessage("");
    setFormData((current) => {
      const exists = current.skills.some((item) => item.toLowerCase() === skill.toLowerCase());
      return {
        ...current,
        skills: exists ? current.skills.filter((item) => item.toLowerCase() !== skill.toLowerCase()) : [...current.skills, skill],
      };
    });
  };

  const saveSimpleProfile = async () => {
    try {
      const saved = await persistProfile();
      setSimpleModeMessage(t("profileSavedRecruiterVisible"));
      return Boolean(saved);
    } catch (error) {
      setProfileError(getUserSafeErrorMessage(error));
      return false;
    }
  };

  const openGeneratedProfileResume = async () => {
    const saved = await saveSimpleProfile();
    if (saved) router.push("/candidate/resume");
  };

  const markNoResume = async () => {
    try {
      const saved = await persistProfile();
      if (!saved) return;
      setSimpleModeMessage(
        "Profile saved without a resume. You can upload one later from this page."
      );
    } catch (error) {
      setProfileError(getUserSafeErrorMessage(error));
    }
  };

  const persistProfile = async (nextData = formData) => {
    setProfileError("");
    setProfileMessage("");
    const expectedSalaryMin = normalizeSalaryValue(nextData.expectedSalaryMin);
    const expectedSalaryMax = normalizeSalaryValue(nextData.expectedSalaryMax);
    if (expectedSalaryMin !== undefined && expectedSalaryMax !== undefined && expectedSalaryMax < expectedSalaryMin) {
      throw new Error(t("salaryRangeValidation"));
    }
    const today = new Date().toISOString().slice(0, 10);
    if (nextData.dateOfBirth && nextData.dateOfBirth > today) {
      throw new Error(t("birthdayFutureValidation"));
    }
    if (
      nextData.experienceStartDate &&
      nextData.experienceEndDate &&
      nextData.experienceEndDate < nextData.experienceStartDate
    ) {
      throw new Error(t("workDateValidation"));
    }
    const invalidEducation = nextData.educationEntries?.some(
      (entry) =>
        entry.startYear &&
        entry.endYear &&
        Number(entry.endYear) < Number(entry.startYear)
    );
    if (invalidEducation) {
      throw new Error(t("educationDateValidation"));
    }
    const currentSalary = normalizeSalaryValue(nextData.currentSalary);
    setIsSavingProfile(true);
    try {
      const response = await apiFetch("/candidate/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: nextData.name,
          headline: nextData.currentRole,
          currentCity: nextData.city,
          country: nextData.country,
          gender: nextData.gender || undefined,
          dateOfBirth: nextData.dateOfBirth || null,
          bio: nextData.bio,
          totalExperienceMonths: parseExperienceMonths(nextData.experience),
          skills: nextData.skills,
          hospitalityDepartments: nextData.hospitalityDepartments,
          cuisineSpecializations: nextData.cuisineSpecializations,
          languages: nextData.languageEntries.map((entry) => entry.name.trim()).filter(Boolean),
          languageProficiencies: nextData.languageEntries
            .map((entry) => ({ name: entry.name.trim(), level: entry.level }))
            .filter((entry) => entry.name),
          certificates: splitList(nextData.certificatesText),
          englishLevel: (() => {
            const english = nextData.languageEntries.find((entry) => entry.name.trim().toLowerCase() === "english");
            return english
              ? ({ basic: "basic", conversational: "good", professional: "good", fluent: "fluent", native: "fluent" }[english.level] || "good")
              : "";
          })(),
          education: normalizeEducationEntries(nextData.educationEntries),
          experience:
            nextData.currentCompany ||
            nextData.experienceDescription ||
            nextData.experienceStartDate ||
            nextData.experienceEndDate ||
            parseExperienceMonths(nextData.experience) > 0
              ? [
                  {
                    title: nextData.currentRole,
                    company: nextData.currentCompany,
                    reportingTo: nextData.reportingTo,
                    city: nextData.experienceCity,
                    startDate: nextData.experienceStartDate || undefined,
                    endDate: nextData.experienceEndDate || undefined,
                    currentlyWorking: !nextData.experienceEndDate,
                    description: nextData.experienceDescription,
                  },
                ]
              : [],
          jobPreferences: {
            preferredRoles: nextData.preferredRole ? [nextData.preferredRole] : [],
            preferredLocations: nextData.preferredLocation ? [nextData.preferredLocation] : [],
            jobTypes: (nextData.jobTypes || []).map(normalizeJobType),
            shiftTypes: nextData.preferredShift ? [nextData.preferredShift] : [],
            currentSalary,
            currentSalaryPeriod: nextData.currentSalaryPeriod || "monthly",
            noticePeriod: nextData.noticePeriod || undefined,
            availableFrom: nextData.availableFrom || undefined,
            availabilityStatus: nextData.availabilityStatus || "actively_looking",
            willingToRelocate: Boolean(nextData.openToRelocate),
            openToLiveIn: Boolean(nextData.openToLiveIn),
            expectedSalaryMin,
            expectedSalaryMax,
            salaryPeriod: nextData.salaryPeriod || "monthly",
          },
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) throw new Error(result.message || t("profileSaveError"));
      const savedData = result.data?.candidate ? mapCandidateToForm(result.data.candidate, user) : nextData;
      setFormData((current) => ({ ...savedData, resume: current.resume || savedData.resume }));
      const nextUser = {
        ...(user || {}),
        name: savedData.name,
        email: savedData.email,
        phone: savedData.phone,
        avatar: savedData.avatar,
        country: savedData.country,
        city: savedData.city,
        location: savedData.city,
        headline: savedData.currentRole,
        skills: savedData.skills,
        profileCompletion: savedData.profileCompletion,
      };
      dispatch(updateAuthUser(nextUser));
      setProfileMessage("Profile updated successfully.");
      return savedData;
    } finally {
      setIsSavingProfile(false);
    }
  };

  const saveModal = async () => {
    try {
      await persistProfile();
      setActiveModal("");
    } catch (error) {
      setProfileError(getUserSafeErrorMessage(error));
    }
  };

  const addSkill = () => {
    const skill = skillInput.trim();
    if (!skill) return;
    if (formData.skills.some((item) => item.toLowerCase() === skill.toLowerCase())) {
      setSkillInput("");
      return;
    }
    setFormData((current) => ({ ...current, skills: [...current.skills, skill] }));
    setSkillInput("");
  };

  const removeSkill = (skill) =>
    setFormData((current) => ({ ...current, skills: current.skills.filter((item) => item !== skill) }));
  const addEducationEntry = () =>
    setFormData((current) => ({ ...current, educationEntries: [...current.educationEntries, createEducationEntry()] }));
  const updateEducationEntry = (id, field, value) =>
    setFormData((current) => ({
      ...current,
      educationEntries: current.educationEntries.map((entry) => (entry.id === id ? { ...entry, [field]: value } : entry)),
    }));
  const removeEducationEntry = (id) =>
    setFormData((current) => ({ ...current, educationEntries: current.educationEntries.filter((entry) => entry.id !== id) }));
  const addLanguageEntry = () =>
    setFormData((current) => ({ ...current, languageEntries: [...current.languageEntries, createLanguageEntry()] }));
  const updateLanguageEntry = (id, field, value) =>
    setFormData((current) => ({
      ...current,
      languageEntries: current.languageEntries.map((entry) => (entry.id === id ? { ...entry, [field]: value } : entry)),
    }));
  const removeLanguageEntry = (id) =>
    setFormData((current) => ({ ...current, languageEntries: current.languageEntries.filter((entry) => entry.id !== id) }));

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    setAvatarError("");
    setAvatarMessage("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarError("Only JPG, PNG or WEBP images are allowed.");
      return;
    }
    if (file.size > 300 * 1024) {
      setAvatarError("Profile image must be 300KB or less.");
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setFormData((current) => ({ ...current, avatar: previewUrl }));
    setIsUploadingAvatar(true);
    setAvatarMessage("Uploading and checking image. This can take a few seconds.");
    try {
      const uploadData = new FormData();
      uploadData.append("avatar", file);
      const response = await apiFetch("/candidate/avatar/upload", { method: "POST", body: uploadData });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401) {
        const error = new Error(t("sessionExpiredLogin"));
        error.code = "SESSION_EXPIRED";
        throw error;
      }
      if (!response.ok || !result.success) throw new Error(result.message || t("profileImageUploadError"));
      const approvedAvatar = normalizeAvatarUrl(result.data?.avatar || user?.avatar || "");
      const avatarReview = result.data?.avatarReview || { status: "pending", hasPendingAvatar: true };
      const nextUser = { ...(user || {}), avatar: approvedAvatar };
      setFormData((current) => ({ ...current, avatar: approvedAvatar, avatarReview }));
      dispatch(updateAuthUser(nextUser));
      setAvatarMessage(result.message || "Profile photo uploaded for admin review. Your current photo will stay visible until approval.");
    } catch (error) {
      setFormData((current) => ({ ...current, avatar: normalizeAvatarUrl(user?.avatar || "") }));
      setAvatarError(getUserSafeErrorMessage(error));
      if (error.code === "SESSION_EXPIRED") {
        clearClientSession({ code: "SESSION_EXPIRED" });
        dispatch(logout());
        router.replace("/login");
      }
    } finally {
      URL.revokeObjectURL(previewUrl);
      setIsUploadingAvatar(false);
    }
  };

  const handleResumeUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    setProfileError("");
    setProfileMessage("");
    if (!file) return;
    if (file.type !== "application/pdf") return setProfileError("Resume must be a PDF file.");
    if (file.size > 1 * 1024 * 1024) return setProfileError("Resume must be 1MB or less.");
    setIsUploadingResume(true);
    try {
      const uploadData = new FormData();
      uploadData.append("resume", file);
      const response = await apiFetch("/candidate/resume/upload", { method: "POST", body: uploadData });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) throw new Error(result.message || t("resumeUploadError"));
      setFormData((current) => ({
        ...current,
        resume: result.data?.resume || null,
        profileCompletion: Number(result.data?.profileCompletion) || Number(current.profileCompletion) || 0,
      }));
      setProfileMessage("Resume uploaded successfully.");
    } catch (error) {
      setProfileError(getUserSafeErrorMessage(error));
    } finally {
      setIsUploadingResume(false);
    }
  };

  if (isLoadingProfile && !formData.name && !user?.name) {
    return <SimpleLoader label={t("loadingProfile")} fullHeight />;
  }

  return (
    <div className="mx-auto max-w-6xl min-w-0 space-y-5 sm:space-y-6">
      <section className="overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm md:hidden" aria-labelledby="mobile-profile-title">
        <div className="bg-gradient-to-br from-orange-50 via-white to-white p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-16 w-16 shrink-0 rounded-2xl bg-gradient-to-br from-slate-700 to-orange-500 text-lg font-black text-white">
              <div className="relative h-full w-full overflow-hidden rounded-2xl">
                {candidateAvatar ? <Image src={candidateAvatar} alt={displayName} fill sizes="64px" className="object-cover" unoptimized /> : <span className="grid h-full w-full place-items-center">{initials || <UserRound size={24} />}</span>}
                {isUploadingAvatar ? <div className="absolute inset-0 grid place-items-center bg-black/45"><Loader2 className="h-5 w-5 animate-spin" /></div> : null}
              </div>
              <button type="button" onClick={() => avatarInputRef.current?.click()} className="absolute -bottom-1 -right-1 grid h-10 w-10 place-items-center rounded-full border-4 border-white bg-[#F97316] text-white" aria-label={t("uploadProfilePhoto")}><Camera size={16} /></button>
              <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><h1 id="mobile-profile-title" className="truncate text-xl font-black text-slate-950">{displayName}</h1><p className="truncate text-sm font-semibold text-slate-600">{displayRole}</p></div>
                <button type="button" onClick={() => setActiveModal("basic")} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600" aria-label={t("editBasicDetails")}><Pencil size={17} /></button>
              </div>
              <p className="mt-1 flex min-w-0 items-center gap-1 text-xs text-slate-500"><MapPin size={13} className="shrink-0" /><span className="truncate">{displayLocation}</span></p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <div className="min-w-0 flex-1"><div className="flex items-center justify-between text-xs font-bold text-slate-700"><span>{t("profileProgress")}</span><span>{completion}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-orange-100" role="progressbar" aria-label={t("profileProgress")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}><div className="h-full rounded-full bg-[#F97316]" style={{ width: `${completion}%` }} /></div></div>
            <button type="button" onClick={openMissingDetails} className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-[#F97316] px-4 text-sm font-black text-white">{completion < 100 ? t("completeProfile") : t("reviewProfile")}</button>
          </div>
        </div>
      </section>

      <section className="hidden rounded-[24px] border border-orange-100 bg-white p-4 shadow-sm sm:p-6 md:block md:rounded-[28px] md:p-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-center">
          <div className="flex flex-col items-center gap-5 text-center md:flex-row md:items-center md:text-left">
            <div className="relative h-28 w-28 shrink-0 rounded-full border-[8px] border-orange-50 bg-white p-1 shadow-sm sm:h-32 sm:w-32 sm:border-[10px]">
              <div className="relative h-full w-full overflow-hidden rounded-full bg-gradient-to-br from-slate-700 to-orange-500 text-2xl font-black text-white">
                {candidateAvatar ? (
                  <Image src={candidateAvatar} alt={displayName} fill sizes="128px" className="object-cover" unoptimized />
                ) : (
                  <span className="grid h-full w-full place-items-center">{initials || <UserRound size={34} />}</span>
                )}
                {isUploadingAvatar ? (
                  <div className="absolute inset-0 grid place-items-center bg-black/45 text-white">
                    <Loader2 className="h-7 w-7 animate-spin" />
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="absolute bottom-2 right-0 grid h-11 w-11 place-items-center rounded-full border-4 border-white bg-[#F97316] text-white shadow-lg"
                aria-label={t("uploadProfilePhoto")}
              >
                {candidateAvatar ? <Camera size={18} /> : <Plus size={19} />}
              </button>
              <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />
              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white px-3 py-1 text-xs font-black text-[#F97316] shadow-sm">
                {completion}%
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <h1 className="min-w-0 text-2xl font-black text-slate-950 md:text-3xl">{displayName}</h1>
                <button
                  type="button"
                  onClick={() => setActiveModal("basic")}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-orange-50 hover:text-[#F97316]"
                  aria-label={t("editBasicDetails")}
                >
                  <Pencil size={16} />
                </button>
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-600">{displayRole}</p>
              {formData.bio ? (
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">{formData.bio}</p>
              ) : (
                <button type="button" onClick={() => setActiveModal("summary")} className="mt-2 text-sm font-bold text-[#315DFF]">
                  {t("addProfileSummary")}
                </button>
              )}
              <div className="mt-5 grid gap-3 text-left text-sm text-slate-600 sm:grid-cols-2">
                <InfoLine icon={MapPin} text={displayLocation} />
                <InfoLine icon={CalendarDays} text={formData.dateOfBirth ? `Born ${new Date(formData.dateOfBirth).toLocaleDateString("en-IN")}` : t("addBirthday")} onClick={() => setActiveModal("basic")} />
                <InfoLine icon={UserRound} text={formData.gender ? formData.gender.replaceAll("_", " ") : t("addGender")} onClick={() => setActiveModal("basic")} />
                <InfoLine icon={ShieldCheck} text={formData.phone ? `${formData.phone} verified` : t("verifyMobile")} />
              </div>
              {isAvatarPending ? (
                <div className="mt-3 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs font-bold leading-5 text-amber-700">
                  {t("photoUnderReview")}
                </div>
              ) : null}
              {isAvatarRejected ? (
                <div className="mt-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-bold leading-5 text-red-600">
                  Previous profile photo request was rejected{avatarReview.rejectionReason ? `: ${avatarReview.rejectionReason}` : "."} You can upload another photo.
                </div>
              ) : null}
              {avatarMessage ? <p className="mt-3 text-xs font-bold text-emerald-600">{avatarMessage}</p> : null}
              {avatarError ? <p className="mt-3 text-xs font-bold text-red-500">{avatarError}</p> : null}
            </div>
          </div>

          <div className="w-full rounded-3xl bg-orange-50 p-4 text-left sm:p-5">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-sm font-bold text-slate-600">{t("profileStrength")}</p>
                <p className="mt-1 text-4xl font-black text-slate-950">{completion}%</p>
              </div>
              <Sparkles className="text-[#F97316]" size={30} />
            </div>
            <div className="mt-4 h-2 rounded-full bg-white">
              <div className="h-full rounded-full bg-[#F97316]" style={{ width: `${completion}%` }} />
            </div>
            <div className="mt-4 space-y-3">
              {visibleChecklist.map((item) => (
                <ChecklistItem key={item.label} item={item} onOpen={() => openChecklistItem(item)} />
              ))}
            </div>
            {missingCount ? (
              <button
                type="button"
                onClick={openMissingDetails}
                className="mt-5 h-11 w-full rounded-2xl bg-[#F97316] text-sm font-black text-white shadow-lg shadow-orange-100"
              >
                {`Add ${missingCount} missing ${missingCount === 1 ? "detail" : "details"}`}
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {profileError ? <AlertMessage tone="error" text={profileError} /> : null}
      {profileMessage ? <AlertMessage tone="success" text={profileMessage} /> : null}

      <SimpleModeComponent
        formData={formData}
        isOpen={isSimpleModeOpen}
        step={simpleStep}
        language={language}
        cityOptions={cityOptions}
        roleOptions={allRoleOptions}
        skillOptions={skillOptions}
        message={simpleModeMessage}
        isSaving={isSavingProfile}
        onToggleOpen={() => setIsSimpleModeOpen((value) => !value)}
        onStepChange={setSimpleStep}
        onLanguageChange={setLanguage}
        onUpdate={updateSimpleProfile}
        onToggleSkill={toggleSimpleSkill}
        onUpdateSuggestions={updateSuggestions}
        onSave={saveSimpleProfile}
        onUploadResume={() => resumeInputRef.current?.click()}
        onNoResume={markNoResume}
        onOpenProfileResume={openGeneratedProfileResume}
      />

      <div className="space-y-4 md:hidden">
        <section className="rounded-2xl border border-slate-200 bg-white p-4" aria-labelledby="mobile-profile-next-title">
          <p className="text-xs font-black uppercase tracking-wide text-orange-600">{t("nextProfileStep")}</p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <div className="min-w-0"><h2 id="mobile-profile-next-title" className="text-base font-black text-slate-950">{firstMissingItem?.label || t("profileReady")}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{firstMissingItem ? t("oneStepAtATime") : t("profileReadyShort")}</p></div>
            <button type="button" onClick={openMissingDetails} disabled={!firstMissingItem} className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-orange-200 px-3 text-sm font-black text-orange-700 disabled:border-slate-200 disabled:text-slate-400">{firstMissingItem ? t("continueProfile") : t("complete")}<ChevronRight size={16} /></button>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white" aria-labelledby="mobile-profile-sections-title">
          <div className="border-b border-slate-100 px-4 py-3"><h2 id="mobile-profile-sections-title" className="text-lg font-black text-slate-950">{t("profileSections")}</h2><p className="mt-0.5 text-xs text-slate-500">{t("chooseOneSection")}</p></div>
          <div className="divide-y divide-slate-100">
            {mobileProfileSections.map((item) => {
              const Icon = item.icon;
              return <button key={item.key} type="button" onClick={() => item.key === "resume" ? resumeInputRef.current?.click() : item.action()} className="flex min-h-[64px] w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-orange-100"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600"><Icon size={19} /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-black text-slate-900">{item.label}</span><span className={`mt-0.5 block text-xs font-bold ${item.complete ? "text-emerald-700" : "text-slate-500"}`}>{item.complete ? t("complete") : t("needsDetails")}</span></span><span className="inline-flex min-h-11 min-w-[52px] items-center justify-center rounded-xl text-sm font-black text-orange-700">{item.complete ? t("edit") : t("add")}</span></button>;
            })}
          </div>
        </section>
      </div>

      <nav className="scrollbar-hide hidden gap-2 overflow-x-auto pb-1 md:flex lg:hidden" aria-label={t("profileQuickLinks")}>
        {profileQuickLinks.map((item) => (
          <a key={item.id} href={`#${item.id}`} onClick={() => setActiveSection(item.id)} className={`shrink-0 rounded-xl border px-4 py-2 text-sm font-bold ${activeSection === item.id ? "border-orange-200 bg-orange-50 text-[#F97316]" : "border-slate-200 bg-white text-slate-600"}`}>{item.label}</a>
        ))}
      </nav>

      <div className="hidden items-start gap-5 sm:gap-6 md:grid lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <nav className="max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-slate-100 bg-white p-4 shadow-sm" aria-label={t("profileQuickLinks")}>
            <p className="px-3 py-2 text-sm font-black text-slate-950">{t("quickLinks")}</p>
            <div className="space-y-1">
              {profileQuickLinks.map((item) => {
                const isActive = activeSection === item.id;

                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={() => setActiveSection(item.id)}
                    aria-current={isActive ? "true" : undefined}
                    className={`block rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                      isActive
                        ? "border-orange-100 bg-orange-50 text-[#F97316] shadow-sm"
                        : "border-transparent text-slate-600 hover:bg-orange-50 hover:text-[#F97316]"
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </div>
          </nav>
        </aside>

        <main className="space-y-4">
          <ProfileSection id="preferences" title={t("careerPreferences")} hasData={hasData("preferences", formData)} onAction={() => setActiveModal("preferences")}>
            <TwoColumnDetails items={[
              ["Looking for", (formData.jobTypes || [formData.jobType]).map(labelJobType).join(", ")],
              ["Preferred role", formData.preferredRole],
              ["Preferred location", formData.preferredLocation],
              ["Expected salary", formatSalaryRange(formData.expectedSalaryMin, formData.expectedSalaryMax, formData.salaryPeriod)],
              ["Availability", labelAvailability(formData.availabilityStatus)],
              ["Notice period", formData.noticePeriod],
            ]} />
          </ProfileSection>

          <ProfileSection id="education" title={t("education")} hasData={hasData("education", formData)} onAction={() => setActiveModal("education")}>
            {formData.educationEntries.length ? (
              <div className="space-y-4">{formData.educationEntries.map((entry) => <EducationView key={entry.id} entry={entry} />)}</div>
            ) : (
              <EmptyHint text="Add degree, diploma, certification or hotel management course." />
            )}
          </ProfileSection>

          <ProfileSection id="skills" title={t("keySkills")} hasData={hasData("skills", formData)} onAction={() => setActiveModal("skills")}>
            <ChipList items={formData.skills} empty="Add skills like Kitchen Cleaning, Dishwashing, Stewarding, Food Packing, Tandoor or Bakery." />
          </ProfileSection>

          <ProfileSection id="work-experience" title={t("workExperience")} hasData={hasData("experience", formData)} onAction={() => setActiveModal("experience")}>
            {hasData("experience", formData) ? (
              <div>
                <h3 className="font-black text-slate-950">{formData.currentRole || t("roleNotAdded")}</h3>
                <p className="mt-1 text-sm font-semibold text-slate-600">
                  {formData.currentCompany || t("companyNotAdded")}{formData.experienceCity ? ` • ${formData.experienceCity}` : ""}
                </p>
                <p className="mt-1 text-sm text-slate-500">{formData.experience}</p>
                {formData.reportingTo ? <p className="mt-1 text-sm text-slate-500">{t("reportingTo")}: {formData.reportingTo}</p> : null}
                {formData.experienceDescription ? <p className="mt-3 text-sm leading-6 text-slate-500">{formData.experienceDescription}</p> : null}
              </div>
            ) : (
              <EmptyHint text="Talk about where you worked, your designation and responsibilities." />
            )}
          </ProfileSection>

          <ProfileSection id="languages" title={t("languagesCertifications")} hasData={hasData("languages", formData)} onAction={() => setActiveModal("languages")}>
            <TwoColumnDetails items={[
              [t("languages"), formData.languageEntries.map((entry) => `${entry.name} (${t(entry.level)})`).join(", ")],
              ["Certificates", formData.certificatesText],
            ]} />
          </ProfileSection>

          <ProfileSection id="summary" title={t("profileSummary")} hasData={hasData("summary", formData)} onAction={() => setActiveModal("summary")}>
            {formData.bio ? <p className="text-sm leading-6 text-slate-600">{formData.bio}</p> : <EmptyHint text="Write a short summary of your hospitality experience and career goal." />}
          </ProfileSection>

          <ProfileSection id="resume" title={t("resume")} hasData={hasData("resume", formData)} onAction={() => resumeInputRef.current?.click()} actionLabel={formData.resume?.originalName ? t("update") : t("add")}>
            <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-center">
              <FileText className="mx-auto text-[#F97316]" size={32} />
              <p className="mt-3 text-sm font-black text-slate-950">{formData.resume?.originalName || t("noResumeUploaded")}</p>
              <p className="mt-1 text-xs text-slate-500">{formData.resume?.uploadedAt ? `Uploaded ${new Date(formData.resume.uploadedAt).toLocaleDateString("en-IN")}` : "PDF only, up to 1MB."}</p>
              <button type="button" onClick={() => resumeInputRef.current?.click()} disabled={isUploadingResume} className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-orange-200 px-5 text-sm font-black text-[#F97316] disabled:opacity-60">
                <Upload size={16} />{isUploadingResume ? "Uploading..." : formData.resume?.originalName ? t("updateResume") : t("uploadResume")}
              </button>
              <Link href="/candidate/resume" className="mt-3 block text-xs font-bold text-[#315DFF]">{t("openResumeBuilder")}</Link>
              <input ref={resumeInputRef} type="file" accept="application/pdf" className="hidden" onChange={handleResumeUpload} />
            </div>
          </ProfileSection>
        </main>
      </div>

      {activeModal ? (
        <ProfileModal title={modalTitle(activeModal, t)} description={modalDescription(activeModal, t)} onClose={() => setActiveModal("")} onSave={saveModal} isSaving={isSavingProfile} hideFooter={activeModal === "summary"}>
          {activeModal === "basic" && <BasicForm formData={formData} updateField={updateField} cityOptions={cityOptions} countrySelectOptions={countrySelectOptions} updateSuggestions={updateSuggestions} authUser={user} />}
          {activeModal === "preferences" && <PreferencesForm formData={formData} updateField={updateField} cityOptions={cityOptions} roleOptions={roleOptions} updateSuggestions={updateSuggestions} />}
          {activeModal === "skills" && <SkillsForm formData={formData} skillInput={skillInput} setSkillInput={setSkillInput} skillOptions={skillOptions} updateSuggestions={updateSuggestions} addSkill={addSkill} removeSkill={removeSkill} />}
          {activeModal === "experience" && <ExperienceForm formData={formData} updateField={updateField} cityOptions={cityOptions} roleOptions={roleOptions} companyOptions={companyOptions} updateSuggestions={updateSuggestions} />}
          {activeModal === "education" && <EducationForm formData={formData} cityOptions={cityOptions} instituteOptions={instituteOptions} updateSuggestions={updateSuggestions} addEducationEntry={addEducationEntry} updateEducationEntry={updateEducationEntry} removeEducationEntry={removeEducationEntry} />}
          {activeModal === "languages" && <LanguagesForm formData={formData} updateField={updateField} addLanguageEntry={addLanguageEntry} updateLanguageEntry={updateLanguageEntry} removeLanguageEntry={removeLanguageEntry} />}
          {activeModal === "summary" && <SummaryForm formData={formData} updateField={updateField} onSave={saveModal} isSaving={isSavingProfile} />}
        </ProfileModal>
      ) : null}
    </div>
  );
}



function EasyProfileSetup({
  formData,
  isOpen,
  step,
  language,
  cityOptions,
  roleOptions,
  skillOptions,
  message,
  isSaving,
  onToggleOpen,
  onStepChange,
  onLanguageChange,
  onUpdate,
  onToggleSkill,
  onUpdateSuggestions,
  onSave,
  onUploadResume,
  onNoResume,
}) {
  const [voiceStatus, setVoiceStatus] = useState("");
  const [voiceDraft, setVoiceDraft] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const shouldListenRef = useRef(false);
  const voiceTimerRef = useRef(null);
  const safeStep = Math.min(Math.max(step, 0), 5);
  const cityChips = [...new Set([...(cityOptions || []), "Delhi", "Gurgaon", "Noida", "Mumbai", "Bengaluru", "Goa"].filter(Boolean))].slice(0, 10);
  const roleChips = [...new Set([...(roleOptions || []), ...simpleRoleOptions].filter(Boolean))].slice(0, 14);
  const voiceRoleOptions = [...new Set([
    ...(roleOptions || []),
    ...simpleRoleOptions,
    ...HOSPITALITY_JOB_TITLES,
  ].filter(Boolean))];
  const skillChips = [...new Set([...simpleSkillOptions, ...(skillOptions || [])].filter(Boolean))].slice(0, 14);
  const voiceLocale = getLocaleConfig(language).tag;


  const copy = {
    badge: translateMessage(language, "profileEditor.easy_profile_setup_6a6c29"),
    heading: translateMessage(language, "profileEditor.complete_your_profile_quickly_01440a"),
    subheading: translateMessage(language, "profileEditor.use_large_buttons_and_less_304236"),
    hide: translateMessage(language, "profileEditor.hide_simple_mode_fa5112"),
    open: translateMessage(language, "profileEditor.open_simple_mode_57ecf0"),
    step: translateMessage(language, "profileEditor.step_0e0bc1"),
    of: translateMessage(language, "profileEditor.of_43cb9d"),
    back: translateMessage(language, "profileEditor.back_df5352"),
    save: translateMessage(language, "profileEditor.save_f51447"),
    saving: translateMessage(language, "profileEditor.saving_620f49"),
    next: translateMessage(language, "profileEditor.next_254463"),
    done: translateMessage(language, "profileEditor.done_05e3f3"),
    roleVoice: translateMessage(language, "profileEditor.add_role_by_voice_bf1c7a"),
    cityVoice: translateMessage(language, "profileEditor.add_city_by_voice_d25004"),
    experience: translateMessage(language, "profileEditor.option_experience_0"),
    joining: translateMessage(language, "profileEditor.option_joining_1"),
    resumeUpload: translateMessage(language, "profileEditor.option_upload_your_resume_2"),
    resumeUploadHelp: translateMessage(language, "profileEditor.option_upload_your_pdf_resume_here__3"),
    noResume: translateMessage(language, "profileEditor.option_i_do_not_have_a_resume_4"),
    noResumeHelp: translateMessage(language, "profileEditor.option_that_is_okay_recruiters_can_use_your_profile__5"),
    voiceUnsupported: translateMessage(language, "profileEditor.voice_input_is_not_supported_e54616"),
    voiceStart: translateMessage(language, "profileEditor.listening_speak_now_6870c8"),
    voiceStop: translateMessage(language, "profileEditor.stop_listening_e661c0"),
    voiceTimedOut: translateMessage(language, "profileEditor.listening_stopped_after_20_seconds_b55b50"),
    voiceAdded: translateMessage(language, "profileEditor.added_11a09e"),
    voiceError: translateMessage(language, "profileEditor.we_could_not_understand_that_b6f546"),
    micDenied: translateMessage(language, "profileEditor.microphone_permission_is_blocked_allow_921b40"),
    micError: translateMessage(language, "profileEditor.the_microphone_could_not_start_8c779b"),
    resume: translateMessage(language, "ui.resume"),
    uploadResume: translateMessage(language, "ui.uploadResume"),
    saveWithoutResume: translateMessage(language, "ui.saveWithoutResume"),
  };

  const stepCopy = [
    {
      title: translateMessage(language, "profileEditor.what_kind_of_job_do_e020ca"),
      hint: translateMessage(language, "profileEditor.select_a_role_or_use_a837b6"),
    },
    {
      title: translateMessage(language, "profileEditor.where_do_you_want_to_f61b88"),
      hint: translateMessage(language, "profileEditor.select_a_city_to_improve_ad8279"),
    },
    {
      title: translateMessage(language, "profileEditor.what_monthly_salary_do_you_40335e"),
      hint: translateMessage(language, "profileEditor.choose_a_range_without_typing_a1028d"),
    },
    {
      title: translateMessage(language, "profileEditor.what_skills_do_you_have_c83a7f"),
      hint: translateMessage(language, "profileEditor.select_all_skills_that_apply_4f930f"),
    },
    {
      title: translateMessage(language, "profileEditor.experience_and_availability_831313"),
      hint: translateMessage(language, "profileEditor.tell_us_whether_you_are_89d74e"),
    },
    {
      title: translateMessage(language, "profileEditor.do_you_have_a_resume_abe401"),
      hint: translateMessage(language, "profileEditor.you_can_save_your_profile_9d5049"),
    },
  ];

  useEffect(
    () => () => {
      shouldListenRef.current = false;
      if (voiceTimerRef.current) window.clearTimeout(voiceTimerRef.current);
      recognitionRef.current?.abort?.();
      window.speechSynthesis?.cancel?.();
    },
    []
  );

  const speakPrompt = () => {
    if (!("speechSynthesis" in window)) {
      setVoiceStatus(copy.voiceUnsupported);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `${steps[safeStep].title}. ${steps[safeStep].hint}`
    );
    utterance.lang = voiceLocale;
    window.speechSynthesis.speak(utterance);
  };

  const stopVoice = (status = "") => {
    shouldListenRef.current = false;
    if (voiceTimerRef.current) {
      window.clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    recognitionRef.current?.stop?.();
    recognitionRef.current = null;
    setIsListening(false);
    if (status) setVoiceStatus(status);
  };

  const startVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceStatus(copy.voiceUnsupported);
      return;
    }

    if (shouldListenRef.current) {
      stopVoice();
      setVoiceStatus("");
      return;
    }

    shouldListenRef.current = true;
    setVoiceDraft(null);
    setVoiceStatus(copy.voiceStart);
    setIsListening(true);

    const beginRecognition = () => {
      if (!shouldListenRef.current) return;
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = voiceLocale;
      recognition.interimResults = false;
      recognition.continuous = true;
      recognition.maxAlternatives = 3;
      recognition.onresult = (event) => {
      const resultIndex = Math.max(0, event.results.length - 1);
      const transcript = event.results?.[resultIndex]?.[0]?.transcript?.trim();
      if (!transcript) return;
      const parsed = parseCandidateVoice({
        transcript,
        roleOptions: voiceRoleOptions,
        cityOptions: cityChips,
        existingSkills: formData.skills,
      });
      if (!parsed.fields.length && !parsed.resumeIntent) {
        setVoiceDraft(null);
        setVoiceStatus(
          translateMessage(language, "profileEditor.we_heard_but_could_not_55eb8d", { value0: transcript })
        );
        return;
      }
      stopVoice();
      setVoiceDraft(parsed);
      setVoiceStatus("");
    };
    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      if (event.error === "no-speech" && shouldListenRef.current) return;
      shouldListenRef.current = false;
      setIsListening(false);
      setVoiceStatus(
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? copy.micDenied
          : copy.voiceError
      );
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      if (shouldListenRef.current) {
        window.setTimeout(beginRecognition, 250);
      } else {
        setIsListening(false);
      }
    };
    try {
      recognition.start();
    } catch {
      shouldListenRef.current = false;
      setIsListening(false);
      setVoiceStatus(copy.micError);
    }
    };

    beginRecognition();
    voiceTimerRef.current = window.setTimeout(
      () => stopVoice(copy.voiceTimedOut),
      20000
    );
  };

  const applyVoiceDraft = async () => {
    if (!voiceDraft) return;
    if (voiceDraft.fields.length) {
      onUpdate(voiceDraft.patch);
      if (voiceDraft.patch.preferredRole) {
        onUpdateSuggestions("job_role", voiceDraft.patch.preferredRole);
      }
      if (voiceDraft.patch.preferredLocation) {
        onUpdateSuggestions("city", voiceDraft.patch.preferredLocation, {
          country: formData.country || "India",
        });
      }
    }
    if (voiceDraft.resumeIntent === "upload") onUploadResume();
    if (voiceDraft.resumeIntent === "none") await onNoResume();
    setVoiceStatus(`${copy.voiceAdded}.`);
    setVoiceDraft(null);
  };

  const steps = [
    {
      ...stepCopy[0],
      content: (
        <>
          <SimpleChipGrid
            items={roleChips}
            getLabel={(item) => getSimpleOptionLabel(item, language)}
            selectedItems={[formData.preferredRole, formData.currentRole].filter(Boolean)}
            onSelect={(role) => {
              onUpdate({ preferredRole: role, currentRole: formData.currentRole || role });
              onUpdateSuggestions("job_role", role);
            }}
          />
          <SimpleVoiceButton label={copy.roleVoice} onClick={startVoice} />
        </>
      ),
    },
    {
      ...stepCopy[1],
      content: (
        <>
          <SimpleChipGrid
            items={cityChips}
            getLabel={(item) => getSimpleOptionLabel(item, language)}
            selectedItems={[formData.preferredLocation, formData.city].filter(Boolean)}
            onSelect={(city) => {
              onUpdate({ preferredLocation: city, city: formData.city || city });
              onUpdateSuggestions("city", city, { country: formData.country || "India" });
            }}
          />
          <SimpleVoiceButton label={copy.cityVoice} onClick={startVoice} />
        </>
      ),
    },
    {
      ...stepCopy[2],
      content: (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-black text-slate-800">
            {translateMessage(language, "profileEditor.option_minimum_monthly_salary_6")}
            <input type="number" min="0" max="12000000" step="1" inputMode="numeric" value={formData.expectedSalaryMin} onChange={(event) => onUpdate({ salaryPeriod: "monthly", expectedSalaryMin: event.target.value })} className="mt-2 h-12 w-full rounded-2xl border border-orange-100 bg-white px-4 outline-none focus:border-[#F97316]" />
          </label>
          <label className="text-sm font-black text-slate-800">
            {translateMessage(language, "profileEditor.option_maximum_monthly_salary_7")}
            <input type="number" min="0" max="12000000" step="1" inputMode="numeric" value={formData.expectedSalaryMax} onChange={(event) => onUpdate({ salaryPeriod: "monthly", expectedSalaryMax: event.target.value })} className="mt-2 h-12 w-full rounded-2xl border border-orange-100 bg-white px-4 outline-none focus:border-[#F97316]" />
          </label>
        </div>
      ),
    },
    {
      ...stepCopy[3],
      content: <SimpleChipGrid items={skillChips} getLabel={(item) => getSimpleOptionLabel(item, language)} selectedItems={formData.skills} onSelect={onToggleSkill} multiple />,
    },
    {
      ...stepCopy[4],
      content: (
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-xs font-black uppercase tracking-wide text-slate-400">{copy.experience}</p>
            <input type="number" min="0" max="100" step="0.1" inputMode="decimal" value={experienceYearsValue(formData.experience)} onChange={(event) => onUpdate({ experience: event.target.value ? `${event.target.value} Years` : "Fresher" })} placeholder={translateMessage(language, "profileEditor.option_experience_in_years_8")} className="h-12 w-full rounded-2xl border border-orange-100 bg-white px-4 text-sm font-bold outline-none focus:border-[#F97316]" />
          </div>
          <div>
            <p className="mb-2 text-xs font-black uppercase tracking-wide text-slate-400">{copy.joining}</p>
            <div className="flex gap-3">
              <input type="number" min="0" max="365" step="1" inputMode="numeric" value={String(formData.noticePeriod).toLowerCase() === "immediate" ? "" : noticePeriodDaysValue(formData.noticePeriod)} onChange={(event) => onUpdate({ noticePeriod: event.target.value ? `${event.target.value} days` : "" })} placeholder={translateMessage(language, "profileEditor.option_number_of_days_9")} className="h-12 min-w-0 flex-1 rounded-2xl border border-orange-100 bg-white px-4 text-sm font-bold outline-none focus:border-[#F97316]" />
              <button type="button" onClick={() => onUpdate({ noticePeriod: "Immediate" })} className={`h-12 rounded-2xl border px-4 text-sm font-black ${String(formData.noticePeriod).toLowerCase() === "immediate" ? "border-[#F97316] bg-orange-50 text-[#F97316]" : "border-slate-200 bg-white text-slate-600"}`}>{translateMessage(language, "profileEditor.option_immediate_10")}</button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <SimpleToggleCard title={translateMessage(language, "profileEditor.option_i_can_work_in_another_city_11")} text={translateMessage(language, "profileEditor.option_ready_to_relocate_for_a_job_12")} checked={formData.openToRelocate} onClick={() => onUpdate({ openToRelocate: !formData.openToRelocate })} />
            <SimpleToggleCard title={translateMessage(language, "profileEditor.option_i_can_live_at_the_workplace_13")} text={translateMessage(language, "profileEditor.option_when_the_employer_provides_accommodation_14")} checked={formData.openToLiveIn} onClick={() => onUpdate({ openToLiveIn: !formData.openToLiveIn })} />
          </div>
        </div>
      ),
    },
    {
      ...stepCopy[5],
      content: (
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={onUploadResume} className="rounded-2xl border border-orange-100 bg-white p-5 text-left transition hover:border-[#F97316] hover:bg-orange-50">
            <Upload className="mb-3 text-[#F97316]" size={24} />
            <span className="block text-sm font-black text-slate-950">{copy.resumeUpload}</span>
            <span className="mt-1 block text-xs font-semibold text-slate-500">{copy.resumeUploadHelp}</span>
          </button>
          <button type="button" onClick={onNoResume} className="rounded-2xl border border-slate-100 bg-white p-5 text-left transition hover:border-[#F97316] hover:bg-orange-50">
            <FileText className="mb-3 text-[#F97316]" size={24} />
            <span className="block text-sm font-black text-slate-950">{copy.noResume}</span>
            <span className="mt-1 block text-xs font-semibold text-slate-500">{copy.noResumeHelp}</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <section className="rounded-[28px] border border-orange-100 bg-gradient-to-br from-white via-white to-orange-50 p-5 shadow-sm md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <span className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-black text-[#F97316]">{copy.badge}</span>
          <h2 className="mt-3 text-xl font-black text-slate-950">{copy.heading}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">{copy.subheading}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-1">
            {[
              { label: "English", value: "en" },
              { label: "\u0939\u093f\u0902\u0926\u0940", value: "hi" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onLanguageChange(option.value)}
                className={`h-9 rounded-xl px-3 text-xs font-black transition ${language === option.value ? "bg-[#F97316] text-white" : "text-slate-600 hover:bg-orange-50"}`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={onToggleOpen} className="h-11 rounded-2xl border border-orange-200 bg-white px-5 text-sm font-black text-[#F97316]">
            {isOpen ? copy.hide : copy.open}
          </button>
        </div>
      </div>

      {isOpen ? (
        <div className="mt-5 rounded-3xl border border-orange-100 bg-white p-4 md:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-500">{copy.step} {safeStep + 1} {copy.of} {steps.length}</p>
              <h3 className="mt-1 text-lg font-black text-slate-950">{steps[safeStep].title}</h3>
              <p className="mt-1 text-sm font-semibold text-slate-500">{steps[safeStep].hint}</p>
            </div>
            <div className="h-2 w-32 overflow-hidden rounded-full bg-orange-100">
              <div className="h-full rounded-full bg-[#F97316]" style={{ width: `${((safeStep + 1) / steps.length) * 100}%` }} />
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-2 rounded-2xl bg-orange-50/70 p-3">
            <button
              type="button"
              onClick={speakPrompt}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 text-xs font-black text-orange-700"
            >
              <Volume2 size={16} aria-hidden="true" />
              {translateMessage(language, "profileEditor.listen_to_question_7368c8")}
            </button>
            <button
              type="button"
              onClick={startVoice}
              aria-pressed={isListening}
              aria-label={isListening ? copy.voiceStop : copy.roleVoice}
              className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-black text-white ${isListening ? "bg-red-600 ring-4 ring-red-100" : "bg-[#F97316]"}`}
            >
              <Mic size={16} aria-hidden="true" />
              {isListening
                ? translateMessage(language, "profileEditor.stop_listening_7632b4")
                : translateMessage(language, "profileEditor.speak_answer_abc139")}
            </button>
          </div>

          {steps[safeStep].content}
          {voiceDraft ? (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4" role="status">
              <p className="text-sm font-black text-emerald-900">
                {translateMessage(language, "profileEditor.please_confirm_what_we_understood_66fa75")}
              </p>
              <p className="mt-1 text-xs font-semibold text-emerald-800">
                “{voiceDraft.originalTranscript}”
              </p>
              <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                {describeCandidateVoicePatch(voiceDraft.patch).map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-white px-3 py-2">
                    <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</dt>
                    <dd className="text-sm font-black text-slate-900">{value}</dd>
                  </div>
                ))}
                {voiceDraft.resumeIntent ? (
                  <div className="rounded-xl bg-white px-3 py-2">
                    <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{copy.resume}</dt>
                    <dd className="text-sm font-black text-slate-900">{voiceDraft.resumeIntent === "upload" ? copy.uploadResume : copy.saveWithoutResume}</dd>
                  </div>
                ) : null}
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={applyVoiceDraft} className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white">
                  {translateMessage(language, "profileEditor.correct_use_this_e8354e")}
                </button>
                <button type="button" onClick={startVoice} className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-black text-emerald-800">
                  {translateMessage(language, "profileEditor.speak_again_0e9f4e")}
                </button>
                <button type="button" onClick={() => setVoiceDraft(null)} className="rounded-xl px-4 py-2 text-xs font-black text-slate-600">
                  {translateMessage(language, "profileEditor.cancel_2c3036")}
                </button>
              </div>
            </div>
          ) : null}
          {voiceStatus ? <p className="mt-3 rounded-2xl bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600">{voiceStatus}</p> : null}
          {message ? (
            <div className="mt-3 rounded-2xl bg-emerald-50 px-3 py-3">
              <p className="text-xs font-bold text-emerald-700">{message}</p>
              {(formData.preferredRole || formData.preferredLocation) ? (
                <Link
                  href={buildJobFilterPath({
                    keyword: formData.preferredRole,
                    location: formData.preferredLocation,
                  })}
                  className="mt-3 inline-flex rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white"
                >
                  {translateMessage(language, "profileEditor.show_matching_jobs_4831fc")}
                </Link>
              ) : null}
            </div>
          ) : null}

          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button type="button" onClick={() => onStepChange(Math.max(0, safeStep - 1))} disabled={safeStep === 0} className="h-11 rounded-2xl border border-slate-200 px-5 text-sm font-black text-slate-600 disabled:opacity-40">
              {copy.back}
            </button>
            <div className="flex gap-3">
              <button type="button" onClick={onSave} disabled={isSaving} className="h-11 rounded-2xl border border-orange-200 bg-white px-5 text-sm font-black text-[#F97316] disabled:opacity-60">
                {isSaving ? copy.saving : copy.save}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (safeStep === steps.length - 1) {
                    onSave();
                    return;
                  }
                  onStepChange(Math.min(steps.length - 1, safeStep + 1));
                }}
                disabled={isSaving}
                className="h-11 rounded-2xl bg-[#F97316] px-6 text-sm font-black text-white shadow-lg shadow-orange-100 disabled:opacity-60"
              >
                {safeStep === steps.length - 1 ? (isSaving ? copy.saving : copy.done) : copy.next}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function SimpleChipGrid({ items, selectedItems = [], onSelect, multiple = false, getLabel = (item) => item }) {
  const selected = selectedItems.map((item) => String(item || "").toLowerCase());
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => {
        const isSelected = selected.includes(String(item).toLowerCase());
        return (
          <button
            key={item}
            type="button"
            onClick={() => onSelect(item)}
            className={`rounded-2xl border px-4 py-3 text-sm font-black transition ${isSelected ? "border-[#F97316] bg-orange-50 text-[#F97316] shadow-sm" : "border-slate-100 bg-white text-slate-700 hover:border-orange-200 hover:bg-orange-50/50"}`}
            aria-pressed={isSelected}
          >
            {multiple && isSelected ? "✓ " : ""}{getLabel(item)}
          </button>
        );
      })}
    </div>
  );
}

function SimpleToggleCard({ title, text, checked, onClick }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-2xl border p-4 text-left transition ${checked ? "border-[#F97316] bg-orange-50 shadow-sm" : "border-slate-100 bg-white hover:border-orange-200"}`} aria-pressed={checked}>
      <span className="flex items-center gap-2 text-sm font-black text-slate-950">
        <span className={`grid h-5 w-5 place-items-center rounded-md border ${checked ? "border-[#F97316] bg-[#F97316] text-white" : "border-slate-300 text-transparent"}`}><Check size={13} /></span>
        {title}
      </span>
      <span className="mt-2 block text-xs font-semibold text-slate-500">{text}</span>
    </button>
  );
}

function SimpleVoiceButton({ label, onClick }) {
  return (
    <button type="button" onClick={onClick} className="mt-3 inline-flex h-11 items-center gap-2 rounded-2xl border border-orange-200 bg-white px-4 text-sm font-black text-[#F97316] transition hover:bg-orange-50">
      <Mic size={16} aria-hidden="true" /> {label}
    </button>
  );
}

function modalTitle(section, t) {
  return {
    basic: t("basicDetails"),
    preferences: t("careerPreferences"),
    skills: t("keySkills"),
    experience: t("workExperience"),
    education: t("education"),
    languages: t("languagesCertifications"),
    summary: t("profileSummary"),
  }[section] || t("profileDetails");
}

function InfoLine({ icon: Icon, text, onClick }) {
  const className = "flex items-center gap-2 text-left capitalize";
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        <Icon size={16} className="text-slate-400" /><span>{text}</span>
      </button>
    );
  }
  return <div className={className}><Icon size={16} className="text-slate-400" /><span>{text}</span></div>;
}

function ChecklistItem({ item, onOpen }) {
  const content = (
    <>
      <span className="flex items-center gap-2 text-slate-700">
        {item.done ? <Check size={15} className="text-emerald-600" /> : <Plus size={15} className="text-[#F97316]" />}
        {item.label}
      </span>
      <span className={item.done ? "text-emerald-600" : "text-[#F97316]"}>{item.done ? "Done" : `+${formatChecklistPercent(item.displayPoints)}%`}</span>
    </>
  );

  if (!item.done) {
    return (
      <button type="button" onClick={onOpen} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white/70 px-3 py-2 text-left text-sm font-bold transition hover:bg-white hover:shadow-sm">
        {content}
      </button>
    );
  }

  return <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/70 px-3 py-2 text-sm font-bold">{content}</div>;
}

function AlertMessage({ tone, text }) {
  return <div className={`rounded-2xl border px-4 py-3 text-sm font-bold ${tone === "success" ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-red-100 bg-red-50 text-red-700"}`}>{text}</div>;
}

function ProfileSection({ id, title, hasData: sectionHasData, children, onAction, actionLabel }) {
  return (
    <section id={id} className="scroll-mt-28 rounded-[22px] border border-slate-100 bg-white p-4 shadow-sm sm:p-5 md:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 className="text-lg font-black text-slate-950">{title}</h2>
        <button type="button" onClick={onAction} className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-2 text-sm font-black text-[#315DFF] hover:bg-orange-50 hover:text-[#F97316]">
          {sectionHasData ? <Pencil size={15} /> : <Plus size={15} />}
          {actionLabel || (sectionHasData ? "Edit" : "Add")}
        </button>
      </div>
      {children}
    </section>
  );
}

function TwoColumnDetails({ items }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label}>
          <p className="text-xs font-bold text-slate-400">{label}</p>
          <p className="mt-1 text-sm font-bold capitalize text-slate-800">{value || "Not added"}</p>
        </div>
      ))}
    </div>
  );
}

function ChipList({ items, empty }) {
  if (!items?.length) return <EmptyHint text={empty} />;
  return <div className="flex flex-wrap gap-2">{items.map((item) => <span key={item} className="rounded-full border border-slate-200 px-3 py-1.5 text-sm font-bold text-slate-700">{item}</span>)}</div>;
}

function EmptyHint({ text }) {
  return <p className="text-sm leading-6 text-slate-500">{text}</p>;
}

function EducationView({ entry }) {
  return (
    <div className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
      <h3 className="font-black text-slate-950">{entry.course || entry.level}</h3>
      <p className="mt-1 text-sm text-slate-600">{entry.institute || "Institute not added"}{entry.city ? `, ${entry.city}` : ""}</p>
      {entry.board ? <p className="mt-1 text-sm text-slate-500">Board: {entry.board}</p> : null}
      {entry.university ? <p className="mt-1 text-sm text-slate-500">University: {entry.university}</p> : null}
      <p className="mt-1 text-xs font-semibold text-slate-400">{[entry.startYear, entry.endYear].filter(Boolean).join(" - ") || "Year not added"}</p>
    </div>
  );
}

function ProfileModal({ title, description, children, onClose, onSave, isSaving, hideFooter = false }) {
  const { t } = useLanguage();
  const titleId = useId();
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const isSavingRef = useRef(isSaving);

  useEffect(() => {
    onCloseRef.current = onClose;
    isSavingRef.current = isSaving;
  }, [isSaving, onClose]);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const previousPosition = document.body.style.position;
    const previousTop = document.body.style.top;
    const previousWidth = document.body.style.width;
    const scrollPosition = window.scrollY;
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollPosition}px`;
    document.body.style.width = "100%";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !isSavingRef.current) {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.position = previousPosition;
      document.body.style.top = previousTop;
      document.body.style.width = previousWidth;
      window.scrollTo(0, scrollPosition);
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[9999] flex h-[100dvh] items-end justify-center bg-slate-950/45 pt-3 backdrop-blur-sm md:items-center md:p-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[calc(100dvh-env(safe-area-inset-top))] w-full max-w-2xl flex-col overflow-hidden rounded-t-[24px] border border-orange-100 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.25)] md:max-h-[94dvh] md:rounded-[30px]"
      >
        <div className="relative shrink-0 overflow-hidden border-b border-orange-100 bg-gradient-to-br from-orange-50 via-white to-amber-50 px-4 py-4 sm:px-5 sm:py-5 md:px-6">
          <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-orange-200/30 blur-2xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#F97316]">{t("candidateProfile")}</p>
              <h2 id={titleId} className="mt-1 text-xl font-black tracking-tight text-slate-950 sm:text-2xl">{title}</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">{description}</p>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-orange-100 bg-white text-slate-500 shadow-sm transition hover:bg-orange-50 hover:text-[#F97316]"
              aria-label={t("closeProfileForm")}
            >
              <X size={20} />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overscroll-contain overflow-y-auto bg-[#FFFCFA] px-4 py-4 sm:px-5 sm:py-5 md:px-6">{children}</div>
        {!hideFooter ? (
          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-orange-100 bg-white px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:justify-end sm:px-5 md:px-6">
            <button type="button" onClick={onClose} disabled={isSaving} className="h-12 rounded-2xl border border-slate-200 bg-white px-6 text-sm font-black text-slate-600 transition hover:bg-slate-50 disabled:opacity-60">{t("cancel")}</button>
            <button type="button" onClick={onSave} disabled={isSaving} className="h-12 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] px-7 text-sm font-black text-white shadow-lg shadow-orange-100 transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60">{isSaving ? t("saving") : t("saveChanges")}</button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function modalDescription(section, t) {
  return {
    basic: t("basicDetailsHelp"),
    preferences: t("careerPreferencesHelp"),
    skills: t("keySkillsHelp"),
    experience: t("workExperienceHelp"),
    education: t("educationHelp"),
    languages: t("languagesCertificationsHelp"),
    summary: t("profileSummaryHelp"),
  }[section] || t("profileDetailsHelp");
}

function FormGrid({ children }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

function Field({ label, value, onChange, placeholder, type = "text", options, suggestions, textarea = false, readOnly = false, min, max, step, inputMode }) {
  const inputRef = useRef(null);
  const listId = suggestions?.length ? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : undefined;
  const resolvedPlaceholder = placeholder || getFieldPlaceholder(label, type);
  const inputClass = "mt-2 h-12 w-full rounded-2xl border border-orange-100 bg-white px-4 text-sm font-bold text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-orange-200 focus:border-[#F97316] focus:ring-4 focus:ring-orange-100 read-only:bg-slate-50 read-only:text-slate-400";
  const dateInputClass = type === "date" ? `${inputClass} cursor-pointer pr-12 [color-scheme:light]` : inputClass;
  const openNativeDatePicker = () => {
    if (type !== "date" || readOnly) return;
    try {
      inputRef.current?.showPicker?.();
    } catch {
      inputRef.current?.focus?.();
    }
  };

  return (
    <label className={textarea ? "block sm:col-span-2" : "block"}>
      <span className="text-sm font-black text-slate-900">{label}</span>
      {options ? (
        <select value={value || ""} onChange={(event) => onChange(event.target.value)} className={inputClass} disabled={readOnly}>
          <option value="">{resolvedPlaceholder}</option>
          {options.map((option) => <option key={option.value || option} value={option.value || option}>{option.label || option}</option>)}
        </select>
      ) : textarea ? (
        <textarea value={value || ""} onChange={(event) => onChange(event.target.value)} placeholder={resolvedPlaceholder} rows={5} className="mt-2 w-full rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-orange-200 focus:border-[#F97316] focus:ring-4 focus:ring-orange-100" />
      ) : (
        <>
          <div className={type === "date" ? "relative" : ""}>
            <input
              ref={inputRef}
              type={type}
              min={min}
              max={max}
              step={step}
              inputMode={inputMode}
              value={value || ""}
              onChange={(event) => onChange(event.target.value)}
              onClick={openNativeDatePicker}
              onFocus={openNativeDatePicker}
              placeholder={resolvedPlaceholder}
              list={listId}
              readOnly={readOnly}
              className={dateInputClass}
            />
            {type === "date" ? (
              <button
                type="button"
                onClick={openNativeDatePicker}
                className="absolute right-3 top-[1.05rem] grid h-9 w-9 place-items-center rounded-xl bg-orange-50 text-[#F97316] transition hover:bg-orange-100"
                aria-label={`Open ${label} calendar`}
                tabIndex={-1}
              >
                <CalendarDays size={18} />
              </button>
            ) : null}
          </div>
          {listId ? <datalist id={listId}>{suggestions.map((item) => <option key={item} value={item} />)}</datalist> : null}
        </>
      )}
      <p className="mt-1.5 text-xs font-medium text-slate-400">{getFieldHelp(label, type, readOnly)}</p>
    </label>
  );
}

function getFieldPlaceholder(label, type) {
  if (type === "date") return "Select date";
  const placeholders = {
    "Full name": "Enter your full name",
    Email: "Verified email address",
    "Mobile number": "Verified mobile number",
    Country: "Select country",
    "Current city": "Start typing your city",
    Gender: "Select gender",
    Birthday: "Select birthday",
    "Preferred role": "Example: Executive Chef, Sous Chef, Commis Chef",
    "Preferred location": "Start typing preferred city",
    "Job type": "Select job type",
    "Expected salary": "Choose salary from dropdown",
    Availability: "Select availability",
    "Notice period": "Example: Immediate / 30 days",
    "Available from": "Select joining date",
    "Preferred shift": "Select preferred shift",
    "Add skill": "Example: Dishwashing, Stewarding, Food Packing",
    "Designation / title": "Example: Executive Chef, Sous Chef, Commis Chef",
    "Total experience": "Select experience",
    "Company / outlet": "Example: Sunrise Kitchens",
    "Work city": "Start typing work city",
    "Start date": "Select start date",
    "End date": "Select end date or leave blank",
    "Work description": "Mention responsibilities, section handled, team size and achievements",
    Type: "Select education type",
    Course: "Example: Diploma in Culinary Arts",
    Institute: "Enter institute name",
    City: "Enter city",
    "Start year": "Select start year",
    "End year": "Select end year",
    Languages: "Example: Hindi, English",
    "English level": "Select English level",
    Certificates: "Example: FSSAI, Food Safety",
    "Profile summary": "Write 3-4 lines about your kitchen, service or hospitality experience",
  };
  return placeholders[label] || `Enter ${label.toLowerCase()}`;
}

function getFieldHelp(label, type, readOnly) {
  if (readOnly) return "This is verified from your account and cannot be edited here.";
  if (type === "date") return "Use the calendar picker for correct date format.";
  if (["Current city", "Preferred location", "Work city"].includes(label)) return "Suggestions change according to selected country.";
  if (label === "Expected salary") return "Choose monthly or yearly salary. No typing needed.";
  if (label === "Total experience") return "Choose Fresher or years of experience from 0 to 100.";
  return " ";
}

function FormIntro({ icon: Icon, title, text }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
        <Icon size={20} />
      </div>
      <div>
        <h3 className="text-sm font-black text-slate-950">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-slate-500">{text}</p>
      </div>
    </div>
  );
}
function BasicForm({ formData, updateField, cityOptions, countrySelectOptions, updateSuggestions, authUser }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-5">
      <FormIntro icon={UserRound} title={t("personalIdentity")} text={t("personalIdentityText")} />
      <FormGrid>
      <Field label={t("fullName")} value={formData.name} onChange={(value) => updateField("name", value)} />
      <div><Field label={t("email")} value={formData.email} onChange={() => {}} readOnly /><EmailVerificationControl email={formData.email} isVerified={Boolean(authUser?.emailOtpVerified)} /></div>
      <Field label={t("mobileNumber")} value={formData.phone} onChange={() => {}} readOnly />
      <Field label={t("country")} value={formData.country} options={countrySelectOptions} onChange={(value) => { updateField("country", value); updateField("city", ""); updateSuggestions("city", "", { country: value }); }} />
      <Field label={t("currentCity")} value={formData.city} suggestions={cityOptions} onChange={(value) => { updateField("city", value); updateSuggestions("city", value, { country: formData.country }); }} />
      <Field label={t("gender")} value={formData.gender} options={[{ label: t("male"), value: "male" }, { label: t("female"), value: "female" }, { label: t("other"), value: "other" }, { label: t("preferNotToSay"), value: "prefer_not_to_say" }]} onChange={(value) => updateField("gender", value)} />
      <Field label={t("birthday")} type="date" value={formData.dateOfBirth} onChange={(value) => updateField("dateOfBirth", value)} />
      </FormGrid>
    </div>
  );
}

function PreferencesForm({ formData, updateField, cityOptions, roleOptions, updateSuggestions }) {
  const { t } = useLanguage();
  const opportunityOptions = [
    { label: t("internship"), value: "internship" },
    { label: t("fullTime"), value: "full_time" },
    { label: t("partTime"), value: "part_time" },
  ];
  const toggleOpportunity = (value) => {
    const current = formData.jobTypes || [formData.jobType].filter(Boolean);
    const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
    updateField("jobTypes", next);
    updateField("jobType", next[0] || "");
  };
  return (
    <div className="space-y-5">
      <FormIntro icon={BriefcaseBusiness} title={t("careerMatching")} text={t("careerMatchingText")} />
      <FormGrid>
      <Field label={t("preferredRole")} value={formData.preferredRole} suggestions={roleOptions} onChange={(value) => { updateField("preferredRole", value); updateSuggestions("job_role", value); }} />
      <Field label={t("preferredLocation")} value={formData.preferredLocation} suggestions={cityOptions} onChange={(value) => { updateField("preferredLocation", value); updateSuggestions("city", value, { country: formData.country }); }} />
      <fieldset className="md:col-span-2 rounded-2xl border border-orange-100 bg-white p-4">
        <legend className="px-1 text-sm font-black text-slate-900">{t("whatAreYouLookingFor")}</legend>
        <p className="mt-1 text-xs leading-5 text-slate-500">{t("opportunityPreferenceHelp")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {opportunityOptions.map((option) => {
            const selected = (formData.jobTypes || []).includes(option.value);
            return <button key={option.value} type="button" onClick={() => toggleOpportunity(option.value)} aria-pressed={selected} className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-semibold transition ${selected ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-200 bg-white text-slate-700 hover:border-orange-300"}`}>{option.label}</button>;
          })}
        </div>
      </fieldset>
      <SalaryRangeField label={t("expectedSalary")} minValue={formData.expectedSalaryMin} maxValue={formData.expectedSalaryMax} period={formData.salaryPeriod} onMinChange={(value) => updateField("expectedSalaryMin", value)} onMaxChange={(value) => updateField("expectedSalaryMax", value)} onPeriodChange={(value) => { updateField("salaryPeriod", value); updateField("expectedSalaryMin", ""); updateField("expectedSalaryMax", ""); }} />
      <Field label={t("availability")} value={formData.availabilityStatus} options={[{ label: t("activelyLooking"), value: "actively_looking" }, { label: t("openToOffers"), value: "open_to_offers" }, { label: t("notLooking"), value: "not_looking" }]} onChange={(value) => updateField("availabilityStatus", value)} />
      <NoticePeriodField value={formData.noticePeriod} onChange={(value) => updateField("noticePeriod", value)} />
      <Field label={t("availableFrom")} type="date" value={formData.availableFrom} onChange={(value) => updateField("availableFrom", value)} />
      <Field label={t("preferredShift")} value={formData.preferredShift} options={[{ label: t("morning"), value: "morning" }, { label: t("evening"), value: "evening" }, { label: t("night"), value: "night" }, { label: t("rotational"), value: "rotational" }, { label: t("splitShift"), value: "split" }]} onChange={(value) => updateField("preferredShift", value)} />
      <RelocationPreferenceField
        openToRelocate={formData.openToRelocate}
        openToLiveIn={formData.openToLiveIn}
        onRelocateChange={(value) => updateField("openToRelocate", value)}
        onLiveInChange={(value) => updateField("openToLiveIn", value)}
      />
      </FormGrid>
    </div>
  );
}

function NoticePeriodField({ value, onChange }) {
  const { t } = useLanguage();
  const isImmediate = String(value || "").toLowerCase() === "immediate";
  return (
    <div className="rounded-2xl border border-orange-100 bg-white p-4">
      <p className="text-sm font-black text-slate-900">{t("noticePeriod")}</p>
      <div className="mt-3 flex items-end gap-3">
        <div className="flex-1">
          <Field
            label={t("noticePeriodDays")}
            type="number"
            min="0"
            max="365"
            step="1"
            inputMode="numeric"
            value={isImmediate ? "" : noticePeriodDaysValue(value)}
            onChange={(days) => onChange(days ? `${days} days` : "")}
          />
        </div>
        <button
          type="button"
          onClick={() => onChange(isImmediate ? "" : "Immediate")}
          className={`mb-0 h-12 rounded-xl border px-4 text-sm font-black transition ${isImmediate ? "border-[#F97316] bg-orange-50 text-[#F97316]" : "border-slate-200 bg-white text-slate-600"}`}
          aria-pressed={isImmediate}
        >
          {t("immediate")}
        </button>
      </div>
    </div>
  );
}

function RelocationPreferenceField({ openToRelocate, openToLiveIn, onRelocateChange, onLiveInChange }) {
  const { t } = useLanguage();
  const options = [
    {
      title: t("openToRelocate"),
      description: t("openToRelocateText"),
      checked: openToRelocate,
      onChange: onRelocateChange,
    },
    {
      title: t("openToLiveIn"),
      description: t("openToLiveInText"),
      checked: openToLiveIn,
      onChange: onLiveInChange,
    },
  ];

  return (
    <div className="rounded-2xl border border-orange-100 bg-orange-50/40 p-4 sm:col-span-2">
      <div className="mb-3">
        <p className="text-sm font-black text-slate-950">{t("relocationStay")}</p>
        <p className="mt-1 text-xs font-semibold text-slate-500">{t("relocationStayText")}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <button
            key={option.title}
            type="button"
            onClick={() => option.onChange(!option.checked)}
            className={`flex items-start gap-3 rounded-2xl border bg-white p-4 text-left transition ${
              option.checked
                ? "border-[#F97316] shadow-sm shadow-orange-100"
                : "border-slate-100 hover:border-orange-200 hover:bg-orange-50/50"
            }`}
            aria-pressed={option.checked}
          >
            <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${option.checked ? "border-[#F97316] bg-[#F97316] text-white" : "border-slate-300 text-transparent"}`}>
              <Check size={13} />
            </span>
            <span>
              <span className="block text-sm font-black text-slate-900">{option.title}</span>
              <span className="mt-1 block text-xs font-semibold leading-5 text-slate-500">{option.description}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function SalaryRangeField({ label, minValue, maxValue, period, onMinChange, onMaxChange, onPeriodChange }) {
  const { t } = useLanguage();

  return (
    <div className="rounded-2xl border border-orange-100 bg-orange-50/40 p-4 sm:col-span-2">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-black text-slate-950">{label}</p>
          <p className="mt-1 text-xs font-semibold text-slate-500">{t("cleanSalaryRange")}</p>
        </div>
        <select value={period} onChange={(event) => onPeriodChange(event.target.value)} className="h-10 rounded-xl border border-orange-100 bg-white px-3 text-sm font-bold text-slate-700 outline-none focus:border-[#F97316] focus:ring-2 focus:ring-orange-100">
          {salaryPeriodOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("minimumSalary")} type="number" min="0" max="12000000" step="1" inputMode="numeric" value={minValue} onChange={onMinChange} />
        <Field label={t("maximumSalary")} type="number" min="0" max="12000000" step="1" inputMode="numeric" value={maxValue} onChange={onMaxChange} />
      </div>
      <p className="mt-3 rounded-xl bg-white px-3 py-2 text-sm font-black text-[#F97316]">
        {t("selected")}: {formatSalaryRange(minValue, maxValue, period)}
      </p>
    </div>
  );
}

function SalaryAmountField({ label, value, period, onChange, onPeriodChange }) {
  const { t } = useLanguage();

  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:col-span-2">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-black text-slate-950">{label}</p>
          <p className="mt-1 text-xs font-semibold text-slate-500">{t("salaryAmountText")}</p>
        </div>
        <select value={period} onChange={(event) => onPeriodChange(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 outline-none focus:border-[#F97316] focus:ring-2 focus:ring-orange-100">
          {salaryPeriodOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      <Field label={t("salaryAmount")} type="number" min="0" max="12000000" step="1" inputMode="numeric" value={value} onChange={onChange} />
      <p className="mt-3 text-xs font-bold text-slate-500">{t("selected")}: {formatSalaryAmount(value, period)}</p>
    </div>
  );
}

function SkillsForm({ formData, skillInput, setSkillInput, skillOptions, updateSuggestions, addSkill, removeSkill }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-5">
      <FormIntro icon={Sparkles} title={t("searchableSkills")} text={t("searchableSkillsText")} />
      <div className="flex gap-2">
        <div className="flex-1"><Field label={t("addSkill")} value={skillInput} suggestions={skillOptions} onChange={(value) => { setSkillInput(value); updateSuggestions("skill", value); }} /></div>
        <button type="button" onClick={addSkill} className="mt-7 h-12 rounded-xl bg-[#F97316] px-5 text-sm font-black text-white">{t("add")}</button>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {formData.skills.map((skill) => (
          <span key={skill} className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-sm font-bold text-slate-700">
            {skill}
            <button
              type="button"
              onClick={() => removeSkill(skill)}
              aria-label={t("removeSkill", { skill })}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

function ExperienceForm({ formData, updateField, cityOptions, roleOptions, companyOptions, updateSuggestions }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-5">
      <FormIntro icon={BriefcaseBusiness} title={t("workHistory")} text={t("workHistoryText")} />
      <FormGrid>
      <Field label={t("designationTitle")} value={formData.currentRole} suggestions={roleOptions} onChange={(value) => { updateField("currentRole", value); updateSuggestions("job_role", value); }} />
      <Field label={t("totalExperienceYears")} type="number" min="0" max="100" step="0.1" inputMode="decimal" value={experienceYearsValue(formData.experience)} onChange={(value) => updateField("experience", value ? `${value} Years` : "Fresher")} />
      <SalaryAmountField label={t("currentSalary")} value={formData.currentSalary} period={formData.currentSalaryPeriod} onChange={(value) => updateField("currentSalary", value)} onPeriodChange={(value) => { updateField("currentSalaryPeriod", value); updateField("currentSalary", ""); }} />
      <Field label={t("companyOutlet")} value={formData.currentCompany} suggestions={companyOptions} onChange={(value) => { updateField("currentCompany", value); updateSuggestions("company", value, { country: formData.country, city: formData.experienceCity || formData.city }); }} />
      <Field label={t("reportingTo")} value={formData.reportingTo} onChange={(value) => updateField("reportingTo", value)} />
      <Field label={t("workCity")} value={formData.experienceCity} suggestions={cityOptions} onChange={(value) => { updateField("experienceCity", value); updateSuggestions("city", value, { country: formData.country }); }} />
      <Field label={t("startDate")} type="date" value={formData.experienceStartDate} onChange={(value) => updateField("experienceStartDate", value)} />
      <Field label={t("endDate")} type="date" value={formData.experienceEndDate} onChange={(value) => updateField("experienceEndDate", value)} />
      <Field label={t("workDescription")} textarea value={formData.experienceDescription} placeholder={t("workDescriptionPlaceholder")} onChange={(value) => updateField("experienceDescription", value)} />
      </FormGrid>
    </div>
  );
}

function EducationForm({ formData, cityOptions, instituteOptions, updateSuggestions, addEducationEntry, updateEducationEntry, removeEducationEntry }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-5">
      <FormIntro icon={GraduationCap} title={t("educationTraining")} text={t("educationTrainingText")} />
      {formData.educationEntries.map((entry, index) => (
        <div key={entry.id} className="rounded-2xl border border-slate-100 p-4">
          <div className="mb-4 flex justify-between">
            <p className="font-black">{t("educationEntry", { number: index + 1 })}</p>
            <button
              type="button"
              onClick={() => removeEducationEntry(entry.id)}
              className="text-red-500"
              aria-label={t("deleteEducation", { number: index + 1 })}
            >
              <Trash2 size={17} aria-hidden="true" />
            </button>
          </div>
          <FormGrid>
            <Field label={t("educationType")} value={entry.level} options={["10th", "12th", "diploma", "degree", "post_graduate", "certification", "other"]} onChange={(value) => updateEducationEntry(entry.id, "level", value)} />
            <Field label={t("course")} value={entry.course} onChange={(value) => updateEducationEntry(entry.id, "course", value)} />
            <Field label={t("educationBoard")} value={entry.board} onChange={(value) => updateEducationEntry(entry.id, "board", value)} />
            <Field label={t("courseUniversity")} value={entry.university} onChange={(value) => updateEducationEntry(entry.id, "university", value)} />
            <Field label={t("institute")} value={entry.institute} suggestions={instituteOptions} onChange={(value) => { updateEducationEntry(entry.id, "institute", value); updateSuggestions("institute", value, { country: formData.country, city: entry.city || formData.city }); }} />
            <Field label={t("city")} value={entry.city} suggestions={cityOptions} onChange={(value) => { updateEducationEntry(entry.id, "city", value); updateSuggestions("city", value, { country: formData.country }); }} />
            <Field label={t("startYear")} value={entry.startYear} options={yearOptions} onChange={(value) => updateEducationEntry(entry.id, "startYear", value)} />
            <Field label={t("endYear")} value={entry.endYear} options={yearOptions} onChange={(value) => updateEducationEntry(entry.id, "endYear", value)} />
          </FormGrid>
        </div>
      ))}
      <button type="button" onClick={addEducationEntry} className="h-12 w-full rounded-2xl border border-dashed border-orange-200 text-sm font-black text-[#F97316]">
        <Plus size={16} className="mr-1 inline" />{t("addEducation")}
      </button>
    </div>
  );
}

function LanguagesForm({ formData, updateField, addLanguageEntry, updateLanguageEntry, removeLanguageEntry }) {
  const { t } = useLanguage();
  const fluencyOptions = ["basic", "conversational", "professional", "fluent", "native"].map((level) => ({
    label: t(level),
    value: level,
  }));
  return (
    <div className="space-y-5">
      <FormIntro icon={Languages} title={t("communicationSpecialization")} text={t("languagesCertifications")} />
      <div className="space-y-3">
        {formData.languageEntries.map((entry, index) => (
          <div key={entry.id} className="grid gap-3 rounded-2xl border border-orange-100 bg-white p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Field label={`${t("languageName")} ${index + 1}`} value={entry.name} suggestions={languageSuggestions} onChange={(value) => updateLanguageEntry(entry.id, "name", value)} />
            <Field label={t("fluencyLevel")} value={entry.level} options={fluencyOptions} onChange={(value) => updateLanguageEntry(entry.id, "level", value)} />
            <button type="button" onClick={() => removeLanguageEntry(entry.id)} className="grid h-12 w-12 place-items-center rounded-xl border border-red-100 text-red-500 hover:bg-red-50" aria-label={t("removeLanguage", { number: index + 1 })}>
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        <button type="button" onClick={addLanguageEntry} className="h-12 w-full rounded-2xl border border-dashed border-orange-200 text-sm font-black text-[#F97316]">
          <Plus size={16} className="mr-1 inline" />{t("addLanguage")}
        </button>
      </div>
      <FormGrid>
      <Field label={t("certificates")} value={formData.certificatesText} onChange={(value) => updateField("certificatesText", value)} />
      </FormGrid>
    </div>
  );
}

function SummaryForm({ formData, updateField, onSave, isSaving }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-5">
      <FormIntro icon={FileText} title={t("recruiterSummary")} text={t("recruiterSummaryText")} />
      <Field label={t("profileSummary")} textarea value={formData.bio} placeholder={t("profileSummaryPlaceholder")} onChange={(value) => updateField("bio", value)} />
      <button type="button" onClick={onSave} disabled={isSaving} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] px-7 text-sm font-black text-white shadow-lg shadow-orange-100 disabled:opacity-60">
        {isSaving && <Loader2 size={17} className="animate-spin" />}
        {isSaving ? t("saving") : t("saveChanges")}
      </button>
    </div>
  );
}

function labelJobType(value) {
  return { full_time: "Full Time", part_time: "Part Time", internship: "Internship", contract: "Contract", freelance: "Freelance", temporary: "Temporary" }[value] || value || "Not added";
}

function labelAvailability(value) {
  return { actively_looking: "Actively looking", open_to_offers: "Open to offers", not_looking: "Not looking" }[value] || "Not added";
}




