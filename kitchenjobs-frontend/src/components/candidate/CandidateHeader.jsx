"use client";

import Link from "next/link";
import {
  Bell,
  Search,
  Menu,
  UserRound,
} from "lucide-react";

export default function CandidateHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-orange-100 bg-white/90 px-4 py-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-gray-500">
            Candidate Dashboard
          </p>

          <h1 className="text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl">
            Welcome back, Candidate
          </h1>
        </div>

        <div className="hidden min-w-[320px] items-center gap-3 rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-gray-400 shadow-sm lg:flex">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search jobs, companies..."
            className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400"
          />
        </div>

        <div className="flex items-center gap-3">
          <button className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-gray-600 shadow-sm transition-all hover:bg-orange-50 hover:text-[#F97316]">
            <Bell size={19} />
          </button>

          <Link
            href="/candidate/profile"
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F97316] text-white shadow-lg shadow-orange-200 transition-all hover:bg-orange-600"
          >
            <UserRound size={20} />
          </Link>

          <button className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-gray-600 shadow-sm lg:hidden">
            <Menu size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}