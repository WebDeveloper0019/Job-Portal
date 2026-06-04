
import PopularCategories from '@/components/home/categories/PopularCategories';
import TopHiringCompanies from '@/components/home/companies/TopHiringCompanies';
import CTASection from '@/components/home/CTA/CTASection';
import FeaturedJobs from '@/components/home/featured-jobs/FeaturedJobs';
import HeroSection from '@/components/home/Hero/HeroSection'
import SuccessStories from '@/components/home/SuccessStories/SuccessStories';
import WhyKitchenJobs from '@/components/home/WhyKitchenJobs/WhyKitchenJobs';
import React from 'react'

const page = () => {
  return (
    <div>
      
      <HeroSection />   
      <PopularCategories />
      <FeaturedJobs />
      <TopHiringCompanies />
      <WhyKitchenJobs />
      <SuccessStories />
      <CTASection />
      
    </div>
  )
}

export default page
