"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  Check,
  FileText,
  GraduationCap,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { apiFetch, apiPath } from "@/lib/apiClient";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { logout, updateAuthUser } from "@/redux/slices/authSlice";

const profileItems = [
  { label: "Basic Details", done: true },
  { label: "Job Preferences", done: true },
  { label: "Skills", done: true },
  { label: "Experience", done: false },
  { label: "Education", done: false },
  { label: "Resume", done: false },
];

const roleSuggestions = [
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
];

const locationSuggestions = [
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
];

const departmentSuggestions = [
  "Kitchen Operations",
  "Bakery & Pastry",
  "F&B Service",
  "Housekeeping",
  "Front Office",
  "Restaurant Management",
  "Hotel Operations",
];

const cuisineSuggestions = [
  "Indian",
  "Tandoor",
  "Continental",
  "Chinese",
  "Bakery",
  "Pastry",
  "South Indian",
  "Italian",
  "Food Safety",
];

const workplaceSuggestions = [
  "Hotel",
  "Restaurant",
  "Cloud Kitchen",
  "Cafe",
  "Bakery",
  "Resort",
  "Catering",
];

const defaultProfile = {
  name: "",
  email: "",
  phone: "",
  city: "",
  dateOfBirth: "",
  avatar: "",
  preferredRole: "",
  preferredLocation: "",
  expectedSalary: "",
  jobType: "",
  availabilityStatus: "actively_looking",
  noticePeriod: "",
  availableFrom: "",
  preferredShift: "",
  department: "",
  cuisineSpecialization: "",
  preferredWorkplace: "",
  currentSalary: "",
  openToRelocate: false,
  openToLiveIn: false,
  languagesText: "",
  englishLevel: "",
  certificatesText: "",
  currentRole: "",
  currentCompany: "",
  experienceStartDate: "",
  experienceEndDate: "",
  experienceDescription: "",
  experience: "",
  education: "",
  educationEntries: [],
  skills: [],
};

const normalizeJobType = (jobType = "") => {
  const normalized = String(jobType).toLowerCase().replace(/[\s-]+/g, "_");
  const allowedTypes = ["full_time", "part_time", "internship", "contract", "temporary"];

  return allowedTypes.includes(normalized) ? normalized : "full_time";
};

const parseExperienceMonths = (experience = "") => {
  const value = String(experience).match(/\d+/)?.[0];
  if (!value) return 0;

  return Number(value) * 12;
};

const createEducationEntry = () => ({
  id: `education-${Date.now()}`,
  level: "certification",
  course: "",
  institute: "",
  city: "",
  startYear: "",
  endYear: "",
});


const normalizeAvatarUrl = (value = "") => {
  const avatar = String(value || "").trim();
  if (!avatar) return "";
  if (/googleusercontent\.com/i.test(avatar)) return "";
  if (avatar.startsWith("blob:") || avatar.startsWith("data:") || avatar.startsWith("http")) {
    return avatar;
  }
  if (avatar.startsWith("/api/proxy/")) {
    return avatar;
  }
  if (avatar.startsWith("/api/v1/")) {
    return apiPath(avatar.replace(/^\/api\/v1\/?/, ""));
  }
  if (avatar.startsWith("/candidate/avatar")) {
    return apiPath(avatar);
  }
  return avatar;
};
const formatExperienceMonths = (months = 0) => {
  const total = Number(months) || 0;
  if (total <= 0) return "Fresher";
  const years = Math.floor(total / 12);
  const remainingMonths = total % 12;
  return [
    years ? years + " " + (years === 1 ? "Year" : "Years") : "",
    remainingMonths
      ? remainingMonths + " " + (remainingMonths === 1 ? "Month" : "Months")
      : "",
  ]
    .filter(Boolean)
    .join(" ");
};

const formatSalaryPreference = (preferences = {}) => {
  const min = Number(preferences.expectedSalaryMin) || 0;
  const max = Number(preferences.expectedSalaryMax) || 0;
  const period = preferences.salaryPeriod === "yearly" ? "year" : "month";

  if (!min && !max) return "";
  if (min && max) {
    return "Rs. " + min.toLocaleString("en-IN") + " - " + max.toLocaleString("en-IN") + "/" + period;
  }
  return "Rs. " + (min || max).toLocaleString("en-IN") + "/" + period;
};

const parseSalaryAmount = (value = "", label = "salary") => {
  const raw = String(value || "").trim();
  if (!raw) return undefined;
  if (/[<>]|https?:\/\/|www\./i.test(raw)) {
    throw new Error(`Enter a valid ${label} amount.`);
  }

  const normalized = raw.replace(/,/g, "").toLowerCase();
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) throw new Error(`Enter a valid ${label} amount.`);

  let amount = Number(match[0]);
  if (/\blpa\b|\blakh\b|\blac\b/.test(normalized)) amount *= 100000;
  else if (/\bk\b/.test(normalized)) amount *= 1000;

  amount = Math.round(amount);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error(`Enter a valid ${label} amount.`);
  }
  if (amount > 12000000) {
    throw new Error(`${label} looks too high. Please enter a realistic amount.`);
  }

  return amount;
};

const parseSalaryPreference = (value = "") => {
  const raw = String(value || "").trim();
  if (!raw) {
    return {
      expectedSalaryMin: undefined,
      expectedSalaryMax: undefined,
      salaryPeriod: "monthly",
    };
  }

  if (/[<>]|https?:\/\/|www\./i.test(raw)) {
    throw new Error("Enter salary amount only. Links or HTML are not allowed.");
  }

  const normalized = raw.replace(/,/g, "").toLowerCase();
  const numbers =
    normalized.match(/\d+(?:\.\d+)?/g)?.map((item) => {
      let amount = Number(item);
      if (/\blpa\b|\blakh\b|\blac\b/.test(normalized)) amount *= 100000;
      else if (/\bk\b/.test(normalized)) amount *= 1000;
      return Math.round(amount);
    }) || [];
  const hasYearly = /year|lpa|annual/i.test(raw);
  const min = numbers[0];
  const max = numbers[1] || numbers[0];

  if (!min || !Number.isFinite(min) || min < 0) {
    throw new Error("Enter a valid expected salary amount.");
  }
  if (max > 12000000) {
    throw new Error("Expected salary looks too high. Please enter a realistic amount.");
  }
  if (max < min) {
    throw new Error("Maximum expected salary must be higher than minimum expected salary.");
  }

  return {
    expectedSalaryMin: min,
    expectedSalaryMax: max,
    salaryPeriod: hasYearly ? "yearly" : "monthly",
  };
};


const splitList = (value = "") =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const joinList = (items = []) => (Array.isArray(items) ? items.join(", ") : "");

const formatDateInput = (value) => (value ? String(value).slice(0, 10) : "");
const mapCandidateToForm = (candidate, authUser) => {
  const account = candidate?.user || authUser || {};
  const preferences = candidate?.jobPreferences || {};
  const educationEntries =
    Array.isArray(candidate?.education) && candidate.education.length
      ? candidate.education.map((item, index) => ({
          id: item._id || "education-" + index,
          level: item.level || "other",
          course: item.course || "",
          institute: item.institute || "",
          city: item.city || "",
          startYear: item.startYear ? String(item.startYear) : "",
          endYear: item.endYear ? String(item.endYear) : "",
        }))
      : defaultProfile.educationEntries;
  const experienceEntries = Array.isArray(candidate?.experience)
    ? candidate.experience
    : [];
  const firstExperience = experienceEntries[0] || {};

  return {
    ...defaultProfile,
    name: account.name || authUser?.name || "",
    email: account.email || authUser?.email || "",
    phone: account.phone || authUser?.phone || "",
    city: candidate?.currentCity || authUser?.city || authUser?.location || "",
    dateOfBirth: candidate?.dateOfBirth
      ? String(candidate.dateOfBirth).slice(0, 10)
      : "",
    avatar: normalizeAvatarUrl(account.avatar || authUser?.avatar || ""),
    preferredRole: preferences.preferredRoles?.[0] || "",
    preferredLocation: preferences.preferredLocations?.[0] || "",
    expectedSalary: formatSalaryPreference(preferences),
    jobType: preferences.jobTypes?.[0] || defaultProfile.jobType,
    availabilityStatus: preferences.availabilityStatus || defaultProfile.availabilityStatus,
    noticePeriod: preferences.noticePeriod || "",
    availableFrom: formatDateInput(preferences.availableFrom),
    preferredShift: preferences.shiftTypes?.[0] || defaultProfile.preferredShift,
    department: joinList(candidate?.hospitalityDepartments),
    cuisineSpecialization: joinList(candidate?.cuisineSpecializations),
    preferredWorkplace: joinList(preferences.preferredWorkplaces),
    currentSalary: preferences.currentSalary ? String(preferences.currentSalary) : "",
    openToRelocate: Boolean(preferences.willingToRelocate),
    openToLiveIn: Boolean(preferences.openToLiveIn),
    languagesText: joinList(candidate?.languages),
    englishLevel: candidate?.englishLevel || "",
    certificatesText: joinList(candidate?.certificates),
    currentRole: candidate?.headline || firstExperience.title || "",
    currentCompany: firstExperience.company || "",
    experienceStartDate: formatDateInput(firstExperience.startDate),
    experienceEndDate: formatDateInput(firstExperience.endDate),
    experienceDescription: firstExperience.description || "",
    experience: formatExperienceMonths(candidate?.totalExperienceMonths),
    education: educationEntries[0]?.course || "",
    educationEntries,
    experienceEntries,
    skills: Array.isArray(candidate?.skills) && candidate.skills.length
      ? candidate.skills
      : [],
    profileCompletion: Number(candidate?.profileCompletion) || 0,
    resume: candidate?.resume || null,
  };
};

const buildProfileChecklist = (data) => [
  { label: "Basic Details", done: Boolean(data.name && data.city) },
  {
    label: "Job Preferences",
    done: Boolean(data.preferredRole || data.preferredLocation || data.jobType),
  },
  { label: "Skills", done: Boolean(data.skills?.length) },
  {
    label: "Experience",
    done: Boolean(
      parseExperienceMonths(data.experience) ||
        data.currentRole ||
        data.experienceEntries?.length
    ),
  },
  {
    label: "Education",
    done: Boolean(
      data.educationEntries?.some((entry) => entry.course || entry.institute)
    ),
  },
  {
    label: "Resume",
    done: Boolean(
      data.resume?.originalName || data.resume?.url || data.resume?.signedUrl
    ),
  },
];

const normalizeEducationEntries = (entries = []) =>
  entries
    .filter((entry) => entry.course || entry.institute)
    .map((entry) => ({
      level: entry.level || "other",
      course: entry.course || "",
      institute: entry.institute || "",
      city: entry.city || "",
      startYear: entry.startYear ? Number(entry.startYear) : undefined,
      endYear: entry.endYear ? Number(entry.endYear) : undefined,
    }));

export default function CandidateProfilePage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { hasHydrated, user } = useAppSelector((state) => state.auth);
  const [isEditingBasic, setIsEditingBasic] = useState(false);
  const [isEditingPrefs, setIsEditingPrefs] = useState(false);
  const [isEditingSkills, setIsEditingSkills] = useState(false);
  const [isEditingExperience, setIsEditingExperience] = useState(false);
  const [isEditingEducation, setIsEditingEducation] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [formData, setFormData] = useState(defaultProfile);
  const avatarInputRef = useRef(null);
  const resumeInputRef = useRef(null);
  const cachedProfileAppliedRef = useRef(false);

  const isAuthReady = hasHydrated;
  const candidateAvatar = isAuthReady
    ? normalizeAvatarUrl(
        formData.avatar || user?.avatar
      )
    : null;
  const displayName = formData.name || user?.name || "Candidate";
  const displayRole = formData.currentRole || user?.headline || "Job seeker";
  const displayLocation =
    formData.city || user?.city || user?.location || formData.preferredLocation || "Location not added";

  useEffect(() => {
    if (!isAuthReady) return;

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

        if (!profileResponse.ok || !profileResult.success) {
          throw new Error(
            profileResult.message || "Unable to load candidate profile."
          );
        }

        const candidate = profileResult.data?.candidate || {};
        const resume = resumeResponse.ok
          ? resumeResult.data?.resume || null
          : null;
        const nextData = mapCandidateToForm({ ...candidate, resume }, user);

        if (!active) return;
        setFormData(nextData);

        const nextUser = {
          ...(user || {}),
          name: nextData.name,
          email: nextData.email,
          phone: nextData.phone,
          avatar: nextData.avatar,
          city: nextData.city,
          location: nextData.city,
          headline: nextData.currentRole,
          skills: nextData.skills,
          languages: splitList(nextData.languagesText),
          hospitalityDepartments: splitList(nextData.department),
          cuisineSpecializations: splitList(nextData.cuisineSpecialization),
          certificates: splitList(nextData.certificatesText),
          englishLevel: nextData.englishLevel || "",
          education: nextData.educationEntries,
        };
        dispatch(updateAuthUser(nextUser));
        localStorage.setItem("kitchenjobs_user", JSON.stringify(nextUser));
      } catch (requestError) {
        if (active) {
          setProfileError(
            hasCachedUser
              ? "Could not refresh profile. Showing saved profile data from this device."
              : requestError.message || "Unable to load candidate profile."
          );
        }
      } finally {
        if (active) setIsLoadingProfile(false);
      }
    };

    loadCandidateProfile();
  return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthReady]);

  const initials = useMemo(
    () =>
      displayName
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
    [displayName]
  );

  const persistProfile = async (nextData = formData) => {
    setProfileError("");
    setProfileMessage("");

    const salaryPreference = parseSalaryPreference(nextData.expectedSalary);
    const currentSalary = parseSalaryAmount(nextData.currentSalary, "current salary");

    setIsSavingProfile(true);

    try {
      const response = await apiFetch("/candidate/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: nextData.name,
          headline: nextData.currentRole,
          currentCity: nextData.city,
          dateOfBirth: nextData.dateOfBirth || null,
          totalExperienceMonths: parseExperienceMonths(nextData.experience),
          skills: nextData.skills,
          languages: splitList(nextData.languagesText),
          hospitalityDepartments: splitList(nextData.department),
          cuisineSpecializations: splitList(nextData.cuisineSpecialization),
          certificates: splitList(nextData.certificatesText),
          englishLevel: nextData.englishLevel || "",
          education: normalizeEducationEntries(nextData.educationEntries),
          experience: nextData.currentRole || nextData.currentCompany
            ? [
                {
                  title: nextData.currentRole,
                  company: nextData.currentCompany,
                  startDate: nextData.experienceStartDate || undefined,
                  endDate: nextData.experienceEndDate || undefined,
                  currentlyWorking: !nextData.experienceEndDate,
                  description: nextData.experienceDescription,
                },
              ]
            : [],
          jobPreferences: {
            preferredRoles: nextData.preferredRole
              ? [nextData.preferredRole]
              : [],
            preferredLocations: nextData.preferredLocation
              ? [nextData.preferredLocation]
              : [],
            jobTypes: [normalizeJobType(nextData.jobType)],
            shiftTypes: nextData.preferredShift ? [nextData.preferredShift] : [],
            preferredWorkplaces: splitList(nextData.preferredWorkplace),
            currentSalary,
            noticePeriod: nextData.noticePeriod || undefined,
            availableFrom: nextData.availableFrom || undefined,
            availabilityStatus: nextData.availabilityStatus || "actively_looking",
            willingToRelocate: Boolean(nextData.openToRelocate),
            openToLiveIn: Boolean(nextData.openToLiveIn),
            ...salaryPreference,
          },
        }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save profile changes.");
      }

      const candidate = result.data?.candidate;
      const savedData = candidate ? mapCandidateToForm(candidate, user) : nextData;
      setFormData((current) => ({
        ...savedData,
        resume: current.resume || savedData.resume,
      }));

      const nextUser = {
        ...(user || {}),
        name: savedData.name,
        email: savedData.email,
        phone: savedData.phone,
        city: savedData.city,
        location: savedData.city,
        avatar: savedData.avatar,
        headline: savedData.currentRole,
        skills: savedData.skills,
        education: savedData.educationEntries,
      };

      dispatch(updateAuthUser(nextUser));
      localStorage.setItem("kitchenjobs_user", JSON.stringify(nextUser));
      setProfileMessage("Profile updated successfully.");
      return savedData;
    } finally {
      setIsSavingProfile(false);
    }
  };

  const updateField = (field, value) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const handleSaveBasic = async () => {
    try {
      await persistProfile();
      setIsEditingBasic(false);
    } catch (error) {
      setProfileError(error.message || "Unable to save profile.");
    }
  };

  const handleSavePrefs = async () => {
    try {
      await persistProfile();
      setIsEditingPrefs(false);
    } catch (error) {
      setProfileError(error.message || "Unable to save preferences.");
    }
  };

  const handleSaveExperience = async () => {
    try {
      await persistProfile();
      setIsEditingExperience(false);
    } catch (error) {
      setProfileError(error.message || "Unable to save experience.");
    }
  };

  const handleSaveEducation = async () => {
    try {
      await persistProfile();
      setIsEditingEducation(false);
    } catch (error) {
      setProfileError(error.message || "Unable to save education.");
    }
  };

  const liveProfileItems = useMemo(() => buildProfileChecklist(formData), [formData]);
  const completion = Number(formData.profileCompletion) || 0;

  const addSkill = () => {
    const skill = skillInput.trim();
    if (!skill) return;

    const exists = formData.skills.some(
      (item) => item.toLowerCase() === skill.toLowerCase()
    );
    if (exists) {
      setSkillInput("");
      return;
    }

    const nextData = {
      ...formData,
      skills: [...formData.skills, skill],
    };

    setFormData(nextData);
    persistProfile(nextData).catch((error) => setProfileError(error.message || "Unable to save profile."));
    setSkillInput("");
  };

  const removeSkill = (skill) => {
    const nextData = {
      ...formData,
      skills: formData.skills.filter((item) => item !== skill),
    };

    setFormData(nextData);
    persistProfile(nextData).catch((error) => setProfileError(error.message || "Unable to save profile."));
  };

  const addEducationEntry = () => {
    setFormData((current) => ({
      ...current,
      educationEntries: [...current.educationEntries, createEducationEntry()],
    }));
    setIsEditingEducation(true);
  };

  const updateEducationEntry = (id, field, value) => {
    setFormData((current) => ({
      ...current,
      educationEntries: current.educationEntries.map((entry) =>
        entry.id === id ? { ...entry, [field]: value } : entry
      ),
    }));
  };

  const removeEducationEntry = (id) => {
    const nextEntries = formData.educationEntries.filter(
      (entry) => entry.id !== id
    );
    const nextData = {
      ...formData,
      educationEntries: nextEntries.length ? nextEntries : [createEducationEntry()],
    };

    setFormData(nextData);
    persistProfile(nextData).catch((error) => setProfileError(error.message || "Unable to save profile."));
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    setAvatarError("");

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setAvatarError("Only JPG, PNG or WEBP images are allowed.");
      return;
    }

    if (file.size > 300 * 1024) {
      setAvatarError("Profile image must be 300KB or less.");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const optimisticData = { ...formData, avatar: previewUrl };
    setFormData(optimisticData);
    setIsUploadingAvatar(true);

    try {
      const uploadData = new FormData();
      uploadData.append("avatar", file);

      const response = await apiFetch("/candidate/avatar/upload", {
        method: "POST",
        body: uploadData,
      });
      const result = await response.json();

      if (response.status === 401) {
        const error = new Error("Your session expired. Please login again.");
        error.code = "SESSION_EXPIRED";
        throw error;
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to upload profile image.");
      }

      const avatar = `${apiPath("/candidate/avatar")}?v=${Date.now()}`;
      const nextData = { ...formData, avatar };
      const nextUser = { ...(user || {}), avatar };

      setFormData(nextData);
      dispatch(updateAuthUser(nextUser));
      localStorage.setItem("kitchenjobs_user", JSON.stringify(nextUser));
    } catch (error) {
      setFormData((current) => ({
        ...current,
        avatar: normalizeAvatarUrl(user?.avatar || ""),
      }));
      setAvatarError(error.message || "Unable to upload profile image.");

      if (error.code === "SESSION_EXPIRED") {
        dispatch(logout());
        localStorage.removeItem("kitchenjobs_user");
        localStorage.removeItem("kitchenjobs_access_token");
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

    if (file.type !== "application/pdf") {
      setProfileError("Resume must be a PDF file.");
      return;
    }

    if (file.size > 1 * 1024 * 1024) {
      setProfileError("Resume must be 1MB or less.");
      return;
    }

    setIsUploadingResume(true);

    try {
      const uploadData = new FormData();
      uploadData.append("resume", file);

      const response = await apiFetch("/candidate/resume/upload", {
        method: "POST",
        body: uploadData,
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to upload resume.");
      }

      const resume = result.data?.resume || null;
      setFormData((current) => ({
        ...current,
        resume,
        profileCompletion:
          Number(result.data?.profileCompletion) ||
          Number(current.profileCompletion) ||
          0,
      }));
      setProfileMessage("Resume uploaded successfully.");
    } catch (error) {
      setProfileError(error.message || "Unable to upload resume.");
    } finally {
      setIsUploadingResume(false);
    }
  };
  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-[34px] border border-orange-100 bg-white shadow-sm">
        <div className="relative min-h-40 overflow-hidden bg-gradient-to-br from-orange-100 via-white to-amber-100 px-6 py-7 lg:px-8">
         
          <div className="absolute inset-0 " />
          <div className="absolute right-8 top-6 hidden rounded-full border border-orange-100 bg-white/85 px-4 py-2 text-xs font-bold text-[#F97316] shadow-sm backdrop-blur md:inline-flex">
            Candidate Profile
          </div>
          <div className="absolute -bottom-12 -right-10 h-40 w-40 rounded-full bg-orange-100/70 blur-2xl" />
          <div className="absolute -left-12 top-8 h-32 w-32 rounded-full bg-amber-100/70 blur-2xl" />
        </div>

        <div className="relative px-6 pb-7 lg:px-8">
          <div className="-mt-16 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[28px] border-4 border-white bg-gradient-to-br from-[#F97316] to-[#EA580C] text-2xl font-black text-white shadow-xl shadow-orange-100">
                {!isAuthReady ? (
                  <span className="block h-full w-full animate-pulse bg-white/20" />
                ) : candidateAvatar ? (
                  <Image
                    src={candidateAvatar}
                    alt={displayName}
                    fill
                    sizes="112px"
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <span className="grid h-full w-full place-items-center">
                    {initials || <UserRound size={38} />}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute bottom-2 right-2 grid h-9 w-9 place-items-center rounded-full bg-white text-[#F97316] shadow-lg transition hover:scale-105"
                  aria-label="Change profile image"
                >
                  {isUploadingAvatar ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-orange-200 border-t-[#F97316]" />
                  ) : (
                    <Camera size={18} />
                  )}
                </button>
              </div>

              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleAvatarChange}
              />

              <div className="pb-1">
                <h1 className=" text-3xl font-black tracking-tight text-[#111827]">
                  {isAuthReady ? (
                    displayName
                  ) : (
                    <span className="block h-8 w-48 animate-pulse rounded-full bg-orange-100" />
                  )}
                </h1>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#F97316]">
                    <BriefcaseBusiness size={14} />
                    {displayRole}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-50 px-3 py-1.5 text-xs font-bold text-gray-600">
                    <MapPin size={14} />
                    {displayLocation}
                  </span>
                  {formData.dateOfBirth && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                      <CalendarDays size={14} />
                      DOB added
                    </span>
                  )}
                </div>
                {avatarError && (
                  <p className="mt-2 text-xs font-semibold text-red-500">
                    {avatarError}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsEditingBasic(true);
                setIsEditingPrefs(true);
                setIsEditingSkills(true);
              }}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#F97316] px-6 text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:bg-orange-600"
            >
              <Pencil size={17} />
              Edit Profile
            </button>
          </div>
        </div>
      </section>

      {profileError && (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          {profileError}
        </div>
      )}
      {profileMessage && (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
          {profileMessage}
        </div>
      )}

      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="grid gap-8 lg:grid-cols-[1fr_320px] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-1.5 text-sm font-semibold text-[#F97316]">
              <Sparkles size={15} />
              Profile Strength
            </div>

            <h2 className="mt-4 text-2xl font-bold text-[#1F2937]">
              Complete your profile to get better job matches
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
              Add your skills, experience, education and resume to improve your
              visibility to hospitality recruiters.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {liveProfileItems.map((item) => (
                <div
                  key={item.label}
                  className={`rounded-2xl border p-4 ${
                    item.done
                      ? "border-emerald-100 bg-emerald-50"
                      : "border-orange-100 bg-orange-50"
                  }`}
                >
                  <p
                    className={`flex items-center gap-2 text-sm font-bold ${
                      item.done ? "text-emerald-700" : "text-[#F97316]"
                    }`}
                  >
                    {item.done ? <Check size={15} /> : <Plus size={15} />}
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[28px] border  bg-gradient-to-br from-orange-50 via-white to-white p-6">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-500">
                  Completion
                </p>
                <h3 className="mt-1 text-4xl font-bold text-[#1F2937]">
                  {completion}%
                </h3>
              </div>

              <ShieldCheck size={34} className="text-[#F97316]" />
            </div>

            <div className="mt-6 h-3 overflow-hidden rounded-full bg-orange-100">
              <div className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C]" style={{ width: completion + "%" }} />
            </div>

            <button type="button" onClick={() => resumeInputRef.current?.click()} disabled={isUploadingResume} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:opacity-60"><Upload size={17} />{isUploadingResume ? "Uploading..." : formData.resume?.originalName ? "Replace Resume" : "Upload Resume"}</button>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <EditableCard
            title="Basic Details"
            isEditing={isEditingBasic}
            onEdit={() => setIsEditingBasic(true)}
            onCancel={() => setIsEditingBasic(false)}
            onSave={handleSaveBasic}
            isSaving={isSavingProfile}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <EditableInfo
                label="Full Name"
                value={formData.name}
                editable={isEditingBasic}
                placeholder="Enter full name"
                onChange={(value) => updateField("name", value)}
              />
              <EditableInfo
                label="Email"
                value={formData.email}
                editable={false}
                placeholder="Enter email"
                type="email"
                onChange={(value) => updateField("email", value)}
              />
              <EditableInfo
                label="Phone"
                value={formData.phone}
                editable={false}
                placeholder="Enter phone number"
                onChange={(value) => updateField("phone", value)}
              />
              <EditableInfo
                label="Current City"
                value={formData.city}
                editable={isEditingBasic}
                placeholder="Enter current city"
                onChange={(value) => updateField("city", value)}
              />
              <EditableInfo
                label="Date of Birth"
                value={formData.dateOfBirth}
                editable={isEditingBasic}
                placeholder="Optional"
                type="date"
                onChange={(value) => updateField("dateOfBirth", value)}
              />
            </div>
          </EditableCard>

          <EditableCard
            title="Job Preferences"
            isEditing={isEditingPrefs}
            onEdit={() => setIsEditingPrefs(true)}
            onCancel={() => setIsEditingPrefs(false)}
            onSave={handleSavePrefs}
            isSaving={isSavingProfile}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <EditableInfo
                label="Preferred Role"
                value={formData.preferredRole}
                editable={isEditingPrefs}
                suggestions={roleSuggestions}
                onChange={(value) => updateField("preferredRole", value)}
              />
              <EditableInfo
                label="Preferred Location"
                value={formData.preferredLocation}
                editable={isEditingPrefs}
                suggestions={locationSuggestions}
                onChange={(value) => updateField("preferredLocation", value)}
              />
              <EditableInfo
                label="Expected Salary"
                value={formData.expectedSalary}
                editable={isEditingPrefs}
                onChange={(value) => updateField("expectedSalary", value)}
              />
              <EditableInfo
                label="Job Type"
                options={["Full Time", "Part Time", "Internship", "Contract"]}
                value={formData.jobType}
                editable={isEditingPrefs}
                onChange={(value) => updateField("jobType", value)}
              />
              <EditableInfo label="Availability" options={[{ label: "Actively looking", value: "actively_looking" }, { label: "Open to offers", value: "open_to_offers" }, { label: "Not looking", value: "not_looking" }]} value={formData.availabilityStatus} editable={isEditingPrefs} placeholder="actively_looking / open_to_offers / not_looking" onChange={(value) => updateField("availabilityStatus", value)} />
              <EditableInfo label="Notice Period" value={formData.noticePeriod} editable={isEditingPrefs} placeholder="Immediate / 15 days / 30 days" suggestions={["Immediate", "7 days", "15 days", "30 days", "45 days", "60 days"]} onChange={(value) => updateField("noticePeriod", value)} />
              <EditableInfo label="Available From" value={formData.availableFrom} editable={isEditingPrefs} type="date" onChange={(value) => updateField("availableFrom", value)} />
              <EditableInfo label="Preferred Shift" options={[{ label: "Morning", value: "morning" }, { label: "Evening", value: "evening" }, { label: "Night", value: "night" }, { label: "Rotational", value: "rotational" }, { label: "Split shift", value: "split" }]} value={formData.preferredShift} editable={isEditingPrefs} placeholder="morning / evening / night / rotational / split" onChange={(value) => updateField("preferredShift", value)} />
              <EditableInfo label="Department" value={formData.department} editable={isEditingPrefs} placeholder="Kitchen Operations, Bakery & Pastry" suggestions={departmentSuggestions} onChange={(value) => updateField("department", value)} />
              <EditableInfo label="Cuisine / Specialization" value={formData.cuisineSpecialization} editable={isEditingPrefs} placeholder="Indian, Tandoor, Bakery" suggestions={cuisineSuggestions} onChange={(value) => updateField("cuisineSpecialization", value)} />
              <EditableInfo label="Preferred Workplace" value={formData.preferredWorkplace} editable={isEditingPrefs} placeholder="Hotel, Restaurant, Cloud kitchen" suggestions={workplaceSuggestions} onChange={(value) => updateField("preferredWorkplace", value)} />
              <EditableInfo label="Current Salary" value={formData.currentSalary} editable={isEditingPrefs} placeholder="e.g. 25000" onChange={(value) => updateField("currentSalary", value)} />
              <EditableInfo label="Languages" value={formData.languagesText} editable={isEditingPrefs} placeholder="Hindi, English, Marathi" onChange={(value) => updateField("languagesText", value)} />
              <EditableInfo label="English Level" options={[{ label: "Basic", value: "basic" }, { label: "Good", value: "good" }, { label: "Fluent", value: "fluent" }]} value={formData.englishLevel} editable={isEditingPrefs} placeholder="basic / good / fluent" onChange={(value) => updateField("englishLevel", value)} />
              <EditableInfo label="Certificates" value={formData.certificatesText} editable={isEditingPrefs} placeholder="Food Safety, Hotel Management" onChange={(value) => updateField("certificatesText", value)} />
              <ToggleInfo label="Open to Relocate" checked={formData.openToRelocate} editable={isEditingPrefs} onChange={(value) => updateField("openToRelocate", value)} />
              <ToggleInfo label="Open to Live-in Accommodation" checked={formData.openToLiveIn} editable={isEditingPrefs} onChange={(value) => updateField("openToLiveIn", value)} />
            </div>
          </EditableCard>

          <div className="rounded-[30px] border  bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className=" text-xl font-bold text-[#1F2937]">
                Skills
              </h2>
              <button
                type="button"
                onClick={() => setIsEditingSkills((value) => !value)}
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#F97316]"
              >
                {isEditingSkills ? <X size={16} /> : <Plus size={16} />}
                {isEditingSkills ? "Done" : "Add Skill"}
              </button>
            </div>

            {isEditingSkills && (
              <div className="mb-4 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(event) => setSkillInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="e.g. Bakery, Continental, Inventory"
                  className="h-12 flex-1 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 text-sm font-semibold text-[#1F2937] outline-none focus:border-[#F97316]"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="h-12 rounded-xl bg-[#F97316] px-5 text-sm font-semibold text-white transition hover:bg-orange-600"
                >
                  Add
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              {formData.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]"
                >
                  {skill}
                  {isEditingSkills && (
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      className="rounded-full text-orange-400 transition hover:text-red-500"
                      aria-label={`Remove ${skill}`}
                    >
                      <X size={14} />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>

          <StaticSection
            title="Work Experience"
            isEditing={isEditingExperience}
            onEdit={() => setIsEditingExperience(true)}
            onCancel={() => setIsEditingExperience(false)}
            onSave={handleSaveExperience}
            isSaving={isSavingProfile}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <EditableInfo
                label="Current Role"
                value={formData.currentRole}
                editable={isEditingExperience}
                suggestions={roleSuggestions}
                onChange={(value) => updateField("currentRole", value)}
              />
              <EditableInfo
                label="Experience"
                value={formData.experience}
                editable={isEditingExperience}
                onChange={(value) => updateField("experience", value)}
              />
              <EditableInfo label="Company / Outlet" value={formData.currentCompany} editable={isEditingExperience} placeholder="Current or last company" onChange={(value) => updateField("currentCompany", value)} />
              <EditableInfo label="Start Date" value={formData.experienceStartDate} editable={isEditingExperience} type="date" onChange={(value) => updateField("experienceStartDate", value)} />
              <EditableInfo label="End Date" value={formData.experienceEndDate} editable={isEditingExperience} type="date" placeholder="Leave blank if current" onChange={(value) => updateField("experienceEndDate", value)} />
              <EditableInfo label="Description" value={formData.experienceDescription} editable={isEditingExperience} placeholder="Describe your responsibilities" onChange={(value) => updateField("experienceDescription", value)} />
            </div>
            <div className="mt-4 rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
              <h3 className="font-bold text-[#1F2937]">
                {formData.currentRole || "Current role not added"}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {formData.experience || "Experience not added"}
              </p>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                This section now saves your headline and total experience to the backend.
              </p>
            </div>
          </StaticSection>

          <StaticSection
            title="Education"
            isEditing={isEditingEducation}
            onEdit={() => setIsEditingEducation(true)}
            onCancel={() => setIsEditingEducation(false)}
            onSave={handleSaveEducation}
            isSaving={isSavingProfile}
          >
            <div className="space-y-4">
              {formData.educationEntries.map((entry, index) => (
                <EducationEntryCard
                  key={entry.id}
                  entry={entry}
                  index={index}
                  isEditing={isEditingEducation}
                  onChange={updateEducationEntry}
                  onRemove={removeEducationEntry}
                />
              ))}

              {isEditingEducation && (
                <button
                  type="button"
                  onClick={addEducationEntry}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-orange-200 bg-orange-50 text-sm font-bold text-[#F97316] transition hover:bg-orange-100"
                >
                  <Plus size={17} />
                  Add certificate, diploma or degree
                </button>
              )}
            </div>
          </StaticSection>
        </div>

        <aside className="space-y-6">
          <div className="rounded-[30px] border  bg-white p-6 shadow-sm">
            <h2 className=" text-xl font-bold text-[#1F2937]">
              Resume
            </h2>

            <div className="mt-5 rounded-2xl border border-dashed border-orange-200 bg-orange-50 p-5 text-center">
              <FileText className="mx-auto text-[#F97316]" size={34} />
              <p className="mt-3 text-sm font-semibold text-[#1F2937]">
                {formData.resume?.originalName || "No resume uploaded"}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {formData.resume?.uploadedAt
                  ? "Uploaded " + new Date(formData.resume.uploadedAt).toLocaleDateString("en-IN")
                  : "Upload your latest resume to apply faster."}
              </p>

              <input ref={resumeInputRef} type="file" accept="application/pdf" className="hidden" onChange={handleResumeUpload} /><button type="button" onClick={() => resumeInputRef.current?.click()} disabled={isUploadingResume} className="mt-5 inline-flex rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60">{isUploadingResume ? "Uploading..." : formData.resume?.originalName ? "Replace Resume" : "Upload Resume"}</button><Link href="/candidate/resume" className="mt-3 block text-xs font-bold text-[#F97316] hover:text-orange-700">Open resume builder</Link>
            </div>
          </div>

          <div className="rounded-[30px] border  bg-white p-6 shadow-sm">
            <h2 className=" text-xl font-bold text-[#1F2937]">
              Career Summary
            </h2>

            <div className="mt-5 space-y-4">
              <Summary
                icon={BriefcaseBusiness}
                label="Experience"
                value={formData.experience}
              />
              <Summary
                icon={MapPin}
                label="Location"
                value={formData.preferredLocation || formData.city || "Not added"}
              />
              <Summary
                icon={GraduationCap}
                label="Education"
                value={
                  formData.educationEntries[0]?.course ||
                  formData.educationEntries[0]?.level ||
                  "Not added"
                }
              />
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

function EditableCard({ title, children, isEditing, onEdit, onCancel, onSave, isSaving }) {
  return (
    <div className="rounded-[30px] border bg-white p-6 shadow-sm transition hover:border-orange-100">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className=" text-xl font-black text-[#111827]">
            {title}
          </h2>
          <p className="mt-1 text-xs font-medium text-gray-500">
            {isEditing ? "Update details and save changes" : "Click edit to update this section"}
          </p>
        </div>
        {isEditing ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-bold text-gray-500 transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={isSaving}
              className="rounded-xl bg-[#F97316] px-4 py-2 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-60"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onEdit}
            className="rounded-xl bg-orange-50 px-4 py-2 text-sm font-bold text-[#F97316] transition hover:bg-orange-100"
          >
            Edit
          </button>
        )}
      </div>

      {children}
    </div>
  );
}

function EditableInfo({
  label,
  value,
  editable,
  onChange,
  placeholder = "Not added",
  type = "text",
  options,
  suggestions,
}) {
  const suggestionListId = suggestions?.length
    ? `candidate-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-suggestions`
    : undefined;

  return (
    <div className="rounded-2xl border border-gray-100 bg-[#FAFAFA] p-4 transition focus-within:border-orange-200 focus-within:bg-white">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>
      {editable ? (
        options?.length ? (
          <select
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-bold text-[#111827] outline-none transition focus:border-[#F97316] focus:ring-4 focus:ring-orange-100"
          >
            <option value="">Select</option>
            {options.map((option) => (
              <option key={option.value || option} value={option.value || option}>
                {option.label || option}
              </option>
            ))}
          </select>
        ) : (
          <>
            <input
              type={type}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder={placeholder}
              list={suggestionListId}
              className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-bold text-[#111827] outline-none transition focus:border-[#F97316] focus:ring-4 focus:ring-orange-100"
            />
            {suggestionListId ? (
              <datalist id={suggestionListId}>
                {suggestions.map((suggestion) => (
                  <option key={suggestion} value={suggestion} />
                ))}
              </datalist>
            ) : null}
          </>
        )
      ) : (
        <p className="mt-2 text-sm font-bold text-[#111827]">
          {value || "Not added"}
        </p>
      )}
    </div>
  );
}

function ToggleInfo({ label, checked, editable, onChange }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-[#FAFAFA] p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>
      {editable ? (
        <button
          type="button"
          onClick={() => onChange(!checked)}
          className={`mt-3 inline-flex rounded-full px-4 py-2 text-sm font-bold transition ${
            checked ? "bg-[#F97316] text-white" : "bg-white text-gray-600 ring-1 ring-gray-200"
          }`}
        >
          {checked ? "Yes" : "No"}
        </button>
      ) : (
        <p className="mt-2 text-sm font-bold text-[#111827]">
          {checked ? "Yes" : "No"}
        </p>
      )}
    </div>
  );
}
function StaticSection({
  title,
  children,
  isEditing,
  onEdit,
  onCancel,
  onSave,
  isSaving,
}) {
  return (
    <div className="rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm transition hover:border-orange-100">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className=" text-xl font-black text-[#111827]">
            {title}
          </h2>
          <p className="mt-1 text-xs font-medium text-gray-500">
            {isEditing ? "Update and save this section" : "Keep this profile section current"}
          </p>
        </div>
        {isEditing ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-bold text-gray-500 transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={isSaving}
              className="rounded-xl bg-[#F97316] px-4 py-2 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-60"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1 rounded-xl bg-orange-50 px-4 py-2 text-sm font-bold text-[#F97316] transition hover:bg-orange-100"
          >
            <Pencil size={16} />
            Edit
          </button>
        )}
      </div>

      {children}
    </div>
  );
}

function EducationEntryCard({
  entry,
  index,
  isEditing,
  onChange,
  onRemove,
}) {
  const levelLabel = {
    certification: "Certificate",
    diploma: "Diploma",
    degree: "Degree",
    post_graduate: "Post Graduate",
    other: "Other",
  };

  if (!isEditing) {
  return (
      <div className="rounded-2xl border  bg-[#FFFCFA] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#F97316]">
              {levelLabel[entry.level] || "Education"}
            </span>
            <h3 className="mt-3 font-bold text-[#1F2937]">
              {entry.course || "Course not added"}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {entry.institute || "Institute not added"}
              {entry.city ? ` - ${entry.city}` : ""}
            </p>
          </div>
          <p className="text-sm font-semibold text-gray-500">
            {[entry.startYear, entry.endYear].filter(Boolean).join(" - ") ||
              "Year not added"}
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border  bg-[#FFFCFA] p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm font-black text-[#111827]">
          Education {index + 1}
        </p>
        <button
          type="button"
          onClick={() => onRemove(entry.id)}
          className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-500 transition hover:bg-red-100"
        >
          <X size={14} />
          Remove
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
            Type
          </p>
          <select
            value={entry.level}
            onChange={(event) =>
              onChange(entry.id, "level", event.target.value)
            }
            className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-bold text-[#111827] outline-none transition focus:border-[#F97316] focus:ring-4 focus:ring-orange-100"
          >
            <option value="certification">Certificate</option>
            <option value="diploma">Diploma</option>
            <option value="degree">Degree</option>
            <option value="post_graduate">Post Graduate</option>
            <option value="other">Other</option>
          </select>
        </div>

        <EducationInput
          label="Course / Certificate"
          value={entry.course}
          placeholder="e.g. Diploma in Culinary Arts"
          onChange={(value) => onChange(entry.id, "course", value)}
        />
        <EducationInput
          label="Institute"
          value={entry.institute}
          placeholder="Institute name"
          onChange={(value) => onChange(entry.id, "institute", value)}
        />
        <EducationInput
          label="City"
          value={entry.city}
          placeholder="City"
          onChange={(value) => onChange(entry.id, "city", value)}
        />
        <EducationInput
          label="Start Year"
          value={entry.startYear}
          placeholder="2022"
          type="number"
          onChange={(value) => onChange(entry.id, "startYear", value)}
        />
        <EducationInput
          label="End Year"
          value={entry.endYear}
          placeholder="2023"
          type="number"
          onChange={(value) => onChange(entry.id, "endYear", value)}
        />
      </div>
    </div>
  );
}

function EducationInput({ label, value, onChange, placeholder, type = "text" }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-bold text-[#111827] outline-none transition focus:border-[#F97316] focus:ring-4 focus:ring-orange-100"
      />
    </div>
  );
}

function Summary({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-orange-50 p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#F97316]">
        <Icon size={19} />
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm font-bold text-[#1F2937]">{value}</p>
      </div>
    </div>
  );
}





















