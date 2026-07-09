"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Bookmark,
  BriefcaseBusiness,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCog,
  UserRound,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, apiPath } from "@/lib/apiClient";
import { useAppDispatch } from "@/redux/hooks";
import { logout } from "@/redux/slices/authSlice";

const normalizeAvatarUrl = (value = "") => {
  const avatar = String(value || "").trim();
  if (!avatar) return "";
  if (/googleusercontent\.com/i.test(avatar)) return "";
  if (
    avatar.startsWith("blob:") ||
    avatar.startsWith("data:") ||
    avatar.startsWith("http")
  ) {
    return avatar;
  }
  if (avatar.startsWith("/api/proxy/")) return avatar;
  if (avatar.startsWith("/api/v1/")) {
    return apiPath(avatar.replace(/^\/api\/v1\/?/, ""));
  }
  if (avatar.startsWith("/candidate/avatar")) return apiPath(avatar);
  return avatar;
};

const candidateLinks = [
  {
    name: "Dashboard",
    href: "/candidate/dashboard",
    icon: LayoutDashboard,
    description: "Overview and recommendations",
  },
  {
    name: "My Profile",
    href: "/candidate/profile",
    icon: UserRound,
    description: "Personal and career details",
  },
  {
    name: "Applications",
    href: "/candidate/applications",
    icon: BriefcaseBusiness,
    description: "Track applied jobs",
  },
  {
    name: "Saved Jobs",
    href: "/candidate/saved-jobs",
    icon: Bookmark,
    description: "Jobs to review later",
  },
  // {
  //   name: "Resume",
  //   href: "/candidate/resume",
  //   icon: FileText,
  //   description: "Upload and improve resume",
  // },
  {
    name: "Settings",
    href: "/candidate/settings",
    icon: Settings,
    description: "Privacy and preferences",
  },
];

const recruiterLinks = [
  { name: "Dashboard", href: "/recruiter/dashboard", icon: LayoutDashboard },
  { name: "Company Profile", href: "/recruiter/settings", icon: UserCog },
  {
    name: "Posted Jobs",
    href: "/recruiter/dashboard",
    icon: BriefcaseBusiness,
  },
  { name: "Applicants", href: "/recruiter/dashboard", icon: Users },
  { name: "Subscription", href: "/recruiter/billing", icon: CreditCard },
  { name: "Settings", href: "/recruiter/settings", icon: Settings },
];

export default function AuthProfileMenu({
  user,
  mobile = false,
  onNavigate,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const router = useRouter();
  const dispatch = useAppDispatch();
  const isCandidate = user?.role === "candidate";
  const links = isCandidate ? candidateLinks : recruiterLinks;
  const name = user?.name || user?.email?.split("@")[0] || "Profile";
  const roleLabel = isCandidate
    ? user?.headline || user?.profileTitle || "Job seeker"
    : user?.companyName || "Recruiter";
  const profileStrength = Number(user?.profileCompletion || 35);
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    if (mobile) return undefined;
    const close = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [mobile]);

  const closeMenu = () => {
    setOpen(false);
    onNavigate?.();
  };

  const handleLogout = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Local state still clears if the request is unavailable.
    }
    localStorage.removeItem("kitchenjobs_user");
    localStorage.removeItem("kitchenjobs_access_token");
    dispatch(logout());
    closeMenu();
    router.replace("/");
    router.refresh();
  };

  if (mobile) {
    return isCandidate ? (
      <CandidateMenuContent
        user={user}
        name={name}
        roleLabel={roleLabel}
        initials={initials}
        profileStrength={profileStrength}
        links={links}
        onNavigate={closeMenu}
        onLogout={handleLogout}
      />
    ) : (
      <RecruiterMenuContent
        user={user}
        name={name}
        initials={initials}
        links={links}
        onNavigate={closeMenu}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={
          isCandidate
            ? "group flex min-h-12 items-center gap-3 rounded-[18px] border border-orange-100 bg-white px-2.5 py-2 shadow-[0_10px_30px_rgba(249,115,22,0.08)] transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-orange-50/40"
            : "flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-2 py-2 transition hover:border-orange-200 hover:bg-orange-50"
        }
        aria-expanded={open}
        aria-label="Open profile menu"
      >
        <Avatar
          user={user}
          name={name}
          initials={initials}
          candidate={isCandidate}
        />
        {isCandidate && (
          <span className="hidden min-w-28 text-left xl:block">
            <span className="flex items-center gap-1.5">
              <span className="max-w-24 truncate text-sm font-bold leading-none text-[#111827]">
                {name}
              </span>
              <Sparkles size={13} className="text-[#F97316]" />
            </span>
            <span className="mt-1.5 block text-[11px] font-semibold leading-none text-gray-500">
              {roleLabel}
            </span>
          </span>
        )}
        <ChevronDown
          size={16}
          className={`text-gray-500 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          className={`absolute right-0 top-full z-[10000] mt-3 overflow-hidden border bg-white shadow-2xl ${
            isCandidate
              ? "w-[380px] max-w-[88vw] rounded-3xl border-orange-100"
              : "w-72 rounded-2xl border-orange-100"
          }`}
        >
          {isCandidate ? (
            <CandidateMenuContent
              user={user}
              name={name}
              roleLabel={roleLabel}
              initials={initials}
              profileStrength={profileStrength}
              links={links}
              onNavigate={closeMenu}
              onLogout={handleLogout}
            />
          ) : (
            <RecruiterMenuContent
              user={user}
              name={name}
              initials={initials}
              links={links}
              onNavigate={closeMenu}
              onLogout={handleLogout}
            />
          )}
        </div>
      )}
    </div>
  );
}

function CandidateMenuContent({
  user,
  name,
  roleLabel,
  initials,
  profileStrength,
  links,
  onNavigate,
  onLogout,
}) {
  return (
    <div className="max-h-[78vh] overflow-y-auto p-4">
      <div className="rounded-3xl border border-orange-100 bg-white p-4">
        <div className="flex items-center gap-3">
          <Avatar
            user={user}
            name={name}
            initials={initials}
            candidate
            large
          />
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-[#111827]">{name}</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {roleLabel}
            </p>
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-2 flex justify-between text-xs">
            <span className="text-gray-500">Profile strength</span>
            <span className="font-bold text-[#F97316]">{profileStrength}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-orange-100">
            <div
              className="h-full rounded-full bg-[#F97316]"
              style={{ width: `${Math.min(profileStrength, 100)}%` }}
            />
          </div>
        </div>
      </div>

      <p className="mb-2 mt-4 px-1 text-xs font-black uppercase tracking-wide text-gray-400">
        Workspace
      </p>
      <nav className="space-y-1.5">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.name}
              href={link.href}
              onClick={onNavigate}
              className="group flex items-center gap-3 rounded-2xl border border-transparent px-3 py-2.5 text-gray-700 transition hover:border-orange-100 hover:bg-orange-50 hover:text-[#F97316]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gray-50 text-gray-500 group-hover:bg-white group-hover:text-[#F97316]">
                <Icon size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{link.name}</span>
                <span className="block truncate text-xs text-gray-500">
                  {link.description}
                </span>
              </span>
              <ChevronRight size={15} className="text-gray-300" />
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 border-t border-gray-100 pt-3">
        <div className="mb-2 flex items-center gap-2 rounded-2xl bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-700">
          <ShieldCheck size={16} />
          Your account security is active
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-bold text-red-500 hover:bg-red-50"
        >
          <span className="flex items-center gap-3">
            <LogOut size={17} /> Logout
          </span>
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

function RecruiterMenuContent({
  user,
  name,
  initials,
  links,
  onNavigate,
  onLogout,
}) {
  return (
    <div>
      <div className="border-b border-gray-100 px-4 py-4">
        <div className="flex items-center gap-3">
          <Avatar user={user} name={name} initials={initials} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">{name}</p>
            <p className="mt-1 truncate text-xs text-gray-500">{user?.email}</p>
          </div>
        </div>
      </div>
      <div className="p-2">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.name}
              href={link.href}
              onClick={onNavigate}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-[#F97316]"
            >
              <Icon size={18} />
              {link.name}
            </Link>
          );
        })}
      </div>
      <div className="border-t border-gray-100 p-2">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
        >
          <LogOut size={18} /> Logout
        </button>
      </div>
    </div>
  );
}

function Avatar({ user, name, initials, candidate = false, large = false }) {
  const size = large ? "h-14 w-14" : candidate ? "h-10 w-10" : "h-9 w-9";
  const avatarSrc = normalizeAvatarUrl(user?.avatar);

  return (
    <span
      className={`relative grid ${size} shrink-0 place-items-center overflow-hidden rounded-full ${
        candidate
          ? "bg-gradient-to-br from-[#111827] via-[#334155] to-[#F97316] text-white shadow-md shadow-orange-100"
          : "bg-orange-100 text-sm font-bold text-[#F97316]"
      }`}
    >
      {avatarSrc ? (
        <Image
          src={avatarSrc}
          alt={name}
          fill
          sizes="48px"
          className="object-cover"
          loading="eager"
          referrerPolicy="no-referrer"
          unoptimized
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      ) : (
        initials || <UserRound size={large ? 22 : 18} />
      )}
    </span>
  );
}
