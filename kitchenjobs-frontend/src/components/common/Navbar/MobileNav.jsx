"use client";

import Link from "next/link";
import { useState } from "react";

import {
  Menu,
  X,
  ChevronDown,
  ChevronUp,
  ChefHat,
} from "lucide-react";

export default function MobileNav() {
  const [open, setOpen] = useState(false);

  const [jobsOpen, setJobsOpen] = useState(false);
  const [internshipOpen, setInternshipOpen] =
    useState(false);

  return (
    <>
      {/* Trigger */}

      <button
        onClick={() => setOpen(true)}
        className="
          lg:hidden

          w-10
          h-10

          rounded-xl

          hover:bg-orange-50

          flex
          items-center
          justify-center
        "
      >
        <Menu size={24} />
      </button>

      {/* Overlay */}

      <div
        className={`
          fixed
          inset-0
          z-[999]
lg:hidden
          transition-all
          duration-300

          ${
            open
              ? "visible bg-black/40"
              : "invisible bg-transparent"
          }
        `}
      >
        {/* Drawer */}

        <div
          className={`
            absolute
            top-0
            right-0

            h-full
            w-[85%]
            max-w-[380px]

            bg-white

            shadow-2xl

            transition-transform
            duration-300

            ${
              open
                ? "translate-x-0"
                : "translate-x-full"
            }
          `}
        >
          {/* Header */}

          <div
            className="
              flex
              items-center
              justify-between

              p-5

              border-b
            "
          >
            <div className="flex items-center gap-2">
              <ChefHat
                size={22}
                className="text-orange-500"
              />

              <span className="font-bold">
                KitchenJobs
              </span>
            </div>

            <button
              onClick={() => setOpen(false)}
            >
              <X size={24} />
            </button>
          </div>

          {/* Menu */}

          <div className="p-5">

            {/* Jobs */}

            <button
              onClick={() =>
                setJobsOpen(!jobsOpen)
              }
              className="
                w-full

                flex
                items-center
                justify-between

                py-4
              "
            >
              Jobs

              {jobsOpen ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </button>

            {jobsOpen && (
              <div
                className="
                  ml-4
                  flex
                  flex-col
                  gap-3
                  pb-4
                "
              >
                <Link href="#">
                  Chef Jobs
                </Link>

                <Link href="#">
                  Cook Jobs
                </Link>

                <Link href="#">
                  Bakery Jobs
                </Link>

                <Link href="#">
                  Hotel Jobs
                </Link>
              </div>
            )}

            {/* Internship */}

            <button
              onClick={() =>
                setInternshipOpen(
                  !internshipOpen
                )
              }
              className="
                w-full

                flex
                items-center
                justify-between

                py-4
              "
            >
              Internships

              {internshipOpen ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </button>

            {internshipOpen && (
              <div
                className="
                  ml-4
                  flex
                  flex-col
                  gap-3
                  pb-4
                "
              >
                <Link href="#">
                  Kitchen Internship
                </Link>

                <Link href="#">
                  Hotel Internship
                </Link>

                <Link href="#">
                  Bakery Internship
                </Link>
              </div>
            )}

            <Link
              href="/companies"
              className="
                block
                py-4
              "
            >
              Companies
            </Link>

            <Link
              href="/resources"
              className="
                block
                py-4
              "
            >
              Resources
            </Link>

            <Link
              href="/employers"
              className="
                block
                py-4
              "
            >
              For Employers
            </Link>

            <hr className="my-5" />

            <Link
              href="/login"
              className="
                block
                py-3
              "
            >
              Login
            </Link>

            <Link
              href="/register"
              className="
                block
                py-3
              "
            >
              Register
            </Link>

            <Link
              href="/post-job"
              className="
                mt-5

                flex
                items-center
                justify-center

                w-full

                py-3

                rounded-xl

                bg-[#F97316]

                text-white
                font-semibold

                shadow-lg
                shadow-orange-200
              "
            >
              Post a Job
            </Link>

          </div>
        </div>
      </div>
    </>
  );
}