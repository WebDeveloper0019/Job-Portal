import "dotenv/config";
import mongoose from "mongoose";
import slugify from "slugify";
import connectDB from "../config/connectDB.js";
import { closeValkey, connectValkey } from "../config/valkey.js";
import Job from "../models/Job.js";
import { bumpCacheVersion } from "./cache.js";

const profiles = [
  { title: "Kitchen Operations Intern", category: "kitchen_staff", skills: ["Food Preparation", "Kitchen Hygiene"] },
  { title: "Food Production Intern", category: "chef", skills: ["Mise en Place", "Food Safety"] },
  { title: "Bakery & Pastry Intern", category: "bakery", skills: ["Baking", "Pastry Basics"] },
  { title: "F&B Service Intern", category: "restaurant", skills: ["Guest Service", "Table Setup"] },
  { title: "Hotel Operations Intern", category: "hotel", skills: ["Hotel Operations", "Guest Experience"] },
  { title: "Front Office Intern", category: "front_office", skills: ["Reservations", "Guest Relations"] },
  { title: "Housekeeping Intern", category: "housekeeping", skills: ["Room Operations", "Hygiene Standards"] },
  { title: "Restaurant Management Intern", category: "restaurant", skills: ["Restaurant Operations", "Team Coordination"] },
  { title: "Barista Intern", category: "barista", skills: ["Coffee Preparation", "Beverage Service"] },
  { title: "Culinary Intern", category: "chef", skills: ["Basic Cooking", "Kitchen Operations"] },
  { title: "Kitchen Helper Trainee", category: "kitchen_staff", skills: ["Kitchen Support", "Kitchen Hygiene"] },
  { title: "Dishwashing Trainee", category: "kitchen_staff", skills: ["Dishwashing", "Utensil Washing"] },
  { title: "Momos Making Trainee", category: "chef", skills: ["Momos Making", "Food Preparation"] },
  { title: "Chinese Fast Food Trainee", category: "chef", skills: ["Chinese Fast Food", "Chowmein Making"] },
  { title: "Street Food Operations Trainee", category: "chef", skills: ["Street Food Preparation", "Food Safety"] },
  { title: "Chaat Preparation Trainee", category: "chef", skills: ["Chaat Preparation", "Food Hygiene"] },
  { title: "Dosa Making Trainee", category: "chef", skills: ["Dosa Making", "South Indian Cuisine"] },
  { title: "Food Packing Intern", category: "kitchen_staff", skills: ["Food Packing", "Order Dispatch"] },
  { title: "Canteen Operations Trainee", category: "kitchen_staff", skills: ["Kitchen Support", "Food Service"] },
  { title: "Store & Inventory Intern", category: "hotel", skills: ["Inventory Management", "Store Management"] },
];

const locations = [
  ["Delhi", "Delhi"],
  ["Gurgaon", "Haryana"],
  ["Noida", "Uttar Pradesh"],
  ["Mumbai", "Maharashtra"],
  ["Bengaluru", "Karnataka"],
  ["Goa", "Goa"],
  ["Pune", "Maharashtra"],
  ["Hyderabad", "Telangana"],
  ["Chennai", "Tamil Nadu"],
  ["Kolkata", "West Bengal"],
];

const companies = [
  "Taj Hospitality",
  "The Grand Kitchen",
  "Fresh Oven Hotels",
  "Royal Spice Group",
  "Urban Plate Hospitality",
  "Blue Orchid Resorts",
  "Metro Dine Restaurants",
  "Coastal Stay Hotels",
  "Heritage Kitchens",
  "Prime Guest Services",
];

export const generateSeedInternships = (count = 100) =>
  Array.from({ length: count }, (_, index) => {
    const profile = profiles[index % profiles.length];
    const [city, state] = locations[index % locations.length];
    const companyName = companies[index % companies.length];
    const durationMonths = [1, 2, 3, 4, 6, 9][index % 6];
    const stipendMin = 5000 + (index % 10) * 1500;
    const stipendMax = stipendMin + 3000 + (index % 4) * 1000;
    const publishedDaysAgo = index % 30;
    const createdAt = new Date();
    const startDate = new Date(Date.now() + (7 + (index % 30)) * 86400000);
    const deadline = new Date(Date.now() + (5 + (index % 20)) * 86400000);
    const publicId = `intern-${String(index + 1).padStart(3, "0")}`;

    return {
      title: profile.title,
      publicId,
      slug: `${slugify(profile.title, {
        lower: true,
        strict: true,
      })}-${slugify(city, { lower: true, strict: true })}-${publicId}`,
      category: profile.category,
      jobType: "internship",
      workMode: index % 10 === 0 ? "hybrid" : "onsite",
      location: {
        city,
        state,
        country: "India",
        address: `${index + 20}, Hospitality District, ${city}`,
      },
      salary: {
        min: stipendMin,
        max: stipendMax,
        currency: "INR",
        period: "monthly",
        isDisclosed: true,
      },
      experience: { min: 0, max: 1, level: "fresher" },
      internshipDetails: {
        durationMonths,
        startDate,
        applicationDeadline: deadline,
        certificateProvided: index % 5 !== 0,
        letterOfRecommendation: index % 3 === 0,
        prePlacementOffer: index % 4 === 0,
        trainingMode: index % 10 === 0 ? "hybrid" : "onsite",
        learningOutcomes: [
          ...profile.skills,
          "Professional hospitality discipline",
          "Team communication",
        ],
      },
      openings: 1 + (index % 10),
      skills: [...profile.skills, "Communication", "Teamwork"],
      tags: [
        "Internship",
        durationMonths <= 3 ? "Short Term" : "Structured Training",
        index % 5 !== 0 ? "Certificate" : "Hands-on Training",
      ],
      description: `${companyName} is offering a ${durationMonths}-month ${profile.title.toLowerCase()} opportunity in ${city}. Selected interns receive structured practical exposure, mentor guidance, and experience in a professional hospitality workplace.`,
      responsibilities: [
        `Assist the team with daily ${profile.title.toLowerCase()} activities.`,
        "Follow hygiene, safety, quality, and guest-service standards.",
        "Complete assigned learning tasks and maintain professional discipline.",
      ],
      requirements: [
        "Hospitality students, recent graduates, and motivated freshers may apply.",
        "Good communication, punctuality, and teamwork skills.",
      ],
      benefits: [
        index % 5 !== 0 ? "Internship completion certificate" : "Practical training",
        "Duty meals",
        "Mentor guidance",
        index % 4 === 0 ? "Pre-placement opportunity" : "Career guidance",
      ],
      company: {
        name: companyName,
        logo: "/images/dashboard/company-logo1.svg",
        rating: Number((3.8 + (index % 12) / 10).toFixed(1)),
        reviewsCount: 180 + index * 29,
        industry: "Hospitality",
        description: `${companyName} operates professional hotel, restaurant, bakery, kitchen, and guest-service teams across India.`,
      },
      status: "active",
      moderationStatus: "approved",
      seedSource: "demo_internships",
      isFeatured: index % 12 === 0,
      isUrgent: index % 9 === 0,
      applicationsCount: index % 35,
      views: 80 + index * 17,
      publishedAt: new Date(Date.now() - publishedDaysAgo * 86400000),
      expiresAt: deadline,
      createdAt,
      updatedAt: createdAt,
      __v: 0,
    };
  });

const seedInternships = async () => {
  await connectDB();
  await connectValkey();

  const internships = generateSeedInternships(100);
  const deletion = await Job.deleteMany({ seedSource: "demo_internships" });
  const insertion = await Job.collection.insertMany(internships, {
    ordered: true,
  });
  await bumpCacheVersion("jobs");

  console.log(
    `Replaced ${deletion.deletedCount} internships with ${insertion.insertedCount} database-backed internships.`
  );
};

seedInternships()
  .catch((error) => {
    console.error("Internship seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeValkey().catch(() => {});
    await mongoose.connection.close().catch(() => {});
  });
