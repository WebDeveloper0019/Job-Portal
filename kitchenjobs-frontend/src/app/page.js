import Footer from '@/components/common/Footer/Footer'
import Navbar from "@/components/common/Navbar/Navbar";
import HeroSection from '@/components/home/Hero/HeroSection'
import Herosection2 from '@/components/home/Hero/herosection2'
import React from 'react'

const page = () => {
  return (
    <div>
      <Navbar />
      <HeroSection /> 
      {/* <Herosection2 /> */}
      <Footer />
    </div>
  )
}

export default page
