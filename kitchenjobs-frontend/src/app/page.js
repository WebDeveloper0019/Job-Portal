
import PopularCategories from '@/components/home/categories/PopularCategories';
import TopHiringCompanies from '@/components/home/companies/TopHiringCompanies';
import CTASection from '@/components/home/CTA/CTASection';
import Employers from '@/components/home/Employers/Employers';
import FeaturedJobs from '@/components/home/featured-jobs/FeaturedJobs';
import HeroSection from '@/components/home/Hero/HeroSection'
import SuccessStories from '@/components/home/SuccessStories/SuccessStories';
import WhyKitchenJobs from '@/components/home/WhyKitchenJobs/WhyKitchenJobs';
import TestimonialSlider from '@/components/recruiters/TestimonialSlider';
import React from 'react'
import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/serverAuth";
import { getDashboardPath } from "@/lib/authNavigation";
const testimonials = [
  {
    quote:
      "Before KitchenJobs, we relied heavily on recruitment agencies and referrals to fill kitchen positions. Within just two weeks of posting our openings, we hired 12 qualified chefs across multiple properties. The quality of candidates and speed of hiring exceeded our expectations.",
    name: "Anita Mehra",
    role: "HR Manager",
    company: "Premium Hotels",
    image: "/images/user/user-01.jpg",
  },

  {
    quote:
      "Finding experienced chefs was always a challenge for our restaurant group. KitchenJobs gave us direct access to hospitality professionals who were actively looking for opportunities. We reduced our hiring costs significantly while improving candidate quality.",
    name: "Rohit Kapoor",
    role: "Restaurant Owner",
    company: "Spice Route",
    image: "/images/user/user-02.jpg",
  },

  {
    quote:
      "As a growing cloud kitchen brand, we needed kitchen staff across multiple cities. KitchenJobs helped us build a pipeline of qualified candidates and shorten our hiring cycle by almost 40%. We now use it as our primary hiring platform.",
    name: "Mehul Arora",
    role: "Cloud Kitchen Founder",
    company: "CloudEats",
    image: "/images/user/user-03.jpg",
  },

  {
    quote:
      "We were able to hire eight trained chefs and three kitchen supervisors within a month. The platform is easy to use, the candidate profiles are detailed, and the applicants are highly relevant to the hospitality industry.",
    name: "Priya Malhotra",
    role: "Talent Acquisition Lead",
    company: "Taj Hotels",
    image: "/images/user/user-04.jpg",
  },

  {
    quote:
      "KitchenJobs has become an important part of our recruitment strategy. We spend less time screening irrelevant applications and more time engaging with qualified hospitality professionals. The return on investment has been excellent.",
    name: "Vikas Sharma",
    role: "Operations Director",
    company: "Urban Dine Group",
    image: "/images/user/user-05.jpg",
  },

  {
    quote:
      "Hiring pastry chefs and bakery specialists used to be one of our biggest challenges. Through KitchenJobs we connected with experienced candidates who matched our exact requirements. It has completely changed how we recruit talent.",
    name: "Neha Verma",
    role: "Bakery Owner",
    company: "Sweet Crumbs",
    image: "/images/user/user-06.jpg",
  },

  {
    quote:
      "After switching to KitchenJobs, our recruitment team saw immediate results. The platform helped us attract better hospitality talent, streamline communication with applicants, and reduce overall hiring time by nearly 40 percent.",
    name: "Arjun Khanna",
    role: "Recruitment Manager",
    company: "Oberoi Group",
    image: "/images/user/user-07.jpg",
  },

  {
    quote:
      "We receive a consistent flow of qualified candidates every week. Whether we are hiring restaurant managers, chefs, or front-office staff, KitchenJobs delivers applicants who are genuinely interested in hospitality careers.",
    name: "Sanjay Bhatia",
    role: "HR Head",
    company: "Royal Hospitality",
    image: "/images/user/user-08.jpg",
  },

  {
    quote:
      "The platform is intuitive, focused, and designed specifically for hospitality hiring. Unlike generic job portals, KitchenJobs connects us with professionals who understand the industry's demands and culture.",
    name: "Karan Gupta",
    role: "Founder",
    company: "Brew House Cafes",
    image: "/images/user/user-09.jpg",
  },

  {
    quote:
      "From kitchen helpers to executive chefs, we have successfully hired talent across every level of our organization. The ability to reach hospitality professionals from different cities has made expansion much easier for us.",
    name: "Simran Kaur",
    role: "Talent Partner",
    company: "FoodWorks Hospitality",
    image: "/images/user/user-10.jpg",
  },
];
const page = async () => {
  const user = await getServerAuthUser();
  if (user) redirect(getDashboardPath(user.role));

  return (
    <div>
      
      <HeroSection />   
      <PopularCategories />
      <FeaturedJobs />
      <TopHiringCompanies />
      <Employers />
      <WhyKitchenJobs />
      <TestimonialSlider testimonials={testimonials} />
      <CTASection />
      
    </div>
  )
}

export default page
