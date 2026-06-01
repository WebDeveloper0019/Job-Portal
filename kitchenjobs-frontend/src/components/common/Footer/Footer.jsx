import Link from "next/link";
import { ChefHat } from "lucide-react";

import {
  FaLinkedinIn,
  FaInstagram,
  FaFacebookF,
  FaYoutube,
} from "react-icons/fa";

export default function Footer() {
  return (
    <footer className="bg-[#111827] text-white">
      <div className="max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">

        <div className="py-16 grid lg:grid-cols-5 gap-10">

          {/* Brand */}

          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-5">

              <div className="w-11 h-11 rounded-xl bg-orange-500 flex items-center justify-center">
                <ChefHat size={22} />
              </div>

              <div>
                <h3 className="font-heading heading-font text-xl font-bold">
                  KitchenJobs.in
                </h3>

                <p className="font-body heading-font text-sm text-gray-400">
                  Hospitality Careers & Hiring
                </p>
              </div>

            </div>

            <p className="font-body body-font text-gray-400 leading-7 max-w-md">
              Connecting chefs, cooks, bakers,
              hotels, restaurants, cafes and
              hospitality businesses with top
              talent across India.
            </p>

            <div className="flex gap-4 mt-6">

              <a href="#">
                <FaLinkedinIn size={20} />
              </a>

              <a href="#">
                <FaInstagram size={20} />
              </a>

              <a href="#">
                <FaFacebookF   size={20} />
              </a>  

              <a href="#">
                <FaYoutube size={20} />
              </a>

            </div>
          </div>

          {/* Candidates */}

          <div>
            <h4 className="font-heading heading-font font-semibold mb-5">
              For Candidates
            </h4>

            <div className="space-y-3 font-body body-font ">
              <Link href="/jobs" className="block text-gray-400 hover:text-orange-400">
                Browse Jobs
              </Link>

              <Link href="/internships" className="block text-gray-400 hover:text-orange-400">
                Browse Internships
              </Link>

              <Link href="/profile-builder" className="block text-gray-400 hover:text-orange-400">
                Create Profile
              </Link>

              <Link href="/career-guide" className="block text-gray-400 hover:text-orange-400">
                Career Guide
              </Link>

              <Link href="/resume-tips" className="block text-gray-400 hover:text-orange-400">
                Resume Tips
              </Link>
            </div>
          </div>

          {/* Employers */}

          <div>
            <h4 className="font-heading heading-font font-semibold mb-5">
              For Employers
            </h4>

            <div className="space-y-3 font-body body-font">
              <Link href="/post-job" className="block text-gray-400 hover:text-orange-400">
                Post a Job
              </Link>

              <Link href="/search-candidates" className="block text-gray-400 hover:text-orange-400">
                Search Candidates
              </Link>

              <Link href="/pricing" className="block text-gray-400 hover:text-orange-400">
                Pricing
              </Link>

              <Link href="/recruiter/dashboard" className="block text-gray-400 hover:text-orange-400">
                Recruiter Dashboard
              </Link>

              <Link href="/employer-guide" className="block text-gray-400 hover:text-orange-400">
                Employer Guide
              </Link>
            </div>
          </div>

          {/* Company */}

          <div>
            <h4 className="font-heading heading-font font-semibold mb-5">
              Company
            </h4>

            <div className="space-y-3 font-body body-font">
              <Link href="/about" className="block text-gray-400 hover:text-orange-400">
                About Us
              </Link>

              <Link href="/contact" className="block text-gray-400 hover:text-orange-400">
                Contact Us
              </Link>

              <Link href="/blog" className="block text-gray-400 hover:text-orange-400">
                Blog
              </Link>

              <Link href="/success-stories" className="block text-gray-400 hover:text-orange-400">
                Success Stories
              </Link>
            </div>
          </div>

        </div>

           <div
            className="
              py-6

              border-t
              border-white/10

              flex
              flex-col
              md:flex-row

              items-center
              justify-between

              gap-4
            "
          >
            <p
              className="
                font-body
                body-font
                text-sm
                text-gray-500
              "
            >
              © 2026 KitchenJobs.in.
              All rights reserved.
            </p>

            <div
              className="
                flex
                flex-wrap
                items-center
                gap-5
                body-font
                text-sm
                text-gray-400
              "
            >
              <Link href="/privacy-policy">
                Privacy
              </Link>

              <Link href="/terms">
                Terms
              </Link>

              <Link href="/cookies">
                Cookies
              </Link>

              <Link href="/sitemap">
                Sitemap
              </Link>
            </div>
          </div>

      </div>
    </footer>
  );
}