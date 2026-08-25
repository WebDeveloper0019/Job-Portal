
import PopularCategories from '@/components/home/categories/PopularCategories';
import TopHiringCompanies from '@/components/home/companies/TopHiringCompanies';
import CTASection from '@/components/home/CTA/CTASection';
import Employers from '@/components/home/Employers/Employers';
import FeaturedJobs from '@/components/home/featured-jobs/FeaturedJobs';
import HeroSection from '@/components/home/Hero/HeroSection'
import WhyKitchenJobs from '@/components/home/WhyKitchenJobs/WhyKitchenJobs';
import LaunchOfferPopup from '@/components/home/LaunchOfferPopup';
import MobileHome from '@/components/home/MobileHome';
import React from 'react'
const page = () => {
  return (
    <main>
      <LaunchOfferPopup />
      <MobileHome />
      <div className="hidden md:block"><HeroSection /><PopularCategories /><FeaturedJobs /><TopHiringCompanies /><Employers /><WhyKitchenJobs /><CTASection /></div>
    </main>
  )
}

export default page
