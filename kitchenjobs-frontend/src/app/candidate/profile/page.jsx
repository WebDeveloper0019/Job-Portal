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

const fallbackSkills = [
  "Indian Cuisine",
  "Tandoor",
  "Food Safety",
  "Kitchen Operations",
];

const defaultProfile = {
  name: "",
  email: "",
  phone: "",
  city: "",
  dateOfBirth: "",
  avatar: "",
  preferredRole: "Commis Chef",
  preferredLocation: "Delhi NCR",
  expectedSalary: "Rs. 25k/month",
  jobType: "Full Time",
  currentRole: "Commis Chef",
  experience: "2 Years",
  education: "Diploma",
  educationEntries: [
    {
      id: "education-1",
      level: "diploma",
      course: "Diploma in Culinary Arts",
      institute: "Delhi Institute of Hotel Management",
      city: "Delhi",
      startYear: "2022",
      endYear: "2023",
    },
  ],
  skills: fallbackSkills,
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
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [formData, setFormData] = useState(defaultProfile);
  const avatarInputRef = useRef(null);

  const isAuthReady = hasHydrated;
  const candidateAvatar = isAuthReady
    ? formData.avatar || user?.avatar || user?.profileImage || user?.photoURL
    : null;

  useEffect(() => {
    if (!isAuthReady) return;

    // The authenticated profile is an external store snapshot that initializes
    // this editable local draft whenever the signed-in user changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormData({
      ...defaultProfile,
      name:
        user?.name ||
        user?.fullName ||
        user?.username ||
        user?.email?.split("@")[0] ||
        "",
      email: user?.email || "",
      phone: user?.phone || user?.mobile || "",
      city: user?.city || user?.location || "",
      dateOfBirth: user?.dateOfBirth
        ? String(user.dateOfBirth).slice(0, 10)
        : "",
      avatar: user?.avatar || user?.profileImage || user?.photoURL || "",
      preferredRole: user?.preferredRole || defaultProfile.preferredRole,
      preferredLocation:
        user?.preferredLocation || defaultProfile.preferredLocation,
      expectedSalary: user?.expectedSalary || defaultProfile.expectedSalary,
      jobType: user?.jobType || defaultProfile.jobType,
      currentRole:
        user?.headline || user?.profileTitle || defaultProfile.currentRole,
      experience: user?.experience || defaultProfile.experience,
      education: Array.isArray(user?.education)
        ? user.education[0]?.course || defaultProfile.education
        : user?.education || defaultProfile.education,
      educationEntries: Array.isArray(user?.education) && user.education.length
        ? user.education.map((item, index) => ({
            id: item._id || `education-${index}`,
            level: item.level || "other",
            course: item.course || "",
            institute: item.institute || "",
            city: item.city || "",
            startYear: item.startYear ? String(item.startYear) : "",
            endYear: item.endYear ? String(item.endYear) : "",
          }))
        : defaultProfile.educationEntries,
      skills: Array.isArray(user?.skills) && user.skills.length
        ? user.skills
        : fallbackSkills,
    });
  }, [isAuthReady, user]);

  const initials = useMemo(
    () =>
      (formData.name || "Candidate")
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
    [formData.name]
  );

  const persistProfile = (nextData = formData) => {
    const nextUser = {
      ...(user || {}),
      name: nextData.name,
      email: nextData.email,
      phone: nextData.phone,
      city: nextData.city,
      location: nextData.city,
      dateOfBirth: nextData.dateOfBirth,
      avatar: nextData.avatar,
      preferredRole: nextData.preferredRole,
      preferredLocation: nextData.preferredLocation,
      expectedSalary: nextData.expectedSalary,
      jobType: nextData.jobType,
      headline: nextData.currentRole,
      experience: nextData.experience,
      education: nextData.educationEntries,
      skills: nextData.skills,
    };

    dispatch(updateAuthUser(nextUser));
    localStorage.setItem("kitchenjobs_user", JSON.stringify(nextUser));

    apiFetch("/candidate/me", {
      method: "PATCH",
      body: JSON.stringify({
        headline: nextData.currentRole,
        currentCity: nextData.city,
        dateOfBirth: nextData.dateOfBirth || null,
        totalExperienceMonths: parseExperienceMonths(nextData.experience),
        skills: nextData.skills,
        education: normalizeEducationEntries(nextData.educationEntries),
        jobPreferences: {
          preferredRoles: nextData.preferredRole
            ? [nextData.preferredRole]
            : [],
          preferredLocations: nextData.preferredLocation
            ? [nextData.preferredLocation]
            : [],
          jobTypes: [normalizeJobType(nextData.jobType)],
        },
      }),
    }).catch(() => {});
  };

  const updateField = (field, value) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const handleSaveBasic = () => {
    persistProfile();
    setIsEditingBasic(false);
  };

  const handleSavePrefs = () => {
    persistProfile();
    setIsEditingPrefs(false);
  };

  const handleSaveExperience = () => {
    persistProfile();
    setIsEditingExperience(false);
  };

  const handleSaveEducation = () => {
    persistProfile();
    setIsEditingEducation(false);
  };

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
    persistProfile(nextData);
    setSkillInput("");
  };

  const removeSkill = (skill) => {
    const nextData = {
      ...formData,
      skills: formData.skills.filter((item) => item !== skill),
    };

    setFormData(nextData);
    persistProfile(nextData);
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
    persistProfile(nextData);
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
        avatar: user?.avatar || user?.profileImage || user?.photoURL || "",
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
                  <img
                    src={candidateAvatar}
                    alt={formData.name || "Candidate"}
                    className="h-full w-full object-cover"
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
                    formData.name || "Candidate"
                  ) : (
                    <span className="block h-8 w-48 animate-pulse rounded-full bg-orange-100" />
                  )}
                </h1>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#F97316]">
                    <BriefcaseBusiness size={14} />
                    {formData.currentRole || "Job seeker"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-50 px-3 py-1.5 text-xs font-bold text-gray-600">
                    <MapPin size={14} />
                    {formData.city || formData.preferredLocation || "Location not added"}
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
              {profileItems.map((item) => (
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
                  35%
                </h3>
              </div>

              <ShieldCheck size={34} className="text-[#F97316]" />
            </div>

            <div className="mt-6 h-3 overflow-hidden rounded-full bg-orange-100">
              <div className="h-full w-[35%] rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C]" />
            </div>

            <Link
              href="/candidate/resume"
              className="mt-6 flex h-12 items-center justify-center gap-2 rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
            >
              <Upload size={17} />
              Upload Resume
            </Link>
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
                editable={isEditingBasic}
                placeholder="Enter email"
                type="email"
                onChange={(value) => updateField("email", value)}
              />
              <EditableInfo
                label="Phone"
                value={formData.phone}
                editable={isEditingBasic}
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
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <EditableInfo
                label="Preferred Role"
                value={formData.preferredRole}
                editable={isEditingPrefs}
                onChange={(value) => updateField("preferredRole", value)}
              />
              <EditableInfo
                label="Preferred Location"
                value={formData.preferredLocation}
                editable={isEditingPrefs}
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
                value={formData.jobType}
                editable={isEditingPrefs}
                onChange={(value) => updateField("jobType", value)}
              />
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
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <EditableInfo
                label="Current Role"
                value={formData.currentRole}
                editable={isEditingExperience}
                onChange={(value) => updateField("currentRole", value)}
              />
              <EditableInfo
                label="Experience"
                value={formData.experience}
                editable={isEditingExperience}
                onChange={(value) => updateField("experience", value)}
              />
            </div>
            <div className="mt-4 rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
              <h3 className="font-bold text-[#1F2937]">
                {formData.currentRole || "Current Role"}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                The Grand Kitchen - Jan 2024 - Present
              </p>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Assisted in daily kitchen preparation, inventory handling,
                hygiene maintenance and live order execution.
              </p>
            </div>
          </StaticSection>

          <StaticSection
            title="Education"
            isEditing={isEditingEducation}
            onEdit={() => setIsEditingEducation(true)}
            onCancel={() => setIsEditingEducation(false)}
            onSave={handleSaveEducation}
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
                No resume uploaded
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Upload your latest resume to apply faster.
              </p>

              <Link
                href="/candidate/resume"
                className="mt-5 inline-flex rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white"
              >
                Upload Resume
              </Link>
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

function EditableCard({ title, children, isEditing, onEdit, onCancel, onSave }) {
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
              className="rounded-xl bg-[#F97316] px-4 py-2 text-sm font-bold text-white transition hover:bg-orange-600"
            >
              Save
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
}) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-[#FAFAFA] p-4 transition focus-within:border-orange-200 focus-within:bg-white">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>
      {editable ? (
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-bold text-[#111827] outline-none transition focus:border-[#F97316] focus:ring-4 focus:ring-orange-100"
        />
      ) : (
        <p className="mt-2 text-sm font-bold text-[#111827]">
          {value || "Not added"}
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
              className="rounded-xl bg-[#F97316] px-4 py-2 text-sm font-bold text-white transition hover:bg-orange-600"
            >
              Save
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
